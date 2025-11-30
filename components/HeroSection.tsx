
import React, { useEffect, useState, useRef } from 'react';
import { AppMode } from '../types';
import { useTranslation } from 'react-i18next';
import { Wand2, Layers, Zap, Crop, FileVideo, Eraser, Image as ImageIcon, Sparkles, Paintbrush, Pause, Play } from 'lucide-react';

interface HeroSectionProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

const MODES: AppMode[] = ['GENERATE_STICKERS', 'IMAGE_SHEET', 'VIDEO_GIF', 'BG_REMOVAL'];
const ROTATION_INTERVAL = 4000; // 4 seconds

export const HeroSection: React.FC<HeroSectionProps> = ({ mode, onModeChange }) => {
  const { t } = useTranslation();
  const [isAutoPlay, setIsAutoPlay] = useState(true);
  const [isHovering, setIsHovering] = useState(false);
  const progressRef = useRef<number>(0);
  const requestRef = useRef<number>(0);

  // Auto-Rotation Logic
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isAutoPlay && !isHovering) {
      interval = setInterval(() => {
        const currentIndex = MODES.indexOf(mode);
        const nextIndex = (currentIndex + 1) % MODES.length;
        onModeChange(MODES[nextIndex]);
      }, ROTATION_INTERVAL);
    }

    return () => clearInterval(interval);
  }, [mode, isAutoPlay, isHovering, onModeChange]);

  const handleManualChange = (newMode: AppMode) => {
    setIsAutoPlay(false); // Stop rotation permanently if user interacts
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
      className="text-center mb-16 mt-8 animate-fade-in-up relative"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Decorative Floating Elements */}
      <div className="absolute top-0 left-10 md:left-1/4 -translate-x-1/2 w-16 h-16 bg-gradient-to-tr from-indigo-300 to-purple-300 rounded-2xl rotate-12 opacity-20 blur-xl animate-float"></div>
      <div className="absolute bottom-10 right-10 md:right-1/4 w-20 h-20 bg-gradient-to-bl from-rose-300 to-orange-300 rounded-full opacity-20 blur-xl animate-float-delayed"></div>

      {/* New Badge */}
      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/60 border border-white/60 shadow-sm backdrop-blur-md mb-8 animate-pulse-glow">
          <Sparkles className="w-4 h-4 text-indigo-500 fill-indigo-100" />
          <span className="text-xs font-bold text-indigo-900 tracking-wide uppercase">AI Powered Version 2.0</span>
          {isAutoPlay && (
             <span className="flex items-center gap-1 ml-2 px-1.5 py-0.5 bg-indigo-100 rounded text-[10px] text-indigo-600">
               {isHovering ? <Pause className="w-3 h-3"/> : <Play className="w-3 h-3"/>}
             </span>
          )}
      </div>

      {/* Title & Subtitle */}
      <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-gray-900 mb-6 drop-shadow-sm px-4 min-h-[1.2em]">
        {getTitle()}
      </h1>
      
      <p className="text-lg md:text-xl lg:text-2xl text-gray-600 max-w-3xl mx-auto leading-relaxed mb-12 font-medium px-4 min-h-[3em]">
         {getSubtitle()}
      </p>

      {/* Mode Switcher Pills - Reordered */}
      <div className="flex justify-center mb-16 px-4 overflow-x-auto pb-4">
          <div className="glass-panel p-2 rounded-full shadow-2xl inline-flex relative min-w-max gap-1">
              {/* 1. Generator */}
              <button 
                    onClick={() => handleManualChange('GENERATE_STICKERS')}
                    className={`relative z-10 flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all duration-300
                      ${mode === 'GENERATE_STICKERS' 
                        ? 'bg-gradient-to-br from-fuchsia-600 to-purple-600 text-white shadow-lg scale-105' 
                        : 'text-gray-500 hover:text-gray-800 hover:bg-white/50'}
                  `}
              >
                   <Paintbrush className="w-4 h-4" />
                   {t('home.btn_generator')}
              </button>

              {/* 2. Image Sheet */}
              <button 
                  onClick={() => handleManualChange('IMAGE_SHEET')}
                  className={`relative z-10 flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all duration-300
                      ${mode === 'IMAGE_SHEET' 
                        ? 'bg-gradient-to-br from-indigo-600 to-violet-700 text-white shadow-lg scale-105' 
                        : 'text-gray-500 hover:text-gray-800 hover:bg-white/50'}
                  `}
              >
                   <ImageIcon className="w-4 h-4" />
                   {t('home.btn_image')}
              </button>

              {/* 3. Video/GIF */}
              <button 
                    onClick={() => handleManualChange('VIDEO_GIF')}
                    className={`relative z-10 flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all duration-300
                      ${mode === 'VIDEO_GIF' 
                        ? 'bg-gradient-to-br from-rose-500 to-orange-600 text-white shadow-lg scale-105' 
                        : 'text-gray-500 hover:text-gray-800 hover:bg-white/50'}
                  `}
              >
                   <FileVideo className="w-4 h-4" />
                   {t('home.btn_video')}
              </button>
              
              {/* 4. BG Removal */}
              <button 
                    onClick={() => handleManualChange('BG_REMOVAL')}
                    className={`relative z-10 flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all duration-300
                      ${mode === 'BG_REMOVAL' 
                        ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg scale-105' 
                        : 'text-gray-500 hover:text-gray-800 hover:bg-white/50'}
                  `}
              >
                   <Eraser className="w-4 h-4" />
                   {t('home.btn_bg')}
              </button>
          </div>
      </div>

      {/* Feature Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mb-8 px-4 min-h-[180px]">
        {features.map((f, i) => (
          <div key={i} className="glass-card p-8 rounded-3xl flex flex-col items-center gap-4 hover:-translate-y-2 transition-transform duration-300 group relative overflow-hidden">
            <div className={`absolute top-0 left-0 w-full h-1 ${f.color.replace('bg-', 'bg-gradient-to-r from-white/0 via-')}`}></div>
            <div className={`${f.color} p-4 rounded-2xl shadow-lg shadow-indigo-500/10 mb-2 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500`}>
              {f.icon}
            </div>
            <h3 className="text-xl font-bold text-gray-800">{f.title}</h3>
            <p className="text-base text-gray-500 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
