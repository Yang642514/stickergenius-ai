

import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Wand2, Loader2, PlayCircle, Image as ImageIcon, Video as VideoIcon, FileVideo, AlertCircle, ArrowLeft } from 'lucide-react';
import { processImageWithTransparency } from '../utils/imageUtils';
import { generateTransparentVideo, processGifWithTransparency } from '../utils/gifUtils';

interface BgRemovalEditorProps {
  file: File;
  onBack: () => void;
}

export const BgRemovalEditor: React.FC<BgRemovalEditorProps> = ({ file, onBack }) => {
  const { t } = useTranslation();
  
  const isVideo = file.type.startsWith('video');
  const isGif = file.type === 'image/gif';
  
  const [tolerance, setTolerance] = useState(15);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // State for image handling
  const [sourceUrl, setSourceUrl] = useState<string>("");
  const [imgElement, setImgElement] = useState<HTMLImageElement | null>(null);

  // State for video handling
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoDuration, setVideoDuration] = useState(0);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSourceUrl(url);

    if (!isVideo) { // Handles PNG, JPG, GIF (preview only)
      const img = new Image();
      img.src = url;
      img.onload = () => setImgElement(img);
    }

    return () => URL.revokeObjectURL(url);
  }, [file, isVideo]);

  const handleProcess = async () => {
    setIsProcessing(true);
    setError(null);
    // Cleanup previous
    if (processedUrl) URL.revokeObjectURL(processedUrl);
    setProcessedUrl(null);

    try {
      if (isVideo) {
        if (!videoRef.current) return;
        
        // Preserve original video dimensions for "Format Retention"
        const w = videoRef.current.videoWidth;
        const h = videoRef.current.videoHeight;

        // Process full duration (up to reasonable limit 10s for browser perf)
        const duration = Math.min(videoRef.current.duration, 10.0);

        // Generate WEBM with Alpha Channel
        const result = await generateTransparentVideo(videoRef.current, {
           startTime: 0,
           duration: duration,
           fps: 24, // High framerate for video
           quality: 10,
           playbackRate: 1.0,
           tolerance: tolerance,
           customWidth: w,
           customHeight: h
        });
        setProcessedUrl(result.url);

      } else if (isGif) {
         // Handle GIF Processing
         const result = await processGifWithTransparency(file, tolerance);
         setProcessedUrl(result.url);
      } else {
        if (!imgElement) return;
        // Process Image -> PNG
        const result = await processImageWithTransparency(imgElement, tolerance);
        setProcessedUrl(result.url);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Processing failed. Please check the file format.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Auto-process on first load when ready
  useEffect(() => {
    if (isVideo && videoDuration > 0 && !processedUrl && !isProcessing) {
       handleProcess();
    } else if (!isVideo && imgElement && !processedUrl && !isProcessing) {
       handleProcess();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imgElement, videoDuration]);

  const handleDownload = () => {
    if (!processedUrl) return;
    const link = document.createElement('a');
    link.href = processedUrl;
    
    // Output format logic
    let ext = 'png';
    if (isVideo) ext = 'webm';
    if (isGif) ext = 'gif';

    link.download = `processed_${file.name.split('.')[0]}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getFormatLabel = () => {
      if (isVideo) return t('bg_remover.format_webm');
      if (isGif) return t('bg_remover.format_gif');
      return t('bg_remover.format_png');
  };

  const getTypeIcon = () => {
      if (isVideo) return <VideoIcon className="w-5 h-5"/>;
      if (isGif) return <FileVideo className="w-5 h-5"/>;
      return <ImageIcon className="w-5 h-5"/>;
  };

  return (
    <div className="max-w-6xl mx-auto animate-fade-in-up pb-12">
      <div className="flex items-center justify-between mb-8">
        <button 
            onClick={onBack} 
            className="group flex items-center gap-2 px-6 py-3 rounded-full bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/50 dark:border-white/10 text-gray-600 dark:text-gray-300 font-bold text-sm hover:bg-white dark:hover:bg-slate-700 hover:shadow-lg transition-all"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> {t('bg_remover.back')}
        </button>
        <div className="flex items-center gap-2">
           <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
             {getTypeIcon()}
           </div>
           <h2 className="text-2xl font-bold text-gray-800">{t('bg_remover.title')}</h2>
        </div>
        <div className="w-20"></div> {/* Spacer */}
      </div>

      <div className="glass-panel p-6 rounded-[2rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 animate-pulse"></div>

        {error && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-100 text-red-700 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-md z-20">
                <AlertCircle className="w-4 h-4"/> {error}
            </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 min-h-[400px]">
          
          {/* Left: Original */}
          <div className="flex flex-col gap-4">
             <div className="flex items-center gap-2 text-gray-500 font-bold text-sm uppercase">
                <div className="w-2 h-2 rounded-full bg-gray-400"></div> {t('bg_remover.original')}
             </div>
             <div className="flex-1 bg-gray-100 rounded-2xl flex items-center justify-center overflow-hidden border border-gray-200 relative p-4 group">
                {isVideo ? (
                    <video 
                        ref={videoRef}
                        src={sourceUrl}
                        className="max-w-full max-h-[400px] object-contain rounded-lg shadow-sm"
                        onLoadedMetadata={(e) => setVideoDuration(e.currentTarget.duration)}
                        muted
                        controls
                    />
                ) : (
                    <img src={sourceUrl} className="max-w-full max-h-[400px] object-contain rounded-lg shadow-sm transition-transform duration-500 group-hover:scale-105" alt="Original" />
                )}
             </div>
          </div>

          {/* Right: Processed */}
          <div className="flex flex-col gap-4">
             <div className="flex items-center justify-between">
                 <div className="flex items-center gap-2 text-indigo-600 font-bold text-sm uppercase">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div> {t('bg_remover.processed')}
                 </div>
                 <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-2 py-1 rounded">{getFormatLabel()}</span>
             </div>
             <div className="flex-1 bg-[url('https://www.transparenttextures.com/patterns/subtle-grey.png')] bg-white rounded-2xl flex items-center justify-center overflow-hidden border-2 border-indigo-100 relative p-4 shadow-inner">
                 {isProcessing ? (
                     <div className="flex flex-col items-center gap-3">
                         <div className="relative">
                            <div className="absolute inset-0 bg-indigo-400 blur-xl opacity-20 animate-pulse"></div>
                            <Loader2 className="w-12 h-12 text-indigo-600 animate-spin relative z-10" />
                         </div>
                         <span className="text-gray-400 font-medium text-sm animate-pulse">{t('bg_remover.processing')}</span>
                     </div>
                 ) : processedUrl ? (
                     isVideo ? (
                         <video src={processedUrl} className="max-w-full max-h-[400px] object-contain drop-shadow-2xl" autoPlay loop muted playsInline />
                     ) : (
                         // Covers both Image (PNG) and GIF
                         <img src={processedUrl} className="max-w-full max-h-[400px] object-contain drop-shadow-2xl" alt="Processed" />
                     )
                 ) : (
                    <span className="text-gray-300 font-bold">{t('bg_remover.waiting')}</span>
                 )}
             </div>
          </div>

        </div>

        {/* Controls */}
        <div className="mt-8 pt-8 border-t border-gray-200/50 flex flex-col md:flex-row items-center justify-between gap-6">
            
            <div className="flex flex-col w-full md:w-1/2 gap-3">
                <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                    <Wand2 className="w-3 h-3 text-indigo-500" />
                    {t('video.tolerance')} 
                    <span className="text-white bg-indigo-500 px-2 py-0.5 rounded-full text-[10px]">{tolerance}</span>
                </label>
                <div className="relative group">
                    <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-lg blur opacity-0 group-hover:opacity-20 transition duration-500"></div>
                    <input 
                        type="range" 
                        min="0" 
                        max="60" 
                        value={tolerance} 
                        onChange={(e) => setTolerance(parseInt(e.target.value))}
                        onMouseUp={handleProcess} 
                        onTouchEnd={handleProcess}
                        className="relative w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 z-10"
                    />
                </div>
                <p className="text-[10px] text-gray-400">
                    {t('bg_remover.tolerance_hint')}
                </p>
            </div>

            <div className="flex gap-4 w-full md:w-auto">
                 <button 
                    onClick={handleProcess}
                    disabled={isProcessing}
                    className="flex-1 md:flex-none px-6 py-3 rounded-xl font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 transition-colors shadow-sm"
                 >
                    {t('bg_remover.refresh')}
                 </button>
                 <button 
                    onClick={handleDownload}
                    disabled={!processedUrl || isProcessing}
                    className="flex-1 md:flex-none flex items-center justify-center gap-2 px-8 py-3 rounded-xl font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-lg hover:shadow-indigo-500/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-0.5"
                 >
                    <Download className="w-5 h-5" /> {t('bg_remover.download')}
                 </button>
            </div>
        </div>
      </div>
    </div>
  );
};
