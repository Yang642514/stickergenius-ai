import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Wand2, Image as ImageIcon, Upload, Sparkles, RefreshCw, Scissors, ChevronRight, Settings2, User, Clapperboard, Palette, Grid, Languages, Type, Sliders, Save, Trash2, ArrowLeft, PenTool } from 'lucide-react';
import { fileToBase64 } from '../utils/imageUtils';
import { generateStickerImage, translatePrompt, fetchImageModels, PollinationsModel } from '../services/geminiService';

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
  { id: 'custom', label: 'style_custom', prompt: '' }, // Custom Style Option
];

const GRID_OPTIONS = [
  { id: '1x1', label: 'grid_single' }, // New Single Sticker Mode
  { id: '2x2', label: 'grid_2x2' },
  { id: '3x3', label: 'grid_3x3' },
  { id: '4x4', label: 'grid_4x4' },
];

type GeneratorMode = 'TEXT' | 'IMAGE';

export const StickerGenerator: React.FC<StickerGeneratorProps> = ({ onImageGenerated, onBack }) => {
  const { t } = useTranslation();
  
  // State
  const [mode, setMode] = useState<GeneratorMode>('TEXT');
  
  // Image Mode State
  const [refImage, setRefImage] = useState<string | null>(null);
  const [refBase64, setRefBase64] = useState<string | null>(null);
  const [strength, setStrength] = useState(0.55); // Default balance

  // Prompt State
  const [characterDesc, setCharacterDesc] = useState("");
  const [scenarioDesc, setScenarioDesc] = useState("");
  
  // Custom Style State
  const [customStylePrompt, setCustomStylePrompt] = useState("");
  
  // Config State
  const [imageModels, setImageModels] = useState<PollinationsModel[]>([]);
  const [selectedModel, setSelectedModel] = useState("flux");
  const [isLoadingModels, setIsLoadingModels] = useState(false);

  const [selectedStyle, setSelectedStyle] = useState(STYLES[0]);
  const [selectedGrid, setSelectedGrid] = useState('3x3'); 
  
  // Execution State
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusText, setStatusText] = useState("");
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Load models on mount (using cache)
  useEffect(() => {
      refreshModels(false);
  }, []);

  // Scroll to preview on mobile when generated
  useEffect(() => {
    if (generatedImage && window.innerWidth < 1280) { // < xl
        setTimeout(() => {
            previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }
  }, [generatedImage]);

  const refreshModels = async (force = true) => {
      setIsLoadingModels(true);
      const models = await fetchImageModels(undefined, force);
      if (models.length > 0) {
          setImageModels(models);
          // Only override selected model if it's not in the new list (or if default)
          if (!models.some(m => m.name === selectedModel)) {
               if (models.some(m => m.name === 'flux')) setSelectedModel('flux');
               else setSelectedModel(models[0].name);
          }
      } else {
          // Fallback if fetch fails entirely
          setImageModels([
              { name: 'flux', description: 'Flux', type: 'image', capabilities: ['txt2img', 'img2img'] }, 
              { name: 'turbo', description: 'Turbo', type: 'image', capabilities: ['txt2img', 'img2img'] }
          ]);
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
    }
  };

  const clearImage = () => {
      setRefImage(null);
      setRefBase64(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleGenerate = async () => {
    if (!characterDesc) {
        alert(t('generator.error_no_desc'));
        return;
    }
    if (mode === 'IMAGE' && !refBase64) {
        alert(t('generator.error_no_image'));
        return;
    }

    try {
      setIsGenerating(true);
      
      setStatusText(t('generator.status_translating'));
      const engChar = await translatePrompt(characterDesc);
      const engScene = await translatePrompt(scenarioDesc);
      
      let stylePrompt = selectedStyle.prompt;
      if (selectedStyle.id === 'custom') {
          // If custom is empty, fallback to simple style tag or nothing
          stylePrompt = customStylePrompt ? `${customStylePrompt} style` : "";
      }

      setStatusText(t('generator.generating'));
      const combinedPrompt = `Character: ${engChar}. Action/Scenario: ${engScene || 'posing multiple expressions'}.`;
      
      const url = await generateStickerImage(
          combinedPrompt, 
          stylePrompt, 
          selectedModel, 
          selectedGrid,
          mode === 'IMAGE' ? refBase64 : null, // Pass base64 only if in Image mode
          strength // Pass strength
      );
      setGeneratedImage(url);
    } catch (e: any) {
      alert(e.message || "Generation failed.");
    } finally {
      setIsGenerating(false);
      setStatusText("");
    }
  };

  // --- Sub-Components for ordered rendering ---

  const renderRefImageSection = () => (
    <div className="glass-panel p-6 rounded-2xl animate-fade-in mb-6">
        <div className="flex justify-between items-center mb-3">
             <h3 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase flex items-center gap-2">
                <Upload className="w-4 h-4" /> {t('generator.section_ref')}
            </h3>
            {refImage && (
                <button onClick={clearImage} className="text-red-500 hover:bg-red-50 p-1 rounded">
                    <Trash2 className="w-3.5 h-3.5"/>
                </button>
            )}
        </div>
        
        <div 
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-4 cursor-pointer transition-all flex flex-col items-center justify-center min-h-[160px] relative overflow-hidden group
                 ${refImage 
                    ? 'border-purple-300 dark:border-purple-800 bg-purple-50 dark:bg-purple-900/20' 
                    : 'border-gray-300 dark:border-slate-600 hover:border-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/10'}
            `}
        >
            <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={handleFileSelect} />
            
            {refImage ? (
                <>
                    <img src={refImage} className="absolute inset-0 w-full h-full object-contain p-2" alt="Ref" />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="bg-white/90 backdrop-blur px-4 py-2 rounded-full text-xs font-bold text-indigo-700 shadow-sm flex items-center gap-2">
                            <RefreshCw className="w-3 h-3"/> {t('generator.change_image')}
                        </div>
                    </div>
                </>
            ) : (
                <>
                    <div className="bg-purple-100 dark:bg-purple-900/50 p-4 rounded-full mb-3">
                        <ImageIcon className="w-8 h-8 text-purple-500 dark:text-purple-400" />
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium text-center">{t('generator.upload_placeholder')}</p>
                </>
            )}
        </div>

        {/* Strength Slider */}
        {refImage && (
            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-slate-700/50">
                 <div className="flex justify-between items-center mb-2">
                     <label className="text-xs font-bold text-gray-600 dark:text-gray-300 flex items-center gap-1">
                        <Sliders className="w-3 h-3"/> {t('generator.strength_label')}
                     </label>
                     <span className="text-[10px] font-mono bg-gray-100 dark:bg-slate-700 px-1.5 py-0.5 rounded text-gray-600 dark:text-gray-300">
                         {Math.round(strength * 100)}%
                     </span>
                 </div>
                 <input 
                    type="range" 
                    min="0.1" 
                    max="0.9" 
                    step="0.05"
                    value={strength}
                    onChange={(e) => setStrength(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-gray-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-600"
                 />
                 <div className="flex justify-between text-[9px] text-gray-400 mt-1 uppercase font-bold tracking-wide">
                     <span>{t('generator.strength_low')}</span>
                     <span>{t('generator.strength_high')}</span>
                 </div>
            </div>
        )}
    </div>
  );

  const renderConfigurationSection = () => (
    <div className="glass-panel p-6 rounded-2xl space-y-5 mb-6">
         
         <div className="flex gap-4">
             {/* Grid Size */}
             <div className="flex-1">
                <h3 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2 flex items-center gap-2">
                    <Grid className="w-4 h-4" /> {t('generator.label_grid')}
                </h3>
                <select
                    value={selectedGrid}
                    onChange={(e) => setSelectedGrid(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-800 text-xs font-bold text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-purple-500 outline-none cursor-pointer"
                >
                    {GRID_OPTIONS.map(g => (
                        <option key={g.id} value={g.id}>{t(`generator.${g.label}`)}</option>
                    ))}
                </select>
             </div>

             {/* Model Selector */}
             <div className="flex-1">
                <div className="flex justify-between items-center mb-2">
                    <h3 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase flex items-center gap-2">
                        <Settings2 className="w-4 h-4" /> {t('generator.label_model')}
                    </h3>
                    <button onClick={() => refreshModels(true)} disabled={isLoadingModels}>
                        <RefreshCw className={`w-3 h-3 text-gray-400 hover:text-purple-600 ${isLoadingModels ? 'animate-spin' : ''}`} />
                    </button>
                </div>
                <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-800 text-xs font-bold text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-purple-500 outline-none cursor-pointer"
                >
                    {imageModels.map(m => {
                        // Add capability hint to label if available
                        const caps = m.capabilities ? ` [${m.capabilities.join('/')}]` : '';
                        return (
                            <option key={m.name} value={m.name}>
                                {m.description || m.name}{caps}
                            </option>
                        );
                    })}
                </select>
             </div>
         </div>

         {/* Style Grid */}
         <div>
            <h3 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2 flex items-center gap-2">
                <Palette className="w-4 h-4" /> {t('generator.label_style')}
            </h3>
            <div className="grid grid-cols-2 gap-2">
                {STYLES.map(style => (
                    <button
                        key={style.id}
                        onClick={() => setSelectedStyle(style)}
                        className={`p-2 text-xs font-bold rounded-lg border transition-all text-left truncate flex items-center gap-2
                            ${selectedStyle.id === style.id 
                                ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 shadow-sm' 
                                : 'border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:border-gray-300'}
                        `}
                    >
                        {style.id === 'custom' && <PenTool className="w-3 h-3 flex-shrink-0" />}
                        {t(`generator.${style.label}`)}
                    </button>
                ))}
            </div>
            
            {/* Custom Style Input */}
            {selectedStyle.id === 'custom' && (
                <div className="mt-3 animate-fade-in-up">
                    <input
                        type="text"
                        value={customStylePrompt}
                        onChange={(e) => setCustomStylePrompt(e.target.value)}
                        placeholder={t('generator.custom_style_ph')}
                        className="w-full p-2.5 rounded-xl border border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-900/10 text-xs text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-purple-500 outline-none"
                    />
                </div>
            )}
         </div>
    </div>
  );

  const renderPromptsSection = () => (
    <div className="glass-panel p-6 rounded-2xl space-y-4 mb-6">
        {/* Character */}
        <div>
            <h3 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2 flex items-center gap-2">
                <User className="w-4 h-4" /> {t('generator.label_char')}
            </h3>
            <div className="relative">
                <textarea
                    value={characterDesc}
                    onChange={(e) => setCharacterDesc(e.target.value)}
                    placeholder={t('generator.ph_char')}
                    className="w-full h-20 p-3 rounded-xl border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-800 text-xs text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-purple-500 outline-none resize-none font-medium leading-relaxed pr-8"
                />
                <div className="absolute bottom-2 right-2 text-gray-400" title="Auto-translates to English">
                    <Languages className="w-3 h-3" />
                </div>
            </div>
        </div>

        {/* Scenario */}
        <div>
            <h3 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2 flex items-center gap-2">
                <Clapperboard className="w-4 h-4" /> {t('generator.label_scene')}
            </h3>
            <textarea
                value={scenarioDesc}
                onChange={(e) => setScenarioDesc(e.target.value)}
                placeholder={t('generator.ph_scene')}
                className="w-full h-16 p-3 rounded-xl border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-800 text-xs text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-purple-500 outline-none resize-none font-medium leading-relaxed"
            />
        </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto animate-fade-in-up pb-12 h-full">
      <div className="flex items-center justify-between mb-6 sm:mb-8 sticky top-20 z-10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm py-2 px-2 rounded-xl">
        <button 
            onClick={onBack} 
            className="group flex items-center gap-2 px-6 py-3 rounded-full bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/50 dark:border-white/10 text-gray-600 dark:text-gray-300 font-bold text-sm hover:bg-white dark:hover:bg-slate-700 hover:shadow-lg transition-all"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> {t('bg_remover.back')}
        </button>
        <div className="flex items-center gap-2">
           <div className="bg-purple-100 dark:bg-purple-900/50 p-2 rounded-lg text-purple-600 dark:text-purple-300">
             <Sparkles className="w-5 h-5"/>
           </div>
           <h2 className="text-lg sm:text-2xl font-bold text-gray-800 dark:text-white">{t('generator.title')}</h2>
        </div>
        <div className="w-10 sm:w-20"></div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 h-full">
        
        {/* LEFT COLUMN: CONTROLS */}
        <div className="xl:col-span-4 space-y-6 xl:overflow-y-auto xl:max-h-[calc(100vh-200px)] custom-scrollbar xl:pr-2">
            
            {/* Mode Tabs */}
            <div className="glass-panel p-1.5 rounded-2xl flex gap-1 bg-gray-100 dark:bg-slate-800 border-none shadow-inner mb-6">
                <button 
                    onClick={() => setMode('TEXT')}
                    className={`flex-1 py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all
                        ${mode === 'TEXT' 
                        ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-md ring-1 ring-black/5' 
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'}
                    `}
                >
                    <Type className="w-4 h-4" /> {t('generator.mode_text')}
                </button>
                <button 
                    onClick={() => setMode('IMAGE')}
                    className={`flex-1 py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all
                        ${mode === 'IMAGE' 
                        ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-300 shadow-md ring-1 ring-black/5' 
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'}
                    `}
                >
                    <ImageIcon className="w-4 h-4" /> {t('generator.mode_image')}
                </button>
            </div>

            {/* Render Sections based on Mode and Order */}
            {mode === 'TEXT' ? (
                <>
                    {/* Order: Settings -> Prompts */}
                    {renderConfigurationSection()}
                    {renderPromptsSection()}
                </>
            ) : (
                <>
                    {/* Order: Ref Image -> Settings -> Prompts */}
                    {renderRefImageSection()}
                    {renderConfigurationSection()}
                    {renderPromptsSection()}
                </>
            )}

            {/* Generate Button */}
            <button 
                onClick={handleGenerate}
                disabled={!characterDesc || isGenerating || (mode === 'IMAGE' && !refBase64)}
                className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl font-bold shadow-xl hover:shadow-purple-500/30 transform hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 active:scale-95"
            >
                {isGenerating ? <RefreshCw className="w-5 h-5 animate-spin"/> : <Sparkles className="w-5 h-5"/>}
                {isGenerating ? statusText || t('generator.generating') : t('generator.generate_btn')}
            </button>

        </div>

        {/* RIGHT COLUMN: PREVIEW */}
        <div ref={previewRef} className="xl:col-span-8 h-full flex flex-col">
            <div className="flex-1 bg-white/50 dark:bg-slate-800/40 backdrop-blur-sm rounded-3xl border-2 border-dashed border-gray-200 dark:border-slate-600 flex items-center justify-center relative overflow-hidden group min-h-[400px] xl:min-h-[500px]">
                
                {generatedImage ? (
                    <img src={generatedImage} className="w-full h-full object-contain p-4" alt="Generated" />
                ) : (
                    <div className="text-center p-8 opacity-40">
                        <div className="inline-block p-6 bg-gray-100 dark:bg-slate-700 rounded-full mb-4">
                            <ImageIcon className="w-12 h-12 text-gray-400 dark:text-gray-500" />
                        </div>
                        <p className="text-xl font-bold text-gray-400 dark:text-gray-500">{t('generator.preview_placeholder')}</p>
                    </div>
                )}

                {isGenerating && (
                    <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md flex flex-col items-center justify-center z-10">
                        <div className="relative mb-4">
                            <div className="absolute inset-0 bg-purple-400 blur-xl opacity-30 animate-pulse rounded-full"></div>
                            <img src="https://cdn.dribbble.com/users/1222668/screenshots/4236681/media/016e6d1c4728564a938813735624773a.gif" className="w-24 h-24 rounded-full relative z-10 object-cover" alt="Loading" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 dark:text-white">{statusText}</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">{t('generator.generating_hint')}</p>
                    </div>
                )}
            </div>

            {generatedImage && (
                <div className="flex justify-end mt-6 gap-4">
                     <button 
                        onClick={() => {
                            const link = document.createElement('a');
                            link.href = generatedImage;
                            link.download = `sticker_ai_gen_${Date.now()}.png`;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                        }}
                        className="px-6 py-3 rounded-xl font-bold text-gray-600 dark:text-gray-300 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 shadow-sm transition-colors flex items-center gap-2"
                     >
                        <Save className="w-4 h-4"/>
                        {t('generator.save_image_btn')}
                     </button>
                     <button 
                        onClick={() => onImageGenerated(generatedImage)}
                        className="px-8 py-3 rounded-xl font-bold text-white bg-green-600 hover:bg-green-700 shadow-lg hover:shadow-green-500/30 transition-all flex items-center gap-2 animate-pulse-glow active:scale-95"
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