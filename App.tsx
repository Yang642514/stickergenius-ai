
import React, { useState } from 'react';
import { UploadZone } from './components/UploadZone';
import { StickerEditor } from './components/StickerEditor';
import { ResultsView } from './components/ResultsView';
import { VideoEditor } from './components/VideoEditor';
import { VideoQueue } from './components/VideoQueue';
import { BgRemovalEditor } from './components/BgRemovalEditor';
import { StickerGenerator } from './components/StickerGenerator'; 
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { SettingsModal } from './components/SettingsModal';
import { HeroSection } from './components/HeroSection';
import { AppState, BoundingBox, ProcessedSticker, AppMode, VideoJob, ExportFormat } from './types';
import { loadImage, generateStickerBlob, resizeImageForAI } from './utils/imageUtils';
import { detectStickers } from './services/geminiService';
import { Loader2, Zap, AlertCircle, ArrowLeft, Plus, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const App: React.FC = () => {
  const { t } = useTranslation();
  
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

  const handleModeChange = (newMode: AppMode) => {
    setMode(newMode);
    reset();
    // Removed auto-redirect. User stays on Landing (UPLOAD state) until they click "Enter Studio"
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

  // Handler for transferring generated image to editor
  const handleGeneratedImageTransfer = async (imgUrl: string) => {
      // Need to fetch it as blob first to properly load it as cross-origin safe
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

  // -- Video Batch Handlers --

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
    <div className="min-h-screen font-sans relative">
      <div className="mesh-bg-animated"></div>

      <nav className="glass-nav fixed top-0 w-full z-50 px-6 py-4 transition-all">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3 cursor-pointer group" onClick={reset}>
                <div className="relative">
                    <div className="bg-gradient-to-br from-indigo-600 to-violet-600 p-2.5 rounded-xl text-white shadow-lg group-hover:shadow-indigo-500/50 transition-all duration-300">
                        <Zap className="w-6 h-6 fill-current" />
                    </div>
                </div>
                <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
                        Sticker<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">Genius</span>
                    </h1>
                </div>
            </div>
            
            <div className="flex items-center gap-4 sm:gap-6">
                <div className="hidden sm:flex flex-col items-end">
                    <span className="text-xs font-bold text-gray-800 tracking-wide uppercase">{t('nav.version')}</span>
                </div>
                <div className="h-8 w-px bg-gray-300 hidden sm:block"></div>
                
                <div className="flex items-center gap-3">
                  <LanguageSwitcher />
                  <button 
                    onClick={() => setIsSettingsOpen(true)}
                    className="p-2.5 rounded-full bg-white/50 hover:bg-white/80 backdrop-blur-md border border-white/40 text-gray-700 transition-all shadow-sm hover:shadow-md hover:text-indigo-600"
                    title={t('settings.title')}
                  >
                    <Settings className="w-5 h-5" />
                  </button>
                </div>
            </div>
        </div>
      </nav>

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />

      <main className="relative pt-32 pb-16 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto min-h-[calc(100vh-160px)]">
            
            {error && (
                <div className="max-w-2xl mx-auto mb-8 animate-fade-in-up">
                    <div className="bg-red-50/90 backdrop-blur-md border border-red-200 p-4 rounded-2xl flex items-start gap-4 shadow-lg">
                        <div className="bg-red-100 p-2 rounded-full">
                            <AlertCircle className="w-5 h-5 text-red-600" />
                        </div>
                        <div className="flex-1">
                            <h3 className="font-bold text-red-900">{t('status.error_head')}</h3>
                            <p className="text-red-700 text-sm mt-1">{error}</p>
                        </div>
                        <button onClick={() => setError(null)} className="text-xs font-bold text-red-500 hover:text-red-700 bg-white px-3 py-1 rounded-full shadow-sm">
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
                        <div className="bg-white/80 backdrop-blur-xl p-6 rounded-3xl shadow-2xl relative z-10">
                            <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
                        </div>
                    </div>
                    <h3 className="text-3xl font-bold text-gray-800 mt-10 mb-3 tracking-tight">{statusMessage}</h3>
                    <p className="text-gray-500 font-bold bg-white/60 px-6 py-2 rounded-full border border-white/40 shadow-sm backdrop-blur-sm">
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
                            <div className="bg-white/95 backdrop-blur-xl rounded-[2.5rem] w-full max-w-5xl max-h-[90vh] overflow-y-auto relative shadow-2xl border border-white/40">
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
                            className="group flex items-center gap-2 px-6 py-3 rounded-full bg-white/70 backdrop-blur-md border border-white/50 text-gray-600 font-bold text-sm hover:bg-white hover:shadow-lg transition-all"
                        >
                            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> 
                            {t('common.start_over')}
                        </button>
                        
                        {mode === 'VIDEO_GIF' && (
                            <button 
                                onClick={reset} 
                                className="flex items-center gap-2 px-6 py-3 rounded-full bg-indigo-50/80 backdrop-blur-md border border-indigo-100 text-indigo-700 font-bold text-sm hover:bg-indigo-100 hover:shadow-lg transition-all"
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
    </div>
  );
};

export default App;
