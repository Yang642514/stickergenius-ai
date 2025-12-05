

import React, { useRef, useState, useEffect } from 'react';
import { Play, Zap, Loader2, Wand2 } from 'lucide-react';
import { createOptimizedGif } from '../utils/gifUtils';
import { ProcessedSticker } from '../types';
import { useTranslation } from 'react-i18next';

interface VideoEditorProps {
  videoFile: File;
  onConfirm: (sticker: ProcessedSticker) => void;
  onCancel: () => void;
}

export const VideoEditor: React.FC<VideoEditorProps> = ({ videoFile, onConfirm, onCancel }) => {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  
  // Selection State
  const [startTime, setStartTime] = useState(0);
  const [clipDuration, setClipDuration] = useState(2.0); 
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [tolerance, setTolerance] = useState(15); // Default tolerance for bg removal
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string>("");

  // Drag State
  const [dragState, setDragState] = useState<{
    mode: 'move' | 'resize-left' | 'resize-right';
    startX: number;
    initialStartTime: number;
    initialDuration: number;
  } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(videoFile);
    setVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  // Handle Dragging Logic
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
        if (!dragState || !timelineRef.current || duration === 0) return;

        const rect = timelineRef.current.getBoundingClientRect();
        const deltaPixels = e.clientX - dragState.startX;
        const deltaTime = (deltaPixels / rect.width) * duration;

        if (dragState.mode === 'move') {
            let newStart = dragState.initialStartTime + deltaTime;
            newStart = Math.max(0, Math.min(duration - dragState.initialDuration, newStart));
            setStartTime(newStart);
            if (videoRef.current && !isPlaying) {
                videoRef.current.currentTime = newStart;
            }
        } 
        else if (dragState.mode === 'resize-left') {
            let newStart = dragState.initialStartTime + deltaTime;
            const oldEnd = dragState.initialStartTime + dragState.initialDuration;
            const minDur = 0.5;
            newStart = Math.max(0, Math.min(oldEnd - minDur, newStart));
            
            const newDuration = oldEnd - newStart;
            setStartTime(newStart);
            setClipDuration(newDuration);
            if (videoRef.current && !isPlaying) {
                 videoRef.current.currentTime = newStart;
            }
        } 
        else if (dragState.mode === 'resize-right') {
             let newDuration = dragState.initialDuration + deltaTime;
             const minDur = 0.5;
             newDuration = Math.max(minDur, Math.min(duration - dragState.initialStartTime, newDuration));
             setClipDuration(newDuration);
             if (videoRef.current && !isPlaying) {
                videoRef.current.currentTime = startTime + newDuration;
             }
        }
    };

    const handleMouseUp = () => {
        setDragState(null);
    };

    if (dragState) {
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragState, duration, isPlaying, startTime]);


  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      const d = videoRef.current.duration;
      setDuration(d);
      setStartTime(0);
      setClipDuration(Math.min(2.0, d));
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const curr = videoRef.current.currentTime;
    setCurrentTime(curr);

    const endTime = startTime + clipDuration;
    // Loop logic
    if (isPlaying && (curr >= endTime || curr < startTime)) {
        videoRef.current.currentTime = startTime;
        // Insurance: If browser paused it (hit end of file), force play
        if (videoRef.current.paused) {
          videoRef.current.play().catch(() => {});
        }
    }
  };

  const handleVideoEnded = () => {
    // This catches when the video hits the absolute end of the file
    // and forces it to loop back to our selected start time.
    if (videoRef.current) {
        videoRef.current.currentTime = startTime;
        if (isPlaying) {
            videoRef.current.play().catch(() => {});
        }
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      // If we are currently outside the selected range, jump to start before playing
      if (videoRef.current.currentTime < startTime || videoRef.current.currentTime >= startTime + clipDuration) {
        videoRef.current.currentTime = startTime;
      }
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragState) return;
    if (!timelineRef.current || !videoRef.current || duration === 0) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, x / rect.width));
    const newTime = ratio * duration;
    
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handlePlaybackRateChange = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const handleGenerate = async () => {
    if (!videoRef.current) return;
    
    try {
      setIsProcessing(true);
      videoRef.current.pause();
      setIsPlaying(false);

      const result = await createOptimizedGif(
          videoRef.current, 
          startTime, 
          clipDuration,
          playbackRate,
          tolerance
      );
      
      onConfirm({
        id: `gif-${Date.now()}`,
        blob: result.blob,
        url: result.url,
        width: 240,
        height: 240,
        sizeKB: result.sizeKB,
        type: 'main',
        mimeType: 'image/gif'
      });

    } catch (error: any) {
      alert(error.message || "Failed to generate GIF");
    } finally {
      setIsProcessing(false);
    }
  };

  const formatTime = (t: number) => {
      const m = Math.floor(t / 60);
      const s = Math.floor(t % 60);
      const ms = Math.floor((t % 1) * 10);
      return `${m}:${s.toString().padStart(2, '0')}.${ms}`;
  };

  const endTime = Math.min(duration, startTime + clipDuration);

  const startDrag = (e: React.MouseEvent, mode: 'move' | 'resize-left' | 'resize-right') => {
      e.stopPropagation();
      e.preventDefault(); 
      setDragState({
          mode,
          startX: e.clientX,
          initialStartTime: startTime,
          initialDuration: clipDuration
      });
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{t('video.title')}</h2>
        <button onClick={onCancel} className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">{t('video.cancel')}</button>
      </div>

      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-700 grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left: Preview Area */}
        <div className="flex flex-col items-center justify-start space-y-4">
            <div className="relative aspect-square w-full max-w-[320px] bg-black rounded-xl overflow-hidden shadow-lg border-4 border-gray-100 dark:border-slate-700">
                <video 
                    ref={videoRef}
                    src={videoUrl}
                    className="w-full h-full object-cover"
                    onLoadedMetadata={handleLoadedMetadata}
                    onTimeUpdate={handleTimeUpdate}
                    onEnded={handleVideoEnded}
                    muted
                    playsInline
                />
                
                <div className="absolute inset-0 border border-white/20 pointer-events-none flex items-center justify-center">
                    <span className="text-white/40 text-[10px] font-mono absolute bottom-1 right-1">{t('video.preview')}</span>
                </div>

                {!isPlaying && (
                    <button 
                        onClick={togglePlay}
                        className="absolute inset-0 flex items-center justify-center bg-black/10 hover:bg-black/20 transition-colors group"
                    >
                        <div className="bg-white/90 dark:bg-slate-800/90 p-5 rounded-full shadow-2xl backdrop-blur-md transform group-hover:scale-110 transition-transform">
                            <Play className="w-8 h-8 text-indigo-600 dark:text-indigo-400 ml-1" />
                        </div>
                    </button>
                )}
            </div>
            
            <div className="flex gap-4 text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-slate-700 px-4 py-2 rounded-full">
               <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-amber-500"/> {t('video.auto_compress')}</span>
            </div>
        </div>

        {/* Right: Controls & Timeline */}
        <div className="flex flex-col space-y-6">
            
            <div className="space-y-2 select-none">
                <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>0:00</span>
                    <span>{t('video.total_time')}: {formatTime(duration)}</span>
                </div>
                
                <div 
                    ref={timelineRef}
                    className="relative h-14 bg-gray-100 dark:bg-slate-700 rounded-lg cursor-pointer overflow-hidden border border-gray-200 dark:border-slate-600 touch-none"
                    onMouseDown={handleTimelineClick}
                >
                    <div 
                        className="absolute top-0 bottom-0 left-0 bg-gray-200/50 dark:bg-slate-600/50 pointer-events-none" 
                        style={{ width: `${(currentTime / duration) * 100}%` }}
                    />

                    <div 
                        className={`absolute top-0 bottom-0 bg-indigo-500/10 dark:bg-indigo-500/20 border-indigo-500 box-border group hover:bg-indigo-500/20 dark:hover:bg-indigo-500/30 transition-colors
                            ${dragState?.mode === 'move' ? 'cursor-grabbing' : 'cursor-grab'}
                        `}
                        style={{ 
                            left: `${(startTime / duration) * 100}%`,
                            width: `${(clipDuration / duration) * 100}%`,
                            borderLeftWidth: '0px', 
                            borderRightWidth: '0px'
                        }}
                        onMouseDown={(e) => startDrag(e, 'move')}
                    >
                        <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-bold text-indigo-700 dark:text-indigo-300 bg-white/90 dark:bg-slate-800/90 px-2 py-0.5 rounded-full shadow-sm pointer-events-none">
                            GIF
                        </div>

                        <div 
                            className="absolute top-0 bottom-0 -left-1.5 w-4 cursor-w-resize flex items-center justify-center z-10 group/handle hover:scale-110 transition-transform"
                            onMouseDown={(e) => startDrag(e, 'resize-left')}
                        >
                            <div className="w-1.5 h-8 bg-indigo-600 dark:bg-indigo-400 rounded-full shadow-md"></div>
                        </div>

                        <div 
                            className="absolute top-0 bottom-0 -right-1.5 w-4 cursor-e-resize flex items-center justify-center z-10 group/handle hover:scale-110 transition-transform"
                            onMouseDown={(e) => startDrag(e, 'resize-right')}
                        >
                             <div className="w-1.5 h-8 bg-indigo-600 dark:bg-indigo-400 rounded-full shadow-md"></div>
                        </div>
                    </div>

                    <div 
                        className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-0 pointer-events-none"
                        style={{ left: `${(currentTime / duration) * 100}%` }}
                    />
                </div>
                <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
                    {t('video.drag_hint')}
                </p>
            </div>

            <hr className="border-gray-100 dark:border-slate-700" />

            <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">{t('video.start')}</label>
                    <input 
                        type="number" 
                        step={0.1}
                        min={0}
                        max={duration - 0.1}
                        value={Number(startTime).toFixed(1)}
                        onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setStartTime(val);
                            if (videoRef.current) videoRef.current.currentTime = val;
                        }}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-colors"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">{t('video.duration')}</label>
                    <input 
                        type="number" 
                        step={0.1}
                        min={0.5}
                        max={Math.min(5.0, duration)}
                        value={Number(clipDuration).toFixed(1)}
                        onChange={(e) => {
                             const val = parseFloat(e.target.value);
                             setClipDuration(Math.max(0.1, val));
                        }}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-colors"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">{t('video.end')}</label>
                    <input 
                        type="text" 
                        disabled
                        value={Number(endTime).toFixed(1)}
                        className="w-full px-3 py-2 bg-gray-100 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg text-sm text-gray-500"
                    />
                </div>
            </div>

            {/* Config & Action */}
            <div className="flex gap-4 items-end">
                <div className="flex-1 space-y-1">
                     <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">{t('video.tolerance')}</label>
                     <input 
                        type="range" 
                        min="0" 
                        max="60" 
                        value={tolerance} 
                        onChange={(e) => setTolerance(parseInt(e.target.value))}
                        className="w-full h-1.5 bg-gray-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                     />
                </div>
                
                <div className="flex-1 space-y-1">
                     <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase">{t('video.speed')}</label>
                     <select 
                        value={playbackRate}
                        onChange={(e) => handlePlaybackRateChange(parseFloat(e.target.value))}
                        className="w-full px-2 py-2 bg-gray-50 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                     >
                         <option value={0.5}>0.5x (Slow)</option>
                         <option value={1.0}>1.0x (Normal)</option>
                         <option value={1.5}>1.5x (Fast)</option>
                         <option value={2.0}>2.0x (Turbo)</option>
                     </select>
                </div>

                <button 
                    onClick={handleGenerate}
                    disabled={isProcessing}
                    className="flex-none h-10 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-lg shadow-indigo-500/30 flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isProcessing ? <Loader2 className="w-4 h-4 animate-spin"/> : <Wand2 className="w-4 h-4"/>}
                    {isProcessing ? t('video.compressing') : t('video.generate')}
                </button>
            </div>

        </div>
      </div>
    </div>
  );
};
