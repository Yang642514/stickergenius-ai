
import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Wand2, Image as ImageIcon, Upload, Sparkles, RefreshCw, Scissors, ChevronRight, Settings2, User, Clapperboard, Palette, Grid, Languages } from 'lucide-react';
import { fileToBase64 } from '../utils/imageUtils';
import { analyzeCharacter, generateStickerImage, translatePrompt, fetchImageModels, PollinationsModel } from '../services/geminiService';

interface StickerGeneratorProps {
  onImageGenerated: (imgUrl: string) => void;
  onBack: () => void;
}

const STYLES = [
  { id: '3d', label: 'style_3d', prompt: '3d render, pixar style, c4d, octane render, cute, glossy' },
  { id: 'flat', label: 'style_flat', prompt: 'flat vector art, corporate memphis, simple shapes, clean lines, notion style' },
  { id: 'anime', label: 'style_anime', prompt: 'anime style, studio ghibli, vibrant colors, cell shaded, detailed' },
  { id: 'pixel', label: 'style_pixel', prompt: 'pixel art, 16-bit, retro game, dithering' },
  { id: 'watercolor', label: 'style_watercolor', prompt: 'watercolor painting, soft edges, artistic, paper texture' },
  { id: 'emoji', label: 'style_emoji', prompt: 'emoji style, apple emoji, expressive, round' },
];

const GRID_OPTIONS = [
  { id: '2x2', label: '2x2 (4)' },
  { id: '3x3', label: '3x3 (9)' },
  { id: '4x4', label: '4x4 (16)' },
];

export const StickerGenerator: React.FC<StickerGeneratorProps> = ({ onImageGenerated, onBack }) => {
  const { t } = useTranslation();
  
  // State
  const [refImage, setRefImage] = useState<string | null>(null);
  const [refBase64, setRefBase64] = useState<string | null>(null);
  
  const [characterDesc, setCharacterDesc] = useState("");
  const [scenarioDesc, setScenarioDesc] = useState("");
  
  const [imageModels, setImageModels] = useState<PollinationsModel[]>([]);
  const [selectedModel, setSelectedModel] = useState("flux");
  const [isLoadingModels, setIsLoadingModels] = useState(false);

  const [selectedStyle, setSelectedStyle] = useState(STYLES[0]);
  const [selectedGrid, setSelectedGrid] = useState(GRID_OPTIONS[1].id); // Default 3x3
  
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusText, setStatusText] = useState("");
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load models on mount (using cache)
  useEffect(() => {
      refreshModels(false);
  }, []);

  const refreshModels = async (force = true) => {
      setIsLoadingModels(true);
      // Pass force flag
      const models = await fetchImageModels(undefined, force);
      if (models.length > 0) {
          setImageModels(models);
          // Default to flux if available, else first one
          if (models.some(m => m.name === 'flux')) setSelectedModel('flux');
          else setSelectedModel(models[0].name);
      } else {
          // Fallback
          setImageModels([{ name: 'flux', description: 'Flux', type: 'image' }, { name: 'turbo', description: 'Turbo', type: 'image' }]);
      }
      setIsLoadingModels(false);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      setRefImage(url);
      
      const b64 = await fileToBase64(file);
      setRefBase64(b64);
      
      if (b64) {
          handleAnalyze(b64);
      }
    }
  };

  const handleAnalyze = async (b64: string) => {
    try {
      setIsAnalyzing(true);
      const desc = await analyzeCharacter(b64);
      setCharacterDesc(desc);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerate = async () => {
    if (!characterDesc) {
        alert(t('generator.error_no_desc'));
        return;
    }
    try {
      setIsGenerating(true);
      
      setStatusText(t('generator.status_translating'));
      const engChar = await translatePrompt(characterDesc);
      const engScene = await translatePrompt(scenarioDesc);

      setStatusText(t('generator.generating'));
      const combinedPrompt = `Character: ${engChar}. Action/Scenario: ${engScene || 'posing multiple expressions'}.`;
      
      const url = await generateStickerImage(combinedPrompt, selectedStyle.prompt, selectedModel, selectedGrid);
      setGeneratedImage(url);
    } catch (e: any) {
      alert(e.message || "Generation failed.");
    } finally {
      setIsGenerating(false);
      setStatusText("");
    }
  };

  return (
    <div className="max-w-7xl mx-auto animate-fade-in-up pb-12 h-full">
      <div className="flex items-center justify-between mb-8">
        <button onClick={onBack} className="text-gray-500 hover:text-indigo-600 font-bold text-sm flex items-center gap-2 transition-colors">
          ← {t('bg_remover.back')}
        </button>
        <div className="flex items-center gap-2">
           <div className="bg-purple-100 p-2 rounded-lg text-purple-600">
             <Sparkles className="w-5 h-5"/>
           </div>
           <h2 className="text-2xl font-bold text-gray-800">{t('generator.title')}</h2>
        </div>
        <div className="w-20"></div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 h-full">
        
        {/* LEFT COLUMN: CONTROLS */}
        <div className="xl:col-span-4 space-y-6 overflow-y-auto max-h-[calc(100vh-200px)] custom-scrollbar pr-2">
            
            {/* 1. Reference Image */}
            <div className="glass-panel p-6 rounded-2xl">
                <h3 className="text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-2">
                    <Upload className="w-4 h-4" /> {t('generator.section_ref')}
                </h3>
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-300 rounded-xl p-4 cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-all flex flex-col items-center justify-center min-h-[140px] relative overflow-hidden group"
                >
                    <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={handleFileSelect} />
                    
                    {refImage ? (
                        <>
                            <img src={refImage} className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform" alt="Ref" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-indigo-700 shadow-sm">
                                    {t('generator.change_image')}
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="bg-indigo-100 p-3 rounded-full mb-2">
                                <ImageIcon className="w-6 h-6 text-indigo-500" />
                            </div>
                            <p className="text-xs text-gray-500 font-medium text-center">{t('generator.upload_placeholder')}</p>
                        </>
                    )}
                </div>
                {isAnalyzing && (
                    <div className="mt-2 text-center text-xs text-indigo-500 font-bold flex items-center justify-center gap-2">
                        <RefreshCw className="w-3 h-3 animate-spin"/> {t('generator.analyzing')}
                    </div>
                )}
            </div>

            {/* 2. Character & Scenario Prompts */}
            <div className="glass-panel p-6 rounded-2xl space-y-4">
                {/* Character */}
                <div>
                    <h3 className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-2">
                        <User className="w-4 h-4" /> {t('generator.label_char')}
                    </h3>
                    <div className="relative">
                        <textarea
                            value={characterDesc}
                            onChange={(e) => setCharacterDesc(e.target.value)}
                            placeholder={t('generator.ph_char')}
                            className="w-full h-20 p-3 rounded-xl border border-gray-200 bg-gray-50 text-xs focus:ring-2 focus:ring-purple-500 outline-none resize-none font-medium leading-relaxed pr-8"
                        />
                        <div className="absolute bottom-2 right-2 text-gray-400" title="Auto-translates to English">
                            <Languages className="w-3 h-3" />
                        </div>
                    </div>
                </div>

                {/* Scenario */}
                <div>
                    <h3 className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-2">
                        <Clapperboard className="w-4 h-4" /> {t('generator.label_scene')}
                    </h3>
                    <textarea
                        value={scenarioDesc}
                        onChange={(e) => setScenarioDesc(e.target.value)}
                        placeholder={t('generator.ph_scene')}
                        className="w-full h-16 p-3 rounded-xl border border-gray-200 bg-gray-50 text-xs focus:ring-2 focus:ring-purple-500 outline-none resize-none font-medium leading-relaxed"
                    />
                </div>
            </div>

            {/* 3. Settings */}
            <div className="glass-panel p-6 rounded-2xl space-y-5">
                 
                 <div className="flex gap-4">
                     {/* Grid Size */}
                     <div className="flex-1">
                        <h3 className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-2">
                            <Grid className="w-4 h-4" /> {t('generator.label_grid')}
                        </h3>
                        <select
                            value={selectedGrid}
                            onChange={(e) => setSelectedGrid(e.target.value)}
                            className="w-full p-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold text-gray-700 focus:ring-2 focus:ring-purple-500 outline-none cursor-pointer"
                        >
                            {GRID_OPTIONS.map(g => (
                                <option key={g.id} value={g.id}>{g.label}</option>
                            ))}
                        </select>
                     </div>

                     {/* Model Selector */}
                     <div className="flex-1">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                                <Settings2 className="w-4 h-4" /> {t('generator.label_model')}
                            </h3>
                            <button onClick={() => refreshModels(true)} disabled={isLoadingModels}>
                                <RefreshCw className={`w-3 h-3 text-gray-400 hover:text-purple-600 ${isLoadingModels ? 'animate-spin' : ''}`} />
                            </button>
                        </div>
                        <select
                            value={selectedModel}
                            onChange={(e) => setSelectedModel(e.target.value)}
                            className="w-full p-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold text-gray-700 focus:ring-2 focus:ring-purple-500 outline-none cursor-pointer"
                        >
                            {imageModels.map(m => (
                                <option key={m.name} value={m.name}>{m.description || m.name}</option>
                            ))}
                        </select>
                     </div>
                 </div>

                 {/* Style Grid */}
                 <div>
                    <h3 className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-2">
                        <Palette className="w-4 h-4" /> {t('generator.label_style')}
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                        {STYLES.map(style => (
                            <button
                                key={style.id}
                                onClick={() => setSelectedStyle(style)}
                                className={`p-2 text-xs font-bold rounded-lg border transition-all text-left truncate
                                    ${selectedStyle.id === style.id 
                                        ? 'border-purple-500 bg-purple-50 text-purple-700 shadow-sm' 
                                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'}
                                `}
                            >
                                {t(`generator.${style.label}`)}
                            </button>
                        ))}
                    </div>
                 </div>
            </div>

            {/* Generate Button */}
            <button 
                onClick={handleGenerate}
                disabled={!characterDesc || isGenerating}
                className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl font-bold shadow-xl hover:shadow-purple-500/30 transform hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
                {isGenerating ? <RefreshCw className="w-5 h-5 animate-spin"/> : <Sparkles className="w-5 h-5"/>}
                {isGenerating ? statusText || t('generator.generating') : t('generator.generate_btn')}
            </button>

        </div>

        {/* RIGHT COLUMN: PREVIEW */}
        <div className="xl:col-span-8 h-full flex flex-col">
            <div className="flex-1 bg-white/50 backdrop-blur-sm rounded-3xl border-2 border-dashed border-gray-200 flex items-center justify-center relative overflow-hidden group min-h-[500px]">
                
                {generatedImage ? (
                    <img src={generatedImage} className="w-full h-full object-contain p-4" alt="Generated" />
                ) : (
                    <div className="text-center p-8 opacity-40">
                        <div className="inline-block p-6 bg-gray-100 rounded-full mb-4">
                            <ImageIcon className="w-12 h-12 text-gray-400" />
                        </div>
                        <p className="text-xl font-bold text-gray-400">{t('generator.preview_placeholder')}</p>
                    </div>
                )}

                {isGenerating && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-md flex flex-col items-center justify-center z-10">
                        <div className="relative mb-4">
                            <div className="absolute inset-0 bg-purple-400 blur-xl opacity-30 animate-pulse rounded-full"></div>
                            <img src="https://cdn.dribbble.com/users/1222668/screenshots/4236681/media/016e6d1c4728564a938813735624773a.gif" className="w-24 h-24 rounded-full relative z-10 object-cover" alt="Loading" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800">{statusText}</h3>
                        <p className="text-gray-500 text-sm mt-2">{t('generator.generating_hint')}</p>
                    </div>
                )}
            </div>

            {generatedImage && (
                <div className="flex justify-end mt-6 gap-4">
                     <button 
                        onClick={() => window.open(generatedImage, '_blank')}
                        className="px-6 py-3 rounded-xl font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 shadow-sm transition-colors"
                     >
                        {t('bg_remover.download')}
                     </button>
                     <button 
                        onClick={() => onImageGenerated(generatedImage)}
                        className="px-8 py-3 rounded-xl font-bold text-white bg-green-600 hover:bg-green-700 shadow-lg hover:shadow-green-500/30 transition-all flex items-center gap-2 animate-pulse-glow"
                     >
                        <Scissors className="w-5 h-5" />
                        {t('generator.cut_stickers_btn')} <ChevronRight className="w-4 h-4" />
                     </button>
                </div>
            )}
        </div>

      </div>
    </div>
  );
};
