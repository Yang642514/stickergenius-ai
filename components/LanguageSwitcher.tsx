import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

export const LanguageSwitcher: React.FC = () => {
  const { i18n } = useTranslation();

  const toggleLanguage = () => {
    const newLang = i18n.language === 'en' ? 'zh' : 'en';
    i18n.changeLanguage(newLang);
  };

  return (
    <button 
      onClick={toggleLanguage}
      className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/50 hover:bg-white/80 backdrop-blur-md border border-white/40 text-gray-700 text-xs font-bold uppercase tracking-wide transition-all shadow-sm hover:shadow-md"
      title="Switch Language / 切换语言"
    >
      <Globe className="w-4 h-4" />
      <span>{i18n.language === 'en' ? 'English' : '中文'}</span>
    </button>
  );
};