import React, { useEffect, useState } from 'react';
import { VideoJob } from '../types';
import { CheckCircle, Clock, Edit3, Trash2, ArrowRight, Video, PlayCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface VideoQueueProps {
  jobs: VideoJob[];
  onEdit: (jobId: string) => void;
  onDelete: (jobId: string) => void;
  onProceed: () => void;
}

export const VideoQueue: React.FC<VideoQueueProps> = ({ jobs, onEdit, onDelete, onProceed }) => {
  const { t } = useTranslation();
  const readyCount = jobs.filter(j => j.status === 'done').length;
  const isAllReady = readyCount === jobs.length && jobs.length > 0;
  const isSomeReady = readyCount > 0;

  return (
    <div className="flex flex-col h-full animate-fade-in-up max-w-6xl mx-auto">
      <div className="glass-panel p-8 rounded-[2rem] flex flex-col sm:flex-row justify-between items-center mb-8 shadow-xl border-white/50">
        <div>
           <h2 className="text-2xl font-bold text-gray-900">{t('queue.title')}</h2>
           <p className="text-gray-500 font-medium mt-1 text-lg">
             {t('queue.subtitle', {count: jobs.length})}
           </p>
        </div>
        
        <button 
           onClick={onProceed}
           disabled={!isSomeReady}
           className={`flex items-center gap-2 px-8 py-3.5 rounded-full font-bold text-white shadow-lg transition-all
              ${isSomeReady ? 'bg-gradient-to-r from-green-500 to-emerald-600 hover:shadow-green-500/30 hover:scale-105' : 'bg-gray-300 cursor-not-allowed'}
           `}
        >
           {t('queue.export_btn', {count: readyCount})} <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {jobs.map((job) => (
           <VideoCard key={job.id} job={job} onEdit={onEdit} onDelete={onDelete} />
        ))}
      </div>
    </div>
  );
};

const VideoCard: React.FC<{ 
    job: VideoJob; 
    onEdit: (id: string) => void; 
    onDelete: (id: string) => void; 
}> = ({ job, onEdit, onDelete }) => {
    const { t } = useTranslation();
    const [videoUrl, setVideoUrl] = useState<string>("");

    useEffect(() => {
        const url = URL.createObjectURL(job.file);
        setVideoUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [job.file]);

    return (
        <div className={`relative glass-card rounded-3xl overflow-hidden group hover:translate-y-[-6px] duration-500 transition-all
            ${job.status === 'done' ? 'border-green-200/50 shadow-xl' : 'border-white/50 shadow-lg'}
        `}>
            {/* Preview Area */}
            <div className="aspect-[4/3] bg-gray-50 relative overflow-hidden">
                {job.status === 'done' && job.result ? (
                    // Show Result GIF
                    <div className="w-full h-full flex items-center justify-center bg-[url('https://www.transparenttextures.com/patterns/subtle-grey.png')]">
                         <img src={job.result.url} alt="Result" className="h-full w-full object-contain p-4" />
                         <div className="absolute top-3 right-3 bg-green-500 text-white text-[10px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1 shadow-md">
                            <CheckCircle className="w-3 h-3" /> {t('queue.ready_badge')}
                         </div>
                    </div>
                ) : (
                    // Show Source Video Thumbnail
                    <>
                        <video 
                            src={videoUrl} 
                            className="w-full h-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
                            muted 
                            preload="metadata"
                            onLoadedData={(e) => {
                                e.currentTarget.currentTime = 0;
                            }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
                             <div className="bg-white/30 backdrop-blur-md p-4 rounded-full shadow-lg border border-white/40">
                                <Video className="w-6 h-6 text-white drop-shadow-md" />
                             </div>
                        </div>
                        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-md text-amber-600 text-[10px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1 shadow-sm">
                            <Clock className="w-3 h-3" /> {t('queue.pending')}
                        </div>
                    </>
                )}
            </div>

            {/* Actions */}
            <div className="p-6">
                <div className="flex justify-between items-start mb-6">
                    <div className="truncate pr-2 w-full">
                        <h4 className="font-bold text-gray-800 truncate text-base mb-1" title={job.file.name}>{job.file.name}</h4>
                        <div className="flex items-center gap-2">
                             <span className="text-[10px] font-bold text-gray-400 bg-gray-100/80 px-2 py-0.5 rounded-full uppercase tracking-wider">
                                {(job.file.size / 1024 / 1024).toFixed(1)} MB
                             </span>
                        </div>
                    </div>
                </div>

                <div className="flex gap-3">
                    <button 
                        onClick={() => onEdit(job.id)}
                        className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all shadow-md
                            ${job.status === 'done' 
                                ? 'bg-white border border-gray-100 text-gray-600 hover:bg-gray-50' 
                                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-500/20 hover:shadow-indigo-500/40 hover:-translate-y-0.5'}
                        `}
                    >
                        {job.status === 'done' ? (
                            <><Edit3 className="w-4 h-4" /> {t('queue.adjust')}</>
                        ) : (
                            <><PlayCircle className="w-4 h-4" /> {t('queue.edit_clip')}</>
                        )}
                    </button>
                    <button 
                        onClick={() => onDelete(job.id)}
                        className="p-3 rounded-xl text-gray-400 hover:bg-rose-50 hover:text-rose-500 border border-transparent hover:border-rose-100 transition-all"
                        title="Remove"
                    >
                        <Trash2 className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    );
}