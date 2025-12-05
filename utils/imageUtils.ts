import { BoundingBox, ExportFormat } from "../types";

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data url prefix
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
};

export const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
  });
};

/**
 * Resizes an image element to a maximum dimension (1280px) and converts to JPEG base64.
 * Higher resolution is needed for grid/sheet detection.
 */
export const resizeImageForAI = (sourceImage: HTMLImageElement): string => {
  // Increased from 800 to 1280 to allow AI to see gaps between stickers in 4x4 grids
  const maxDim = 1280;
  let w = sourceImage.naturalWidth;
  let h = sourceImage.naturalHeight;
  
  if (w > maxDim || h > maxDim) {
    const scale = maxDim / Math.max(w, h);
    w = Math.floor(w * scale);
    h = Math.floor(h * scale);
  }
  
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error("No context");
  
  // Flatten transparency to white to mimic sticker sheet on table for AI consistency
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(sourceImage, 0, 0, w, h);
  
  // Return base64 without prefix, quality 0.8 for better edge details
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
};

// Helper: Euclidean Distance Squared for better color matching accuracy
const isColorMatch = (r1: number, g1: number, b1: number, r2: number, g2: number, b2: number, tolerance: number) => {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  const distSq = dr*dr + dg*dg + db*db;
  const maxDistSq = tolerance * tolerance * 3;
  return distSq <= maxDistSq;
};

/**
 * Removes solid background color using a flood-fill algorithm starting from the corners.
 */
export const removeBackground = (
  ctx: CanvasRenderingContext2D, 
  width: number, 
  height: number, 
  tolerance: number = 20,
  seedColor?: {r: number, g: number, b: number}
) => {
  const imgData = ctx.getImageData(0, 0, width, height);
  const { data } = imgData;

  // 1. Identify Background Color
  let r0, g0, b0;
  
  const corners = [
    0, // Top-left
    (width - 1) * 4, // Top-right
    (height - 1) * width * 4, // Bottom-left
    (height * width - 1) * 4 // Bottom-right
  ];

  if (seedColor) {
    r0 = seedColor.r;
    g0 = seedColor.g;
    b0 = seedColor.b;
  } else {
    // Sample Top-Left as default reference
    r0 = data[corners[0]];
    g0 = data[corners[0] + 1];
    b0 = data[corners[0] + 2];
  }
  
  // High-Performance BFS using Int32Array (Fixed size buffer)
  const queue = new Int32Array(width * height);
  const visited = new Uint8Array(width * height); // 1 = visited
  let head = 0;
  let tail = 0;
  
  const push = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  // Seed initialization
  const seedTolerance = tolerance + 10;
  
  if (seedColor) {
     for(let x=0; x<width; x++) {
         let idx = x;
         let pos = idx * 4;
         if (data[pos+3] === 0 || isColorMatch(data[pos], data[pos+1], data[pos+2], r0, g0, b0, seedTolerance)) {
             push(idx);
         }
         idx = (height-1)*width + x;
         pos = idx * 4;
         if (data[pos+3] === 0 || isColorMatch(data[pos], data[pos+1], data[pos+2], r0, g0, b0, seedTolerance)) {
             push(idx);
         }
     }
     for(let y=0; y<height; y++) {
         let idx = y*width;
         let pos = idx * 4;
         if (data[pos+3] === 0 || isColorMatch(data[pos], data[pos+1], data[pos+2], r0, g0, b0, seedTolerance)) {
             push(idx);
         }
         idx = y*width + (width-1);
         pos = idx * 4;
         if (data[pos+3] === 0 || isColorMatch(data[pos], data[pos+1], data[pos+2], r0, g0, b0, seedTolerance)) {
             push(idx);
         }
     }
  } else {
      for (let i = 0; i < 4; i++) {
        const idx = corners[i] / 4;
        const pos = corners[i];
        if (isColorMatch(data[pos], data[pos+1], data[pos+2], r0, g0, b0, seedTolerance)) {
            push(idx);
        }
      }
      if (tail === 0) push(0);
  }

  // 2. BFS Flood Fill
  while(head < tail) {
    const idx = queue[head++];
    const pos = idx * 4;
    
    const isTransparent = data[pos + 3] === 0;
    
    if (!isTransparent) {
        data[pos] = 0;
        data[pos + 1] = 0;
        data[pos + 2] = 0;
        data[pos + 3] = 0; 
    }

    const x = idx % width;
    const y = Math.floor(idx / width);
    
    const checkNeighbor = (nIdx: number) => {
        if (visited[nIdx]) return;
        
        const nPos = nIdx * 4;
        const nAlpha = data[nPos + 3];

        if (nAlpha === 0) {
            visited[nIdx] = 1;
            queue[tail++] = nIdx;
            return;
        }

        if (isColorMatch(data[nPos], data[nPos+1], data[nPos+2], r0, g0, b0, tolerance)) {
            visited[nIdx] = 1;
            queue[tail++] = nIdx;
        }
    };

    if (x < width - 1) checkNeighbor(idx + 1);
    if (x > 0)         checkNeighbor(idx - 1);
    if (y < height - 1) checkNeighbor(idx + width);
    if (y > 0)         checkNeighbor(idx - width);
  }

  ctx.putImageData(imgData, 0, 0);
};

export const processImageWithTransparency = async (
  sourceImage: HTMLImageElement,
  tolerance: number = 20
): Promise<{ blob: Blob; url: string }> => {
  
  const w = sourceImage.naturalWidth;
  const h = sourceImage.naturalHeight;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error("Could not get context");

  ctx.drawImage(sourceImage, 0, 0);
  removeBackground(ctx, w, h, tolerance);

  const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/png'));
  if (!blob) throw new Error("Blob generation failed");

  return {
    blob,
    url: URL.createObjectURL(blob)
  };
};

export const generateStickerBlob = async (
  sourceImage: HTMLImageElement,
  box: BoundingBox,
  format: ExportFormat = 'WECHAT'
): Promise<{ blob: Blob; url: string; sizeKB: number }> => {
  
  let targetSize = 240;
  if (format === 'HD') targetSize = 512;
  if (format === 'ULTRA') targetSize = 1024;

  const sx = Math.floor(box.xmin * sourceImage.naturalWidth);
  const sy = Math.floor(box.ymin * sourceImage.naturalHeight);
  const sw = Math.floor((box.xmax - box.xmin) * sourceImage.naturalWidth);
  const sh = Math.floor((box.ymax - box.ymin) * sourceImage.naturalHeight);

  if (sw <= 0 || sh <= 0) throw new Error("Invalid sticker dimensions");

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = sw;
  tempCanvas.height = sh;
  const tempCtx = tempCanvas.getContext('2d');
  if (!tempCtx) throw new Error("Could not get canvas context");

  tempCtx.drawImage(sourceImage, sx, sy, sw, sh, 0, 0, sw, sh);

  removeBackground(tempCtx, sw, sh, 30); 

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = targetSize;
  finalCanvas.height = targetSize;
  const finalCtx = finalCanvas.getContext('2d');
  if (!finalCtx) throw new Error("Could not get final context");

  finalCtx.clearRect(0, 0, targetSize, targetSize);

  const aspectRatio = sw / sh;
  let dw, dh, dx, dy;

  if (aspectRatio > 1) {
    dw = targetSize;
    dh = targetSize / aspectRatio;
    dx = 0;
    dy = (targetSize - dh) / 2;
  } else {
    dh = targetSize;
    dw = targetSize * aspectRatio;
    dy = 0;
    dx = (targetSize - dw) / 2;
  }

  const padding = targetSize * 0.05;
  finalCtx.drawImage(
    tempCanvas, 
    0, 0, sw, sh, 
    dx + padding, dy + padding, dw - (padding * 2), dh - (padding * 2)
  );

  let blob: Blob | null = null;
  blob = await new Promise<Blob | null>(r => finalCanvas.toBlob(r, 'image/png'));

  if (!blob) throw new Error("Blob generation failed");

  return {
    blob,
    url: URL.createObjectURL(blob),
    sizeKB: parseFloat((blob.size / 1024).toFixed(2))
  };
};

export const cropImageForRefinement = async (
  sourceImage: HTMLImageElement,
  box: BoundingBox
): Promise<{ base64: string; cropBox: { xmin: number, ymin: number, width: number, height: number } }> => {
  
  const iw = sourceImage.naturalWidth;
  const ih = sourceImage.naturalHeight;

  const bw = (box.xmax - box.xmin) * iw;
  const bh = (box.ymax - box.ymin) * ih;
  const padX = bw * 0.2;
  const padY = bh * 0.2;

  const cx = Math.max(0, (box.xmin * iw) - padX);
  const cy = Math.max(0, (box.ymin * ih) - padY);
  const cw = Math.min(iw - cx, bw + (padX * 2));
  const ch = Math.min(ih - cy, bh + (padY * 2));

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = cw;
  tempCanvas.height = ch;
  const tempCtx = tempCanvas.getContext('2d');
  if (!tempCtx) throw new Error("No context");
  
  tempCtx.fillStyle = "#FFFFFF";
  tempCtx.fillRect(0,0,cw,ch);
  tempCtx.drawImage(sourceImage, cx, cy, cw, ch, 0, 0, cw, ch);

  const maxRefineDim = 512;
  let rw = cw;
  let rh = ch;
  if (rw > maxRefineDim || rh > maxRefineDim) {
      const scale = maxRefineDim / Math.max(rw, rh);
      rw = Math.floor(rw * scale);
      rh = Math.floor(rh * scale);
  }

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = rw;
  finalCanvas.height = rh;
  const finalCtx = finalCanvas.getContext('2d');
  if(finalCtx) {
    finalCtx.drawImage(tempCanvas, 0, 0, rw, rh);
  }

  return new Promise((resolve) => {
    const dataUrl = finalCanvas.toDataURL('image/jpeg', 0.8);
    const base64 = dataUrl.split(',')[1];
    
    resolve({
      base64,
      cropBox: {
        xmin: cx / iw,
        ymin: cy / ih,
        width: cw / iw,
        height: ch / ih
      }
    });
  });
};

/**
 * Analyzes the pixel content within a proposed bounding box and shifts the box
 * so that its center aligns with the "center of mass" of the non-white pixels.
 * This fixes offset issues where the sticker is not perfectly centered.
 */
export const alignBoxToContent = (
  sourceImage: HTMLImageElement,
  box: BoundingBox
): BoundingBox => {
  const iw = sourceImage.naturalWidth;
  const ih = sourceImage.naturalHeight;

  // Convert to pixel coords
  const x = Math.floor(box.xmin * iw);
  const y = Math.floor(box.ymin * ih);
  const w = Math.floor((box.xmax - box.xmin) * iw);
  const h = Math.floor((box.ymax - box.ymin) * ih);

  if (w <= 0 || h <= 0) return box;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return box;

  // Draw the specific region
  ctx.drawImage(sourceImage, x, y, w, h, 0, 0, w, h);
  
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  
  let totalX = 0;
  let totalY = 0;
  let count = 0;

  // Calculate center of mass of non-white pixels
  // We assume background is whitish (resizeImageForAI uses white background)
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
        const i = (r * w + c) * 4;
        const red = data[i];
        const green = data[i+1];
        const blue = data[i+2];
        
        // Simple white detection: if pixel is not super bright/white, treat as content
        if (red < 245 || green < 245 || blue < 245) {
             totalX += c;
             totalY += r;
             count++;
        }
    }
  }

  if (count === 0) return box; // Found nothing but white

  const centerX = totalX / count;
  const centerY = totalY / count;

  // The geometric center of the current box is w/2, h/2
  const currentCenterX = w / 2;
  const currentCenterY = h / 2;

  // Calculate shift needed to align content center with box center
  const dx = centerX - currentCenterX;
  const dy = centerY - currentCenterY;

  // Apply shift (convert pixels back to normalized coords)
  const dxNorm = dx / iw;
  const dyNorm = dy / ih;

  // New coordinates
  let newXmin = box.xmin + dxNorm;
  let newXmax = box.xmax + dxNorm;
  let newYmin = box.ymin + dyNorm;
  let newYmax = box.ymax + dyNorm;

  // Clamp to 0-1 to avoid going off image
  if (newXmin < 0) {
      const offset = -newXmin;
      newXmin += offset;
      newXmax += offset;
  }
  if (newXmax > 1) {
      const offset = newXmax - 1;
      newXmax -= offset;
      newXmin -= offset;
  }
  if (newYmin < 0) {
      const offset = -newYmin;
      newYmin += offset;
      newYmax += offset;
  }
  if (newYmax > 1) {
      const offset = newYmax - 1;
      newYmax -= offset;
      newYmin -= offset;
  }

  return {
    ...box,
    xmin: newXmin,
    xmax: newXmax,
    ymin: newYmin,
    ymax: newYmax
  };
};