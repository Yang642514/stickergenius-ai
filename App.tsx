

import React, { useState, useEffect } from 'react';
import { UploadZone } from './components/UploadZone';
import { StickerEditor } from './components/StickerEditor';
import { ResultsView } from './components/ResultsView';
import { VideoEditor } from './components/VideoEditor';
import { VideoQueue } from './components/VideoQueue';
import { BgRemovalEditor } from './components/BgRemovalEditor';
import { StickerGenerator } from './components/StickerGenerator'; 
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { SettingsModal } from './components/SettingsModal';
import { WelcomeModal } from './components/WelcomeModal';
import { HeroSection } from './components/HeroSection';
import { AppState, BoundingBox, ProcessedSticker, AppMode, VideoJob, ExportFormat } from './types';
import { loadImage, generateStickerBlob, resizeImageForAI } from './utils/imageUtils';
import { detectStickers } from './services/geminiService';
import { secureStorage } from './utils/secureStorage';
import { Loader2, Zap, AlertCircle, ArrowLeft, Plus, Settings, Moon, Sun, Monitor } from 'lucide-react';
import { useTranslation } from 'react-i18next';

type ThemeMode = 'light' | 'dark' | 'system';

const App: React.FC = () => {
  const { t } = useTranslation();
  
  // Theme State
  const [theme, setTheme] = useState<ThemeMode>(() => {
    return (localStorage.getItem('theme') as ThemeMode) || 'system';
  });

  // Default to Generator Mode (Mode 1)
  const [mode, setMode] = useState<AppMode>('GENERATE_STICKERS');
  const [state, setState] = useState<AppState>(AppState.UPLOAD);
  
  // Image State
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string>("");
  const [boundingBoxes, setBoundingBoxes] = useState<BoundingBox[]>([]);
  
  // Video Batch State
  const [videoJobs, setVideoJobs] = useState<VideoJob[]>([]);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);

  // BG Removal State
  const [bgRemovalFile, setBgRemovalFile] = useState<File | null>(null);

  // Shared Result State
  const [processedStickers, setProcessedStickers] = useState<ProcessedSticker[]>([]);
  
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");

  // UI State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);

  // Theme Effect
  useEffect(() => {
    const root = window.document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const isSystemDark = mediaQuery.matches;
      const isDark = theme === 'dark' || (theme === 'system' && isSystemDark);

      if (isDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    applyTheme();
    localStorage.setItem('theme', theme);

    if (theme === 'system') {
      mediaQuery.addEventListener('change', applyTheme);
      return () => mediaQuery.removeEventListener('change', applyTheme);
    }
  }, [theme]);

  // First Visit Check
  useEffect(() => {
    // Check key in Secure Storage
    const hasKey = secureStorage.getItem('pollinations_api_key');
    const welcomeDismissed = localStorage.getItem('welcome_dismissed');

    // Show welcome if no key and hasn't been explicitly dismissed/seen
    if (!hasKey && !welcomeDismissed) {
      setShowWelcome(true);
    }
  }, []);

  const handleWelcomeClose = () => {
      setShowWelcome(false);
      localStorage.setItem('welcome_dismissed', 'true');
  };

  const handleWelcomeSetup = () => {
      setShowWelcome(false);
      localStorage.setItem('welcome_dismissed', 'true');
      setIsSettingsOpen(true);
  };

  const toggleTheme = () => {
    if (theme === 'light') setTheme('dark');
    else if (theme === 'dark') setTheme('system');
    else setTheme('light');
  };

  const getThemeIcon = () => {
    if (theme === 'light') return <Sun className="w-5 h-5 text-orange-500 fill-orange-100" />;
    if (theme === 'dark') return <Moon className="w-5 h-5 text-indigo-400 fill-indigo-900" />;
    return <Monitor className="w-5 h-5 text-gray-500 dark:text-gray-400" />;
  };

  const getThemeLabel = () => {
      if (theme === 'light') return t('theme.light');
      if (theme === 'dark') return t('theme.dark');
      return t('theme.system');
  }

  const handleModeChange = (newMode: AppMode) => {
    setMode(newMode);
    reset();
  };

  const handleEnterGenerator = () => {
      if (mode === 'GENERATE_STICKERS') {
          setState(AppState.GENERATOR);
      }
  };

  const handleFilesSelect = async (files: File[]) => {
    try {
      setError(null);

      if (mode === 'BG_REMOVAL') {
          setBgRemovalFile(files[0]);
          setState(AppState.BG_REMOVE_EDITOR);
          return;
      }

      if (mode === 'VIDEO_GIF') {
        const newJobs: VideoJob[] = files.map(file => ({
            id: `job-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            file,
            status: 'pending'
        }));
        setVideoJobs(prev => [...prev, ...newJobs]);
        setState(AppState.VIDEO_QUEUE);
      } else {
        const file = files[0];
        const url = URL.createObjectURL(file);
        await processSourceImage(url);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to process file");
      setState(AppState.UPLOAD);
    }
  };

  const processSourceImage = async (url: string) => {
    try {
      setState(AppState.ANALYZING);
      setStatusMessage(t('status.reading'));
      setSourceUrl(url);

      const img = await loadImage(url);
      setSourceImage(img);

      setStatusMessage(t('status.scanning'));
      const resizedBase64 = resizeImageForAI(img);
      
      const boxes = await detectStickers(resizedBase64);
      
      if (boxes.length === 0) {
          throw new Error("No stickers detected. Try a clearer image.");
      }

      setBoundingBoxes(boxes);
      setState(AppState.EDITOR);
      
      if (mode === 'GENERATE_STICKERS') {
        setMode('IMAGE_SHEET'); 
      }
    } catch (err: any) {
      setError(err.message);
      setState(AppState.UPLOAD);
    }
  };

  const handleGeneratedImageTransfer = async (imgUrl: string) => {
      try {
          const res = await fetch(imgUrl);
          const blob = await res.blob();
          const localUrl = URL.createObjectURL(blob);
          await processSourceImage(localUrl);
      } catch (e) {
          setError("Failed to load generated image.");
      }
  };

  const handleImagePackGenerate = async (finalBoxes: BoundingBox[], format: ExportFormat) => {
    if (!sourceImage) return;
    
    try {
      setState(AppState.ANALYZING);
      setStatusMessage(t('status.cropping'));

      const stickers: ProcessedSticker[] = [];
      
      let outputSize = 240;
      if (format === 'HD') outputSize = 512;
      if (format === 'ULTRA') outputSize = 1024;

      for (let i = 0; i < finalBoxes.length; i++) {
        const result = await generateStickerBlob(sourceImage, finalBoxes[i], format);
        stickers.push({
          id: finalBoxes[i].id,
          ...result,
          width: outputSize,
          height: outputSize,
          type: 'main',
          mimeType: 'image/png'
        });
      }

      setProcessedStickers(stickers);
      setState(AppState.EXPORT);

    } catch (err: any) {
      setError("Failed to generate assets: " + err.message);
      setState(AppState.EDITOR);
    }
  };

  const handleVideoJobEdit = (jobId: string) => {
      setEditingJobId(jobId);
  };

  const handleVideoJobDelete = (jobId: string) => {
      setVideoJobs(prev => prev.filter(j => j.id !== jobId));
  };

  const handleVideoEditorConfirm = (newSticker: ProcessedSticker) => {
      if (!editingJobId) return;

      setVideoJobs(prev => prev.map(job => {
          if (job.id === editingJobId) {
              return { ...job, status: 'done', result: newSticker };
          }
          return job;
      }));

      setEditingJobId(null);
  };

  const handleBatchProceed = () => {
      const doneJobs = videoJobs.filter(j => j.status === 'done' && j.result);
      if (doneJobs.length === 0) return;

      const stickers = doneJobs.map(j => j.result!);
      setProcessedStickers(prev => [...prev, ...stickers]); 
      setState(AppState.EXPORT);
  };

  const reset = () => {
    setState(AppState.UPLOAD);
    setSourceImage(null);
    setVideoJobs([]);
    setEditingJobId(null);
    setBgRemovalFile(null);
    setBoundingBoxes([]);
    setProcessedStickers([]);
    setError(null);
  };

  const editingFile = videoJobs.find(j => j.id === editingJobId)?.file;

  return (
    <div className="min-h-screen font-sans relative transition-colors duration-300 flex flex-col">
      <div className="mesh-bg-animated"></div>

      <nav className="glass-nav fixed top-0 w-full z-50 px-4 sm:px-6 py-3 transition-all">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2 cursor-pointer group" onClick={reset}>
                <div className="relative">
                    <div className="bg-gradient-to-br from-indigo-600 to-violet-600 p-2 rounded-xl text-white shadow-lg group-hover:shadow-indigo-500/50 transition-all duration-300">
                        <Zap className="w-5 h-5 fill-current" />
                    </div>
                </div>
                <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white transition-colors">
                        Sticker<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400">Genius</span>
                    </h1>
                </div>
            </div>
            
            <div className="flex items-center gap-3 sm:gap-4">
                <div className="hidden md:flex flex-col items-end">
                    <span className="text-[10px] font-bold text-gray-800 dark:text-gray-300 tracking-wide uppercase">{t('nav.version')}</span>
                </div>
                <div className="h-6 w-px bg-gray-300 dark:bg-gray-700 hidden md:block"></div>
                
                <div className="flex items-center gap-2">
                  <LanguageSwitcher />
                  
                  <button
                    onClick={toggleTheme}
                    className="p-2 rounded-full bg-white/50 dark:bg-slate-800/50 hover:bg-white/80 dark:hover:bg-slate-700/80 backdrop-blur-md border border-white/40 dark:border-white/10 transition-all shadow-sm hover:shadow-md flex items-center gap-2 group relative overflow-hidden"
                    title={`${getThemeLabel()}`}
                  >
                    {getThemeIcon()}
                  </button>

                  <button 
                    onClick={() => setIsSettingsOpen(true)}
                    className="p-2 rounded-full bg-white/50 dark:bg-slate-800/50 hover:bg-white/80 dark:hover:bg-slate-700/80 backdrop-blur-md border border-white/40 dark:border-white/10 text-gray-700 dark:text-gray-200 transition-all shadow-sm hover:shadow-md hover:text-indigo-600 dark:hover:text-indigo-400"
                    title={t('settings.title')}
                  >
                    <Settings className="w-5 h-5" />
                  </button>
                </div>
            </div>
        </div>
      </nav>

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      
      <WelcomeModal 
        isOpen={showWelcome} 
        onClose={handleWelcomeClose} 
        onSetup={handleWelcomeSetup} 
      />

      <main className="relative pt-20 sm:pt-24 pb-8 px-4 sm:px-6 flex-grow">
        <div className="max-w-7xl mx-auto min-h-[calc(100vh-280px)]">
            
            {error && (
                <div className="max-w-2xl mx-auto mb-6 animate-fade-in-up">
                    <div className="bg-red-50/90 dark:bg-red-900/30 backdrop-blur-md border border-red-200 dark:border-red-800 p-3 rounded-2xl flex items-start gap-4 shadow-lg">
                        <div className="bg-red-100 dark:bg-red-900/50 p-2 rounded-full">
                            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                        </div>
                        <div className="flex-1">
                            <h3 className="font-bold text-red-900 dark:text-red-200 text-sm">{t('status.error_head')}</h3>
                            <p className="text-red-700 dark:text-red-300 text-xs mt-0.5">{error}</p>
                        </div>
                        <button onClick={() => setError(null)} className="text-[10px] font-bold text-red-500 hover:text-red-700 dark:text-red-300 dark:hover:text-red-100 bg-white dark:bg-red-900/40 px-3 py-1 rounded-full shadow-sm">
                            {t('status.dismiss')}
                        </button>
                    </div>
                </div>
            )}

            {/* View State: UPLOAD (Landing) */}
            {state === AppState.UPLOAD && (
                <>
                    <HeroSection mode={mode} onModeChange={handleModeChange} />
                    <div className="animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                        <UploadZone 
                            onFilesSelect={handleFilesSelect} 
                            onEnterGenerator={handleEnterGenerator}
                            mode={mode} 
                        />
                    </div>
                </>
            )}

            {/* View State: GENERATOR */}
            {state === AppState.GENERATOR && (
                <StickerGenerator 
                  onImageGenerated={handleGeneratedImageTransfer}
                  onBack={reset}
                />
            )}

            {/* View State: ANALYZING */}
            {state === AppState.ANALYZING && (
                <div className="flex flex-col items-center justify-center h-[60vh] animate-fade-in-up">
                    <div className="relative">
                        <div className="absolute inset-0 bg-indigo-500 blur-2xl opacity-20 animate-pulse rounded-full"></div>
                        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl p-6 rounded-3xl shadow-2xl relative z-10 border border-white/20 dark:border-white/5">
                            <Loader2 className="w-12 h-12 text-indigo-600 dark:text-indigo-400 animate-spin" />
                        </div>
                    </div>
                    <h3 className="text-3xl font-bold text-gray-800 dark:text-white mt-10 mb-3 tracking-tight">{statusMessage}</h3>
                    <p className="text-gray-500 dark:text-gray-400 font-bold bg-white/60 dark:bg-slate-800/60 px-6 py-2 rounded-full border border-white/40 dark:border-white/10 shadow-sm backdrop-blur-sm">
                        {t('status.processing')}
                    </p>
                </div>
            )}

            {/* View State: IMAGE EDITOR */}
            {state === AppState.EDITOR && sourceImage && (
                <div className="animate-fade-in-up">
                  <StickerEditor 
                      imageUrl={sourceUrl}
                      sourceImage={sourceImage} 
                      initialBoxes={boundingBoxes} 
                      onConfirm={handleImagePackGenerate}
                      onRetake={reset}
                  />
                </div>
            )}

            {/* View State: BG REMOVAL TOOL */}
            {state === AppState.BG_REMOVE_EDITOR && bgRemovalFile && (
                <BgRemovalEditor 
                    file={bgRemovalFile} 
                    onBack={reset} 
                />
            )}

            {/* View State: VIDEO QUEUE */}
            {state === AppState.VIDEO_QUEUE && mode === 'VIDEO_GIF' && (
                <>
                    <VideoQueue 
                        jobs={videoJobs}
                        onEdit={handleVideoJobEdit}
                        onDelete={handleVideoJobDelete}
                        onProceed={handleBatchProceed}
                    />
                    
                    {editingJobId && editingFile && (
                        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-lg flex items-center justify-center p-4 animate-fade-in">
                            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-[2.5rem] w-full max-w-5xl max-h-[90vh] overflow-y-auto relative shadow-2xl border border-white/40 dark:border-white/10">
                                <div className="p-4">
                                    <VideoEditor 
                                        videoFile={editingFile}
                                        onConfirm={handleVideoEditorConfirm}
                                        onCancel={() => setEditingJobId(null)}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* View State: EXPORT */}
            {state === AppState.EXPORT && (
                <div className="animate-fade-in-up">
                    <div className="mb-8 flex justify-between items-center max-w-7xl mx-auto px-4">
                        <button 
                            onClick={reset} 
                            className="group flex items-center gap-2 px-6 py-3 rounded-full bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/50 dark:border-white/10 text-gray-600 dark:text-gray-300 font-bold text-sm hover:bg-white dark:hover:bg-slate-700 hover:shadow-lg transition-all"
                        >
                            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> 
                            {t('common.start_over')}
                        </button>
                        
                        {mode === 'VIDEO_GIF' && (
                            <button 
                                onClick={reset} 
                                className="flex items-center gap-2 px-6 py-3 rounded-full bg-indigo-50/80 dark:bg-indigo-900/30 backdrop-blur-md border border-indigo-100 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold text-sm hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:shadow-lg transition-all"
                            >
                                <Plus className="w-4 h-4" /> 
                                {t('common.start_new_batch')}
                            </button>
                        )}
                    </div>
                    <ResultsView stickers={processedStickers} />
                </div>
            )}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 pb-8 px-4 text-center">
        <div className="max-w-7xl mx-auto border-t border-gray-200/50 dark:border-white/5 pt-8 flex flex-col items-center">
            <div className="flex flex-col md:flex-row items-center gap-3 md:gap-6 text-sm font-medium text-gray-500 dark:text-gray-400">
                <span className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-default">
                    {t('footer.developer')}
                </span>
                <span className="hidden md:block w-1 h-1 bg-gray-300 dark:bg-gray-700 rounded-full"></span>
                <span className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-default">
                    {t('footer.wechat')}
                </span>
                <span className="hidden md:block w-1 h-1 bg-gray-300 dark:bg-gray-700 rounded-full"></span>
                <span className="opacity-80">
                    {t('footer.social')}
                </span>
            </div>
            <p className="mt-4 text-xs text-gray-400 dark:text-gray-600">
                © {new Date().getFullYear()} StickerGenius AI. {t('footer.copyright')}.
            </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
