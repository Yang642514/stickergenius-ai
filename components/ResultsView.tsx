
import React, { useState } from 'react';
import { ProcessedSticker } from '../types';
import { Download, CheckCircle, Loader2, Package, PlayCircle } from 'lucide-react';
// @ts-ignore
import JSZip from 'jszip';
import { useTranslation } from 'react-i18next';

interface ResultsViewProps {
  stickers: ProcessedSticker[];
}

export const ResultsView: React.FC<ResultsViewProps> = ({ 
  stickers, 
}) => {
  const { t } = useTranslation();
  const [isZipping, setIsZipping] = useState(false);

  const handleDownload = (sticker: ProcessedSticker) => {
    let ext = 'png';
    if (sticker.mimeType === 'image/gif') ext = 'gif';
    
    const link = document.createElement('a');
    link.href = sticker.url;
    link.download = `sticker_${sticker.id}.${ext}`;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadAll = async () => {
    if (isZipping) return;

    try {
      setIsZipping(true);
      const zip = new JSZip();

      const stickersFolder = zip.folder("main_stickers_240x240");

      stickers.forEach((sticker) => {
        const ext = sticker.mimeType === 'image/gif' ? 'gif' : 'png';
        stickersFolder.file(`sticker_${sticker.id}.${ext}`, sticker.blob);
      });

      const content = await zip.generateAsync({ type: "blob" });
      
      const url = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      link.download = "sticker_pack_processed.zip";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch (error) {
      console.error("Failed to zip files", error);
      alert("Failed to create zip file. Please try downloading individually.");
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="flex flex-col h-full animate-fade-in-up w-full max-w-7xl mx-auto">
       {/* Header */}
       <div className="glass-panel p-8 rounded-[2rem] flex flex-col sm:flex-row justify-between items-center mb-8 shadow-xl border-white/50 dark:border-white/10">
        <div className="mb-4 sm:mb-0 text-center sm:text-left">
            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">{t('results.title')}</h2>
            <p className="text-gray-500 dark:text-gray-400 font-medium text-lg">{t('results.subtitle')}</p>
        </div>
        <button 
             onClick={handleDownloadAll}
             disabled={isZipping || stickers.length === 0}
             className={`flex items-center gap-3 px-8 py-4 text-sm font-bold text-white rounded-full shadow-lg transition-all transform hover:scale-105
                ${isZipping || stickers.length === 0 ? 'bg-gray-400 dark:bg-gray-600 cursor-not-allowed' : 'bg-gradient-to-r from-emerald-500 to-green-600 hover:shadow-green-500/30'}
             `}
           >
             {isZipping ? (
               <>
                <Loader2 className="w-5 h-5 animate-spin" /> {t('results.packaging')}
               </>
             ) : (
               <>
                <Package className="w-5 h-5" /> {t('results.download_zip')}
               </>
             )}
        </button>
      </div>

      <div className="w-full">
            <h3 className="font-bold text-gray-800 dark:text-gray-200 text-xl mb-6 flex items-center gap-3 px-2">
                <CheckCircle className="w-6 h-6 text-emerald-500 fill-emerald-100 dark:fill-emerald-900" /> 
                {t('results.main_stickers', {count: stickers.length})}
            </h3>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                {stickers.map((sticker) => (
                    <div key={sticker.id} className="group relative glass-card rounded-2xl p-4 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 dark:bg-slate-800/60 dark:border-white/5">
                        <div className="aspect-square bg-[url('https://www.transparenttextures.com/patterns/subtle-grey.png')] bg-white/50 dark:bg-slate-700/50 rounded-xl mb-4 overflow-hidden flex items-center justify-center relative border border-white/60 dark:border-white/10">
                            <img src={sticker.url} className="w-full h-full object-contain p-2" alt="Sticker" />
                            {sticker.mimeType === 'image/gif' && (
                                <div className="absolute bottom-2 right-2 pointer-events-none">
                                    <div className="bg-black/60 backdrop-blur-sm rounded-full p-1.5 shadow-md">
                                        <PlayCircle className="w-4 h-4 text-white" />
                                    </div>
                                </div>
                            )}
                             <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                                <button 
                                    onClick={() => handleDownload(sticker)}
                                    className="bg-white text-gray-900 p-3 rounded-full hover:bg-gray-100 shadow-xl transform hover:scale-110 transition-transform"
                                    title="Download Single"
                                >
                                    <Download className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                        
                        <div className="flex justify-between items-center px-1">
                             <div className="flex flex-col">
                                <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500 tracking-wider">{t('results.size_label')}</span>
                                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">{sticker.width}px</span>
                             </div>
                             <div className="flex flex-col items-end">
                                <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500 tracking-wider">{t('results.weight_label')}</span>
                                <span className={`text-xs font-bold ${sticker.sizeKB > 500 ? 'text-red-500 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'}`}>
                                    {sticker.sizeKB} KB
                                </span>
                             </div>
                        </div>
                        
                        {sticker.sizeKB > 500 && (
                            <div className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] px-2 py-1 rounded-full font-bold shadow-md z-10 animate-pulse">
                                &gt;500KB
                            </div>
                        )}
                        <div className="absolute top-3 left-3 bg-gray-900/10 dark:bg-black/40 backdrop-blur-md text-gray-700 dark:text-gray-200 text-[9px] px-2 py-1 rounded-md font-mono font-bold z-10 uppercase border border-white/20 dark:border-white/5">
                            {sticker.mimeType === 'image/gif' ? 'GIF' : 'PNG'}
                        </div>
                    </div>
                ))}
            </div>
             {stickers.length === 0 && (
                    <div className="py-24 text-center">
                        <div className="inline-block p-8 bg-white/40 dark:bg-slate-800/40 rounded-full mb-6 backdrop-blur-sm border border-white/40 dark:border-white/10">
                            <Package className="w-10 h-10 text-gray-300 dark:text-gray-600" />
                        </div>
                        <p className="text-gray-400 dark:text-gray-500 font-medium text-lg">{t('results.empty')}</p>
                    </div>
                )}
      </div>
    </div>
  );
};
