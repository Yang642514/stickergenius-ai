import { TARGET_MAIN_SIZE } from "../types";
import { removeBackground } from "./imageUtils";

// -- Library Rescue Loader --
// If HTML script tags fail (network issues), this attempts to load them on-demand.
const loadScript = (src: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        console.log(`Attempting to rescue-load library: ${src}`);
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`Failed to load ${src}`));
        document.head.appendChild(script);
    });
};

const ensureLibrariesLoaded = async () => {
    // Check GIF Parser (gifuct-js)
    // @ts-ignore
    if (!window.parseGIF && !window.gifuct) {
        try {
            await loadScript('https://cdn.jsdelivr.net/npm/gifuct-js@2.1.2/dist/gifuct-js.min.js');
        } catch (e) {
            console.warn("Primary rescue failed, trying fallback...");
            try {
                 await loadScript('https://npm.elemecdn.com/gifuct-js@2.1.2/dist/gifuct-js.min.js');
            } catch (e2) {
                 await loadScript('https://unpkg.com/gifuct-js@2.1.2/dist/gifuct-js.min.js');
            }
        }
    }
    
    // Check GIF Encoder (gif.js)
    // @ts-ignore
    if (!window.GIF) {
        try {
            await loadScript('https://cdn.jsdelivr.net/npm/gif.js@0.2.0/dist/gif.js');
        } catch (e) {
            try {
                await loadScript('https://npm.elemecdn.com/gif.js@0.2.0/dist/gif.js');
            } catch (e2) {
                await loadScript('https://unpkg.com/gif.js@0.2.0/dist/gif.js');
            }
        }
    }
    
    // Final verification
    // @ts-ignore
    if ((!window.parseGIF && !window.gifuct) || !window.GIF) {
        throw new Error("GIF Libraries failed to load. Please check your internet connection.");
    }
};

// Use Magenta (0xFF00FF) as the "Chroma Key" for transparency.
// Green (0x00FF00) is too common in stickers (e.g. Pepe, plants). 
// Magenta is rare and safer to prevent accidental transparency.
const TRANSPARENT_HEX = 0xFF00FF; 

const WORKER_URL_PRIMARY = 'https://cdn.jsdelivr.net/npm/gif.js@0.2.0/dist/gif.worker.js';
const WORKER_URL_FALLBACK_1 = 'https://npm.elemecdn.com/gif.js@0.2.0/dist/gif.worker.js';
const WORKER_URL_FALLBACK_2 = 'https://unpkg.com/gif.js@0.2.0/dist/gif.worker.js';

// Helper to load the worker script from a blob to avoid CORS/Path issues with the library
const getWorkerBlob = async () => {
  const tryFetch = async (url: string) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Status " + response.status);
      return await response.text();
  };

  try {
    // Try Primary (jsDelivr)
    const content = await tryFetch(WORKER_URL_PRIMARY);
    return URL.createObjectURL(new Blob([content], { type: 'application/javascript' }));
  } catch (e) {
    console.warn("Primary worker fetch failed. Trying Fallback 1 (Eleme)...", e);
    try {
        // Try Fallback 1 (Eleme - Fast in CN/Asia)
        const content = await tryFetch(WORKER_URL_FALLBACK_1);
        return URL.createObjectURL(new Blob([content], { type: 'application/javascript' }));
    } catch (err) {
        console.warn("Fallback 1 worker fetch failed. Trying Fallback 2 (Unpkg)...", err);
        try {
            // Try Fallback 2 (Unpkg)
            const content = await tryFetch(WORKER_URL_FALLBACK_2);
            return URL.createObjectURL(new Blob([content], { type: 'application/javascript' }));
        } catch (finalErr) {
             console.error("All worker fetches failed");
             throw new Error("Failed to load GIF worker script. Please check connection.");
        }
    }
  }
};

interface GifOptions {
  startTime: number;
  duration: number;
  fps: number;
  quality: number; // 1-30 (lower is better quality)
  playbackRate: number; // 1.0 = normal, 2.0 = fast
  tolerance: number; // Background removal tolerance
  customWidth?: number; // Optional override
  customHeight?: number; // Optional override
}

/**
 * Generates a GIF from a video element, supporting background removal.
 */
export const generateGifFromVideo = async (
  videoElement: HTMLVideoElement,
  options: GifOptions
): Promise<{ blob: Blob; url: string; sizeKB: number }> => {
  
  await ensureLibrariesLoaded();

  const { startTime, duration, fps, playbackRate, tolerance } = options;
  
  const width = options.customWidth || TARGET_MAIN_SIZE;
  const height = options.customHeight || TARGET_MAIN_SIZE;

  const interval = 1 / fps; 
  const frameCount = Math.floor(duration * fps);
  const frameDelay = (1000 / fps) / playbackRate;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error("No context");

  // @ts-ignore
  const GIF = window.GIF;
  
  const workerScript = await getWorkerBlob();

  return new Promise(async (resolve, reject) => {
    // @ts-ignore
    const gif = new GIF({
      workers: 2,
      quality: options.quality,
      width: width,
      height: height,
      workerScript: workerScript,
      transparent: TRANSPARENT_HEX, // Tell encoder to make Magenta transparent
    });

    gif.on('finished', (blob: Blob) => {
      URL.revokeObjectURL(workerScript);
      const sizeKB = parseFloat((blob.size / 1024).toFixed(2));
      resolve({
        blob,
        url: URL.createObjectURL(blob),
        sizeKB
      });
    });

    const captureFrame = async (currentFrame: number) => {
      if (currentFrame >= frameCount) {
        gif.render();
        return;
      }
      await new Promise(r => setTimeout(r, 0));

      const time = startTime + (currentFrame * interval);
      videoElement.currentTime = time;

      await new Promise<void>((r) => {
         const onSeek = () => {
            videoElement.removeEventListener('seeked', onSeek);
            r();
         };
         videoElement.addEventListener('seeked', onSeek);
         setTimeout(r, 200);
      });

      ctx.clearRect(0, 0, width, height);

      const vw = videoElement.videoWidth;
      const vh = videoElement.videoHeight;

      if (!options.customWidth) {
          // SQUARE CROP
          const videoAspect = vw / vh;
          const targetAspect = width / height;
          let sx, sy, sw, sh;

          if (videoAspect > targetAspect) {
            sh = vh;
            sw = vh * targetAspect;
            sy = 0;
            sx = (vw - sw) / 2;
          } else {
            sw = vw;
            sh = vw / targetAspect;
            sx = 0;
            sy = (vh - sh) / 2;
          }
          ctx.drawImage(videoElement, sx, sy, sw, sh, 0, 0, width, height);
      } else {
          // FIT MODE
          ctx.drawImage(videoElement, 0, 0, width, height);
      }
      
      // 1. Remove Background (Turns pixels to rgba(0,0,0,0))
      removeBackground(ctx, width, height, tolerance);

      // 2. Chroma Key Replacement
      // We must explicitly turn transparent pixels into the Key Color (Magenta)
      // so the GIF encoder knows exactly what to make transparent.
      const imgData = ctx.getImageData(0, 0, width, height);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
          // If Alpha is 0 (Transparent)
          if (data[i + 3] === 0) {
              data[i]     = 255; // R (Magenta)
              data[i + 1] = 0;   // G
              data[i + 2] = 255; // B (Magenta)
              data[i + 3] = 255; // A (Opaque)
          }
      }
      ctx.putImageData(imgData, 0, 0);

      // Disposal: 2 = Restore to Background (essential for transparency)
      gif.addFrame(ctx, { copy: true, delay: frameDelay, disposal: 2 });
      captureFrame(currentFrame + 1);
    };

    captureFrame(0);
  });
};

/**
 * Generates a Transparent WebM video from a source video element.
 */
export const generateTransparentVideo = async (
    videoElement: HTMLVideoElement,
    options: GifOptions
): Promise<{ blob: Blob; url: string }> => {
    
    const { startTime, duration, fps, tolerance } = options;
    const width = options.customWidth || videoElement.videoWidth;
    const height = options.customHeight || videoElement.videoHeight;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error("No context");

    const stream = canvas.captureStream(fps); 
    
    let mimeType = 'video/webm; codecs=vp9';
    if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/webm; codecs=vp8';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
             mimeType = 'video/webm'; 
        }
    }

    const recorder = new MediaRecorder(stream, { 
        mimeType,
        videoBitsPerSecond: 2500000 
    });

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
    };

    return new Promise(async (resolve, reject) => {
        recorder.onstop = () => {
            const blob = new Blob(chunks, { type: 'video/webm' });
            resolve({
                blob,
                url: URL.createObjectURL(blob)
            });
        };

        recorder.start();

        const interval = 1000 / fps;
        let currentTime = startTime;
        const endTime = startTime + duration;

        const processFrame = async () => {
            if (currentTime >= endTime) {
                recorder.stop();
                return;
            }

            videoElement.currentTime = currentTime;
            await new Promise<void>(r => {
                const h = () => { videoElement.removeEventListener('seeked', h); r(); };
                videoElement.addEventListener('seeked', h);
                setTimeout(r, 100); 
            });

            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(videoElement, 0, 0, width, height);
            
            removeBackground(ctx, width, height, tolerance);

            currentTime += (1 / fps);
            setTimeout(processFrame, interval);
        };
        processFrame();
    });
};

export const createOptimizedGif = async (
    videoElement: HTMLVideoElement,
    startTime: number,
    duration: number,
    playbackRate: number = 1.0,
    tolerance: number = 20
): Promise<{ blob: Blob; url: string; sizeKB: number }> => {
    await ensureLibrariesLoaded();
    const attempts = [
        { fps: 12, quality: 10 }, 
        { fps: 10, quality: 15 }, 
        { fps: 8, quality: 20 },
    ];

    let lastResult;
    for (const settings of attempts) {
        try {
            const result = await generateGifFromVideo(videoElement, {
                startTime,
                duration,
                fps: settings.fps,
                quality: settings.quality,
                playbackRate,
                tolerance
            });
            if (result.sizeKB <= 500) return result;
            URL.revokeObjectURL(result.url);
            lastResult = result;
        } catch (e) {
            console.error(e);
        }
    }
    if (lastResult) return lastResult;
    throw new Error("Could not compress GIF under 500KB.");
};

/**
 * Processes a GIF file to remove background from every frame.
 */
export const processGifWithTransparency = async (
  file: File,
  tolerance: number
): Promise<{ blob: Blob; url: string }> => {
  
  await ensureLibrariesLoaded();

  // @ts-ignore
  const parseGIF = window.parseGIF || window.gifuct;
  // @ts-ignore
  const GIF = window.GIF;

  const arrayBuffer = await file.arrayBuffer();
  // @ts-ignore
  const gif = parseGIF(arrayBuffer);
  const frames = gif.decompressFrames(true);

  if (frames.length === 0) throw new Error("No frames found in GIF");

  const workerScript = await getWorkerBlob();
  
  const width = frames[0].dims.width;
  const height = frames[0].dims.height;

  // @ts-ignore
  const newGif = new GIF({
    workers: 2,
    quality: 10, 
    width,
    height,
    workerScript,
    transparent: TRANSPARENT_HEX, // Use Magenta for transparency
  });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error("No context");

  const patchCanvas = document.createElement('canvas');
  const patchCtx = patchCanvas.getContext('2d');
  
  // -- SEED DETECTION --
  const f0 = frames[0];
  patchCanvas.width = f0.dims.width;
  patchCanvas.height = f0.dims.height;
  if(patchCtx) {
      const pData = patchCtx.createImageData(f0.dims.width, f0.dims.height);
      pData.data.set(f0.patch);
      patchCtx.putImageData(pData, 0, 0);
      ctx.drawImage(patchCanvas, f0.dims.left, f0.dims.top);
  }
  
  const id0 = ctx.getImageData(0,0,width,height).data;
  let seedColor = {
      r: id0[0],
      g: id0[1],
      b: id0[2]
  };

  if (id0[3] === 0) {
      seedColor = { r: 255, g: 255, b: 255 };
  }

  ctx.clearRect(0,0,width,height);

  for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];
      await new Promise(r => setTimeout(r, 0));

      patchCanvas.width = frame.dims.width;
      patchCanvas.height = frame.dims.height;
      if (patchCtx) {
          const patchData = patchCtx.createImageData(frame.dims.width, frame.dims.height);
          patchData.data.set(frame.patch);
          patchCtx.putImageData(patchData, 0, 0);
          ctx.drawImage(patchCanvas, frame.dims.left, frame.dims.top);
      }
      
      removeBackground(ctx, width, height, tolerance, seedColor);
      
      // Apply Chroma Key (Magenta)
      const imgData = ctx.getImageData(0, 0, width, height);
      const data = imgData.data;
      for (let k = 0; k < data.length; k += 4) {
          if (data[k + 3] === 0) {
              data[k]     = 255; // R (Magenta)
              data[k + 1] = 0;   // G
              data[k + 2] = 255; // B (Magenta)
              data[k + 3] = 255; // A (Opaque)
          }
      }
      ctx.putImageData(imgData, 0, 0);

      newGif.addFrame(ctx, { copy: true, delay: frame.delay, disposal: 2 });
      
      if (frame.disposalType === 2) {
          ctx.clearRect(0, 0, width, height);
      }
  }

  return new Promise((resolve, reject) => {
    newGif.on('finished', (blob: Blob) => {
        URL.revokeObjectURL(workerScript);
        resolve({
            blob,
            url: URL.createObjectURL(blob)
        });
    });
    newGif.render();
  });
};