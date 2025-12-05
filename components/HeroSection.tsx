

import React, { useEffect, useState, useRef } from 'react';
import { AppMode } from '../types';
import { useTranslation } from 'react-i18next';
import { Wand2, Layers, Zap, Crop, FileVideo, Eraser, Image as ImageIcon, Sparkles, Paintbrush } from 'lucide-react';

interface HeroSectionProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

const MODES: AppMode[] = ['GENERATE_STICKERS', 'IMAGE_SHEET', 'VIDEO_GIF', 'BG_REMOVAL'];
const ROTATION_INTERVAL = 4000; // 4 seconds per slide
const INTERACTION_PAUSE = 10000; // Pause for 10 seconds after manual interaction

export const HeroSection: React.FC<HeroSectionProps> = ({ mode, onModeChange }) => {
  const { t } = useTranslation();
  const [isHovering, setIsHovering] = useState(false);
  const lastInteractionRef = useRef<number>(0);

  // Auto-Rotation Logic
  useEffect(() => {
    const interval = setInterval(() => {
      if (isHovering) return;

      const now = Date.now();
      // If user interacted recently, skip rotation to let them view the selected mode
      if (now - lastInteractionRef.current < INTERACTION_PAUSE) {
        return;
      }

      const currentIndex = MODES.indexOf(mode);
      const nextIndex = (currentIndex + 1) % MODES.length;
      onModeChange(MODES[nextIndex]);
    }, ROTATION_INTERVAL);

    return () => clearInterval(interval);
  }, [mode, isHovering, onModeChange]);

  const handleManualChange = (newMode: AppMode) => {
    lastInteractionRef.current = Date.now(); // Record interaction time
    onModeChange(newMode);
  };

  const getFeatures = () => {
      if (mode === 'GENERATE_STICKERS') {
        return [
            { icon: <Sparkles className="w-5 h-5 text-white" />, color: 'bg-purple-600', title: t('home.features.style'), desc: t('home.features.style_desc') },
            { icon: <Wand2 className="w-5 h-5 text-white" />, color: 'bg-fuchsia-500', title: t('home.features.prompt'), desc: t('home.features.prompt_desc') },
            { icon: <Crop className="w-5 h-5 text-white" />, color: 'bg-violet-500', title: t('home.features.sheet'), desc: t('home.features.sheet_desc') },
        ];
      } else if (mode === 'IMAGE_SHEET') {
        return [
            { icon: <Wand2 className="w-5 h-5 text-white" />, color: 'bg-indigo-500', title: t('home.features.ai_detect'), desc: t('home.features.ai_detect_desc') },
            { icon: <Crop className="w-5 h-5 text-white" />, color: 'bg-purple-500', title: t('home.features.smart_crop'), desc: t('home.features.smart_crop_desc') },
            { icon: <Zap className="w-5 h-5 text-white" />, color: 'bg-blue-500', title: t('home.features.export'), desc: t('home.features.export_desc') },
        ];
      } else if (mode === 'VIDEO_GIF') {
        return [
            { icon: <FileVideo className="w-5 h-5 text-white" />, color: 'bg-rose-500', title: t('home.features.batch'), desc: t('home.features.batch_desc') },
            { icon: <Zap className="w-5 h-5 text-white" />, color: 'bg-amber-500', title: t('home.features.optimize'), desc: t('home.features.optimize_desc') },
            { icon: <Layers className="w-5 h-5 text-white" />, color: 'bg-pink-500', title: t('home.features.loop'), desc: t('home.features.loop_desc') },
        ];
      } else {
        return [
            { icon: <Eraser className="w-5 h-5 text-white" />, color: 'bg-emerald-500', title: t('home.features.clean'), desc: t('home.features.clean_desc') },
            { icon: <ImageIcon className="w-5 h-5 text-white" />, color: 'bg-teal-500', title: t('home.features.formats'), desc: t('home.features.formats_desc') },
            { icon: <Wand2 className="w-5 h-5 text-white" />, color: 'bg-green-500', title: t('home.features.adjust'), desc: t('home.features.adjust_desc') },
        ];
      }
  };

  const getTitle = () => {
      if (mode === 'GENERATE_STICKERS') return (
         <span className="bg-clip-text text-transparent bg-gradient-to-r from-fuchsia-600 via-purple-600 to-indigo-600 text-gradient-flow">
            {t('home.title_generator')}
         </span>
      );
      if (mode === 'IMAGE_SHEET') return (
         <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 text-gradient-flow">
            {t('home.title_image')}
         </span>
      );
      if (mode === 'VIDEO_GIF') return (
         <span className="bg-clip-text text-transparent bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 text-gradient-flow">
            {t('home.title_video')}
         </span>
      );
      return (
         <span className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-gradient-flow">
            {t('home.title_bg')}
         </span>
      );
  };

  const getSubtitle = () => {
      if (mode === 'GENERATE_STICKERS') return t('home.subtitle_generator');
      if (mode === 'IMAGE_SHEET') return t('home.subtitle_image');
      if (mode === 'VIDEO_GIF') return t('home.subtitle_video');
      return t('home.subtitle_bg');
  };

  const features = getFeatures();

  return (
    <div 
      className="text-center mb-10 mt-6 animate-fade-in-up relative"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Decorative Floating Elements */}
      <div className="absolute top-0 left-10 md:left-1/4 -translate-x-1/2 w-16 h-16 bg-gradient-to-tr from-indigo-300 to-purple-300 dark:from-indigo-900 dark:to-purple-900 rounded-2xl rotate-12 opacity-20 blur-xl animate-float pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 md:right-1/4 w-20 h-20 bg-gradient-to-bl from-rose-300 to-orange-300 dark:from-rose-900 dark:to-orange-900 rounded-full opacity-20 blur-xl animate-float-delayed pointer-events-none"></div>

      {/* Badge */}
      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/60 dark:bg-slate-800/60 border border-white/60 dark:border-white/10 shadow-sm backdrop-blur-md mb-6 animate-pulse-glow">
          <Sparkles className="w-4 h-4 text-indigo-500 dark:text-indigo-400 fill-indigo-100 dark:fill-indigo-900" />
          <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200 tracking-wide uppercase">{t('home.ai_badge')}</span>
      </div>

      {/* Title & Subtitle - Increased Sizes */}
      <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-gray-900 dark:text-white mb-5 drop-shadow-sm px-4 leading-tight min-h-[1.2em]">
        {getTitle()}
      </h1>
      
      <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto leading-relaxed mb-10 font-medium px-4 min-h-[3.5em]">
         {getSubtitle()}
      </p>

      {/* Mode Switcher - Increased Size */}
      <div className="flex justify-center mb-10 px-4">
          <div className="glass-panel p-1.5 rounded-2xl shadow-xl inline-flex flex-wrap justify-center sm:flex-nowrap relative gap-1 border border-white/50 dark:border-white/10 dark:bg-slate-800/80">
              
              <ModeButton 
                active={mode === 'GENERATE_STICKERS'} 
                onClick={() => handleManualChange('GENERATE_STICKERS')}
                icon={<Paintbrush className="w-4 h-4" />}
                label={t('home.btn_generator')}
                activeClass="bg-gradient-to-br from-fuchsia-600 to-purple-600 text-white shadow-lg scale-105"
              />

              <ModeButton 
                active={mode === 'IMAGE_SHEET'} 
                onClick={() => handleManualChange('IMAGE_SHEET')}
                icon={<ImageIcon className="w-4 h-4" />}
                label={t('home.btn_image')}
                activeClass="bg-gradient-to-br from-indigo-600 to-violet-700 text-white shadow-lg scale-105"
              />

              <ModeButton 
                active={mode === 'VIDEO_GIF'} 
                onClick={() => handleManualChange('VIDEO_GIF')}
                icon={<FileVideo className="w-4 h-4" />}
                label={t('home.btn_video')}
                activeClass="bg-gradient-to-br from-rose-500 to-orange-600 text-white shadow-lg scale-105"
              />
              
              <ModeButton 
                active={mode === 'BG_REMOVAL'} 
                onClick={() => handleManualChange('BG_REMOVAL')}
                icon={<Eraser className="w-4 h-4" />}
                label={t('home.btn_bg')}
                activeClass="bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg scale-105"
              />
          </div>
      </div>

      {/* Feature Grid - Increased Size */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto mb-6 px-4">
        {features.map((f, i) => (
          <div key={i} className="glass-card p-5 rounded-2xl flex flex-row sm:flex-col items-center gap-4 hover:-translate-y-1 transition-transform duration-300 group relative overflow-hidden dark:bg-slate-800/40 dark:border-white/5">
            <div className={`absolute top-0 left-0 w-1.5 h-full sm:w-full sm:h-1.5 ${f.color.replace('bg-', 'bg-gradient-to-b sm:bg-gradient-to-r from-white/0 via-')}`}></div>
            <div className={`${f.color} p-3 rounded-xl shadow-lg shadow-indigo-500/10 mb-0 sm:mb-2 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500`}>
              {f.icon}
            </div>
            <div className="text-left sm:text-center">
                <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 mb-0.5">{f.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-snug">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const ModeButton: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string; activeClass: string }> = ({ active, onClick, icon, label, activeClass }) => (
    <button 
        onClick={onClick}
        className={`relative z-10 flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 whitespace-nowrap
            ${active 
            ? `${activeClass} ring-1 ring-white/20` 
            : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-black/5 dark:hover:bg-white/5'}
        `}
    >
        {icon}
        {label}
    </button>
);
