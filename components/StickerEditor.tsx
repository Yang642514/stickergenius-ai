
import React, { useRef, useState, useEffect } from 'react';
import { BoundingBox, ExportFormat } from '../types';
import { Trash2, RotateCcw, Sparkles, Plus, MousePointer2, Grip, Wand2, Loader2, ChevronDown } from 'lucide-react';
import { cropImageForRefinement } from '../utils/imageUtils';
import { refineStickerSelection } from '../services/geminiService';
import { useTranslation } from 'react-i18next';

interface StickerEditorProps {
  imageUrl: string;
  sourceImage: HTMLImageElement;
  initialBoxes: BoundingBox[];
  onConfirm: (boxes: BoundingBox[], format: ExportFormat) => void;
  onRetake: () => void;
}

type InteractionMode = 'select' | 'draw';
type DragType = 'move' | 'resize-nw' | 'resize-ne' | 'resize-sw' | 'resize-se' | 'create' | null;

export const StickerEditor: React.FC<StickerEditorProps> = ({ 
  imageUrl,
  sourceImage,
  initialBoxes, 
  onConfirm,
  onRetake 
}) => {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [boxes, setBoxes] = useState<BoundingBox[]>(initialBoxes);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<InteractionMode>('select');
  const [refiningId, setRefiningId] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('WECHAT');
  
  // Dragging state
  const [dragType, setDragType] = useState<DragType>(null);
  const [startPos, setStartPos] = useState<{x: number, y: number} | null>(null);
  const [activeBoxSnapshot, setActiveBoxSnapshot] = useState<BoundingBox | null>(null);
  
  // -- Handlers --

  const handleDelete = (id: string) => {
    setBoxes(prev => prev.filter(b => b.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleRefine = async (boxId: string) => {
    const box = boxes.find(b => b.id === boxId);
    if (!box || refiningId) return;

    try {
      setRefiningId(boxId);
      // 1. Crop image around the box
      const { base64, cropBox } = await cropImageForRefinement(sourceImage, box);

      // 2. Send to AI
      const refinedLocal = await refineStickerSelection(base64);

      if (refinedLocal) {
        // 3. Map back to global coordinates
        const refinedGlobal: BoundingBox = {
          ...box,
          ymin: cropBox.ymin + (refinedLocal.ymin * cropBox.height),
          xmin: cropBox.xmin + (refinedLocal.xmin * cropBox.width),
          ymax: cropBox.ymin + (refinedLocal.ymax * cropBox.height),
          xmax: cropBox.xmin + (refinedLocal.xmax * cropBox.width),
        };

        setBoxes(prev => prev.map(b => b.id === boxId ? refinedGlobal : b));
      } else {
        alert("AI couldn't find a better sticker shape in this area.");
      }
    } catch (error) {
      console.error("Refinement failed", error);
      alert("Failed to refine selection. Please adjust manually.");
    } finally {
      setRefiningId(null);
    }
  };

  const getNormalizedPoint = (e: React.PointerEvent) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
    };
  };

  const handlePointerDown = (e: React.PointerEvent, box?: BoundingBox, type?: DragType) => {
    e.preventDefault(); 
    e.stopPropagation();
    
    if (refiningId) return;

    const point = getNormalizedPoint(e);
    setStartPos(point);

    if (mode === 'draw') {
      const newId = `manual-${Date.now()}`;
      const newBox: BoundingBox = {
        id: newId,
        xmin: point.x,
        ymin: point.y,
        xmax: point.x,
        ymax: point.y,
        label: 'Manual'
      };
      setBoxes(prev => [...prev, newBox]);
      setSelectedId(newId);
      setActiveBoxSnapshot(newBox);
      setDragType('create');
      return;
    }

    if (box && type) {
      setSelectedId(box.id);
      setActiveBoxSnapshot(box);
      setDragType(type);
    } else {
      setSelectedId(null);
      setDragType(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragType || !startPos || !activeBoxSnapshot || !selectedId || refiningId) return;
    
    const current = getNormalizedPoint(e);
    const dx = current.x - startPos.x;
    const dy = current.y - startPos.y;

    setBoxes(prev => prev.map(box => {
      if (box.id !== selectedId) return box;

      let newBox = { ...activeBoxSnapshot };

      if (dragType === 'move') {
        const w = newBox.xmax - newBox.xmin;
        const h = newBox.ymax - newBox.ymin;
        
        newBox.xmin = Math.max(0, Math.min(1 - w, newBox.xmin + dx));
        newBox.ymin = Math.max(0, Math.min(1 - h, newBox.ymin + dy));
        newBox.xmax = newBox.xmin + w;
        newBox.ymax = newBox.ymin + h;
      } 
      else if (dragType === 'create') {
        newBox.xmin = Math.min(startPos.x, current.x);
        newBox.ymin = Math.min(startPos.y, current.y);
        newBox.xmax = Math.max(startPos.x, current.x);
        newBox.ymax = Math.max(startPos.y, current.y);
      }
      else {
        if (dragType.includes('w')) newBox.xmin = Math.min(newBox.xmax - 0.01, activeBoxSnapshot.xmin + dx);
        if (dragType.includes('e')) newBox.xmax = Math.max(newBox.xmin + 0.01, activeBoxSnapshot.xmax + dx);
        if (dragType.includes('n')) newBox.ymin = Math.min(newBox.ymax - 0.01, activeBoxSnapshot.ymin + dy);
        if (dragType.includes('s')) newBox.ymax = Math.max(newBox.ymin + 0.01, activeBoxSnapshot.ymax + dy);
      }
      return newBox;
    }));
  };

  const handlePointerUp = () => {
    setDragType(null);
    setStartPos(null);
    setActiveBoxSnapshot(null);
    if (mode === 'draw') {
      setMode('select'); 
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && !refiningId) {
        handleDelete(selectedId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, refiningId]);


  return (
    <div className="flex flex-col h-full select-none" onPointerUp={handlePointerUp}>
      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row justify-between items-center mb-4 px-2 gap-4">
        <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 whitespace-nowrap">{t('editor.adjust_cuts')}</h2>
            <div className="flex items-center bg-gray-100 dark:bg-slate-800 rounded-lg p-1 border border-gray-200 dark:border-slate-700">
               <button 
                 onClick={() => setMode('select')}
                 disabled={!!refiningId}
                 className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'select' ? 'bg-white dark:bg-slate-600 text-indigo-600 dark:text-indigo-300 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
               >
                 <MousePointer2 className="w-4 h-4" /> {t('editor.select')}
               </button>
               <button 
                 onClick={() => {
                   setMode('draw');
                   setSelectedId(null);
                 }}
                 disabled={!!refiningId}
                 className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'draw' ? 'bg-white dark:bg-slate-600 text-indigo-600 dark:text-indigo-300 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
               >
                 <Plus className="w-4 h-4" /> {t('editor.add_box')}
               </button>
            </div>
            <span className="text-gray-400 dark:text-gray-500 text-sm hidden sm:inline whitespace-nowrap">
              | {t('editor.count', {count: boxes.length})}
            </span>
        </div>
        
        <div className="flex flex-wrap sm:flex-nowrap gap-2 w-full xl:w-auto items-center justify-end">
           <button 
             onClick={onRetake}
             disabled={!!refiningId}
             className="flex-none flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
           >
             <RotateCcw className="w-4 h-4" /> {t('editor.reset')}
           </button>

           <div className="h-8 w-px bg-gray-300 dark:bg-gray-600 mx-1 hidden sm:block"></div>

           {/* Export Quality Selector */}
           <div className="relative group flex-none">
                <select
                    value={exportFormat}
                    onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
                    className="appearance-none bg-white dark:bg-slate-800 pl-4 pr-10 py-2 rounded-lg border border-gray-200 dark:border-slate-700 text-sm font-bold text-gray-700 dark:text-gray-200 hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-sm"
                >
                    <option value="WECHAT">{t('editor.quality_wechat')}</option>
                    <option value="HD">{t('editor.quality_hd')}</option>
                    <option value="ULTRA">{t('editor.quality_ultra')}</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
           </div>

           <button 
             onClick={() => onConfirm(boxes, exportFormat)}
             disabled={!!refiningId}
             className="flex-none flex items-center justify-center gap-2 px-6 py-2 text-sm font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-md hover:shadow-lg transition-all disabled:bg-gray-400 whitespace-nowrap"
           >
             <Sparkles className="w-4 h-4" /> {t('editor.done')}
           </button>
        </div>
      </div>

      {/* Editor Canvas */}
      <div className="flex-1 bg-gray-100 dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 overflow-hidden flex items-center justify-center relative touch-none">
        
        <div 
            ref={containerRef}
            className={`relative shadow-2xl rounded-sm inline-block max-h-[60vh] overflow-hidden ${mode === 'draw' ? 'cursor-crosshair' : 'cursor-default'}`}
            onPointerDown={(e) => handlePointerDown(e)}
            onPointerMove={handlePointerMove}
        >
          <img 
            src={imageUrl} 
            alt="Source" 
            className="max-h-[60vh] w-auto object-contain pointer-events-none block"
            draggable={false}
          />
          
          {/* Overlay Boxes */}
          {boxes.map((box) => {
            const isSelected = selectedId === box.id;
            const isRefiningThis = refiningId === box.id;
            
            return (
                <div
                key={box.id}
                className="absolute"
                style={{
                    top: `${box.ymin * 100}%`,
                    left: `${box.xmin * 100}%`,
                    height: `${(box.ymax - box.ymin) * 100}%`,
                    width: `${(box.xmax - box.xmin) * 100}%`,
                    pointerEvents: mode === 'draw' ? 'none' : 'auto' 
                }}
                >
                    {/* The Box Itself */}
                    <div 
                        className={`w-full h-full border-2 transition-colors duration-75 group
                            ${isSelected ? 'border-indigo-500 bg-indigo-500/10 z-20' : 'border-green-400/80 hover:border-green-500 hover:bg-green-500/5 z-10'}
                            ${isRefiningThis ? 'animate-pulse border-amber-400 bg-amber-400/20' : ''}
                        `}
                        onPointerDown={(e) => handlePointerDown(e, box, 'move')}
                    >
                        {isRefiningThis ? (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
                          </div>
                        ) : !dragType && (
                           <div className="absolute top-0 left-0 bg-black/50 text-white text-[9px] px-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                              {t('editor.move')}
                           </div>
                        )}
                    </div>

                    {/* Controls */}
                    {isSelected && !refiningId && (
                        <>
                            <div className="absolute -top-9 right-0 flex items-center gap-1 z-40 bg-white dark:bg-slate-800 shadow-lg rounded-lg p-1 border border-gray-100 dark:border-slate-700">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRefine(box.id);
                                  }}
                                  onPointerDown={(e) => e.stopPropagation()}
                                  className="text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-700 p-1.5 rounded-md transition-colors group relative"
                                  title={t('editor.ai_refine')}
                                >
                                  <Wand2 className="w-4 h-4" />
                                  <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none transition-opacity">
                                    {t('editor.ai_refine')}
                                  </span>
                                </button>
                                
                                <div className="w-px h-4 bg-gray-200 dark:bg-slate-700"></div>

                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(box.id);
                                    }}
                                    onPointerDown={(e) => e.stopPropagation()} 
                                    className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 p-1.5 rounded-md transition-colors"
                                    title="Delete"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>

                            <div 
                                className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-indigo-600 z-30 cursor-nw-resize rounded-sm shadow-sm"
                                onPointerDown={(e) => handlePointerDown(e, box, 'resize-nw')}
                            />
                            <div 
                                className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-indigo-600 z-30 cursor-ne-resize rounded-sm shadow-sm"
                                onPointerDown={(e) => handlePointerDown(e, box, 'resize-ne')}
                            />
                            <div 
                                className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-indigo-600 z-30 cursor-sw-resize rounded-sm shadow-sm"
                                onPointerDown={(e) => handlePointerDown(e, box, 'resize-sw')}
                            />
                            <div 
                                className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-indigo-600 z-30 cursor-se-resize rounded-sm shadow-sm"
                                onPointerDown={(e) => handlePointerDown(e, box, 'resize-se')}
                            />
                        </>
                    )}
                </div>
            );
          })}
        </div>
      </div>
      
      <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-3 px-2">
         <div className="flex gap-4">
            <span className="flex items-center gap-1"><MousePointer2 className="w-3 h-3"/> {t('editor.instruction').split('|')[0]}</span>
            <span className="flex items-center gap-1"><Wand2 className="w-3 h-3 text-indigo-500 dark:text-indigo-400"/> {t('editor.instruction').split('|')[1]}</span>
            <span className="flex items-center gap-1"><Grip className="w-3 h-3"/> {t('editor.instruction').split('|')[2]}</span>
         </div>
         <span className="hidden sm:inline">{t('editor.delete_hint')}</span>
      </div>
    </div>
  );
};
