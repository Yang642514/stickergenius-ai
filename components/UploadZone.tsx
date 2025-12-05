

import React, { useCallback, useState } from 'react';
import { Upload, Image as ImageIcon, FileWarning, Video, FileVideo, Layers, ArrowUp, Eraser, Scan, Sparkles, Paintbrush, Wand2 } from 'lucide-react';
import { AppMode } from '../types';
import { useTranslation } from 'react-i18next';

interface UploadZoneProps {
  onFilesSelect: (files: File[]) => void;
  onEnterGenerator?: () => void;
  mode: AppMode;
}

export const UploadZone: React.FC<UploadZoneProps> = ({ onFilesSelect, onEnterGenerator, mode }) => {
  const { t } = useTranslation();
  const [isDragging, setIsDragging] = useState(false);
  
  const isVideo = mode === 'VIDEO_GIF';
  const isBgRemoval = mode === 'BG_REMOVAL';
  const isGenerator = mode === 'GENERATE_STICKERS';
  
  let acceptType = "image/*";
  if (isVideo) acceptType = "video/*";
  if (isBgRemoval) acceptType = "image/*,video/*";

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (isGenerator) return; // Drop disabled for generator

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files) as File[];
      
      const validFiles = files.filter(f => {
          if (isBgRemoval) return f.type.startsWith('image/') || f.type.startsWith('video/');
          return f.type.startsWith(isVideo ? 'video/' : 'image/');
      });
      
      if (validFiles.length > 0) {
        if (!isVideo && validFiles.length > 1) {
            alert(t('upload.error_multiple_image'));
            onFilesSelect([validFiles[0]]);
        } else {
            onFilesSelect(validFiles);
        }
      } else {
        alert(t('upload.error_invalid'));
      }
    }
  }, [onFilesSelect, isVideo, isBgRemoval, isGenerator, t]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isGenerator) setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      onFilesSelect(files);
    }
  }, [onFilesSelect]);

  // -- Dynamic Theming --
  const getTheme = () => {
      if (isGenerator) return {
          gradient: 'from-fuchsia-50/80 to-purple-50/80 dark:from-fuchsia-900/20 dark:to-purple-900/20',
          iconBg: 'bg-gradient-to-br from-fuchsia-500 to-purple-600 shadow-purple-500/30',
          hoverBorder: 'hover:border-purple-400 dark:hover:border-purple-600'
      };
      if (isVideo) return {
          gradient: 'from-rose-50/80 to-orange-50/80 dark:from-rose-900/20 dark:to-orange-900/20',
          iconBg: 'bg-gradient-to-br from-rose-400 to-orange-500 shadow-orange-500/30',
          hoverBorder: 'hover:border-rose-400 dark:hover:border-rose-600'
      };
      if (isBgRemoval) return {
          gradient: 'from-emerald-50/80 to-teal-50/80 dark:from-emerald-900/20 dark:to-teal-900/20',
          iconBg: 'bg-gradient-to-br from-emerald-400 to-teal-600 shadow-teal-500/30',
          hoverBorder: 'hover:border-emerald-400 dark:hover:border-emerald-600'
      };
      return {
          gradient: 'from-indigo-50/80 to-blue-50/80 dark:from-indigo-900/20 dark:to-blue-900/20',
          iconBg: 'bg-gradient-to-br from-indigo-500 to-violet-600 shadow-indigo-500/30',
          hoverBorder: 'hover:border-indigo-400 dark:hover:border-indigo-600'
      };
  };

  const theme = getTheme();

  const getIcon = () => {
      if (isGenerator) return <Sparkles className="w-10 h-10 sm:w-12 sm:h-12 text-white drop-shadow-md" />;
      if (isVideo) return <Video className="w-10 h-10 sm:w-12 sm:h-12 text-white drop-shadow-md" />;
      if (isBgRemoval) return <Eraser className="w-10 h-10 sm:w-12 sm:h-12 text-white drop-shadow-md" />;
      return <Upload className="w-10 h-10 sm:w-12 sm:h-12 text-white drop-shadow-md" />;
  };

  const getTitle = () => {
      if (isGenerator) return t('upload.title_generator');
      if (isVideo) return t('upload.title_video');
      if (isBgRemoval) return t('bg_remover.title');
      return t('upload.title_image');
  };

  const getSubtitle = () => {
      if (isGenerator) return t('upload.subtitle_generator');
      if (isVideo) return t('upload.drag_video');
      if (isBgRemoval) return t('bg_remover.drag_any');
      return t('upload.drag_image');
  };

  const handleAction = () => {
      if (isGenerator) {
          if (onEnterGenerator) onEnterGenerator();
      } else {
          document.getElementById('fileInput')?.click();
      }
  };

  return (
    <div 
      className={`relative w-full max-w-4xl mx-auto p-8 sm:p-12 rounded-[2.5rem] transition-all duration-500 cursor-pointer group overflow-hidden
        ${isDragging 
          ? 'border-4 border-indigo-500 bg-white/90 dark:bg-slate-800/90 scale-[1.02] shadow-2xl ring-4 ring-indigo-200 dark:ring-indigo-900' 
          : `glass-panel border-2 border-white/60 dark:border-white/10 ${theme.hoverBorder} hover:shadow-2xl hover:translate-y-[-4px]`}
      `}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={handleAction}
    >
      {/* Background Gradient */}
      <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-tr ${theme.gradient}`} />
      
      {/* Scanning Beam Effect (Disable for generator) */}
      {!isGenerator && <div className="scan-beam opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>}

      <input 
        type="file" 
        id="fileInput" 
        className="hidden" 
        accept={acceptType} 
        multiple={isVideo} 
        onChange={handleInput} 
        disabled={isGenerator}
      />
      
      <div className="relative z-10 flex flex-col items-center justify-center text-center">
        {/* Icon Circle - Reduced Size */}
        <div className={`relative w-24 h-24 mb-6`}>
           <div className={`absolute inset-0 rounded-full animate-ping opacity-20 ${theme.iconBg}`}></div>
           <div className={`relative w-full h-full rounded-full flex items-center justify-center shadow-xl transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6 ${theme.iconBg}`}>
             {getIcon()}
           </div>
           {/* Decorator */}
           <div className="absolute -top-1 -right-1 bg-white dark:bg-slate-700 rounded-full p-1.5 shadow-md border border-gray-100 dark:border-gray-600">
             {isGenerator ? <Paintbrush className="w-4 h-4 text-gray-800 dark:text-gray-200"/> : <Scan className="w-4 h-4 text-gray-800 dark:text-gray-200" />}
           </div>
        </div>
        
        <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-800 dark:text-gray-100 mb-3 tracking-tight">
          {getTitle()}
        </h3>
        <p className="text-gray-500 dark:text-gray-400 text-center max-w-md mb-8 text-base sm:text-lg font-medium leading-relaxed">
          {getSubtitle()}
        </p>

        <button className={`flex items-center gap-2 px-8 py-3.5 rounded-full font-bold text-white shadow-xl transition-all hover:shadow-2xl hover:-translate-y-1 text-base bg-gray-900 hover:bg-black dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100 group-hover:scale-105`}>
             {isGenerator ? (
                 <>
                    <Sparkles className="w-5 h-5 animate-pulse" />
                    <span>{t('upload.enter_studio')}</span>
                 </>
             ) : (
                 <>
                    <ArrowUp className="w-5 h-5 animate-bounce" /> 
                    <span>{t('upload.browse')}</span>
                 </>
             )}
        </button>

        <div className="flex flex-wrap justify-center gap-3 sm:gap-4 mt-8 text-[10px] sm:text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
             {isGenerator ? (
                 <>
                    <span className="flex items-center gap-1.5 bg-white/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-full border border-white/40 dark:border-white/10"><Wand2 className="w-3.5 h-3.5 text-purple-500"/> {t('upload.ai')}</span>
                    <span className="flex items-center gap-1.5 bg-white/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-full border border-white/40 dark:border-white/10"><Layers className="w-3.5 h-3.5 text-fuchsia-500"/> {t('upload.batch')}</span>
                 </>
             ) : isVideo ? (
                 <>
                    <span className="flex items-center gap-1.5 bg-white/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-full border border-white/40 dark:border-white/10"><Layers className="w-3.5 h-3.5 text-rose-500"/> {t('upload.batch')}</span>
                    <span className="flex items-center gap-1.5 bg-white/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-full border border-white/40 dark:border-white/10"><FileWarning className="w-3.5 h-3.5 text-orange-500"/> {t('upload.optimized')}</span>
                 </>
             ) : isBgRemoval ? (
                 <>
                    <span className="flex items-center gap-1.5 bg-white/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-full border border-white/40 dark:border-white/10"><ImageIcon className="w-3.5 h-3.5 text-emerald-500"/> {t('bg_remover.format_png')}</span>
                    <span className="flex items-center gap-1.5 bg-white/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-full border border-white/40 dark:border-white/10"><Video className="w-3.5 h-3.5 text-teal-500"/> {t('bg_remover.video_tag')}</span>
                 </>
             ) : (
                 <>
                    <span className="flex items-center gap-1.5 bg-white/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-full border border-white/40 dark:border-white/10"><ImageIcon className="w-3.5 h-3.5 text-indigo-500"/> {t('upload.high_res')}</span>
                    <span className="flex items-center gap-1.5 bg-white/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-full border border-white/40 dark:border-white/10"><Scan className="w-3.5 h-3.5 text-violet-500"/> {t('upload.ai')}</span>
                 </>
             )}
        </div>
      </div>
    </div>
  );
};
