
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkles, Key, ArrowRight } from 'lucide-react';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSetup: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ isOpen, onClose, onSetup }) => {
  const { t } = useTranslation();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
        <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl overflow-hidden ring-1 ring-white/20 animate-fade-in-up">
            {/* Decorative Background */}
            <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-br from-indigo-600 to-purple-700"></div>
            <div className="absolute top-0 left-0 w-full h-32 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
            
            <div className="relative px-8 pt-12 pb-8">
                <div className="flex justify-center mb-6">
                    <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-xl border-4 border-white/20 dark:border-slate-700/50">
                        <Sparkles className="w-10 h-10 text-indigo-600 dark:text-indigo-400" />
                    </div>
                </div>

                <div className="text-center space-y-4 mb-8">
                    <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                        {t('welcome.title')}
                    </h2>
                    <p className="text-gray-500 dark:text-gray-300 font-medium leading-relaxed">
                        {t('welcome.desc')}
                    </p>
                    <div className="inline-flex items-center gap-2 bg-indigo-50 dark:bg-indigo-900/30 px-4 py-2 rounded-lg text-xs font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800">
                        <Key className="w-3 h-3" /> {t('welcome.tip')}
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                    <button 
                        onClick={onClose}
                        className="flex-1 px-6 py-3.5 rounded-xl font-bold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
                    >
                        {t('welcome.action_later')}
                    </button>
                    <button 
                        onClick={onSetup}
                        className="flex-1 px-6 py-3.5 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg hover:shadow-indigo-500/30 transition-all flex items-center justify-center gap-2 group"
                    >
                        {t('welcome.action_setup')} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                </div>
            </div>
        </div>
    </div>
  );
};
