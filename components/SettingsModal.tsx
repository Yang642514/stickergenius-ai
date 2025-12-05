

import React, { useState, useEffect } from 'react';
import { X, Key, ExternalLink, ShieldCheck, Check, Lock, Server, Box, RefreshCw, Loader2, Wifi } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { fetchPollinationsModels, PollinationsModel } from '../services/geminiService';
import { secureStorage } from '../utils/secureStorage';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const [apiKey, setApiKey] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [model, setModel] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  
  // Model loading state
  const [availableModels, setAvailableModels] = useState<PollinationsModel[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [useCustomModel, setUseCustomModel] = useState(false);

  // Testing state
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);

  // New V1 Endpoint
  const DEFAULT_ENDPOINT = 'https://enter.pollinations.ai/api/generate/v1/chat/completions';
  const DEFAULT_MODEL = 'openai';

  useEffect(() => {
    if (isOpen) {
      // Use Secure Storage retrieval
      const storedKey = secureStorage.getItem('pollinations_api_key') || '';
      setApiKey(storedKey);
      
      setEndpoint(localStorage.getItem('pollinations_endpoint') || DEFAULT_ENDPOINT);
      const savedModel = localStorage.getItem('pollinations_model') || DEFAULT_MODEL;
      setModel(savedModel);
      setTestResult(null);
      
      // Attempt to fetch models on open using stored key
      loadModels(savedModel, storedKey);
    }
  }, [isOpen]);

  const loadModels = async (currentModel: string, key?: string) => {
    setIsLoadingModels(true);
    // Use key passed as arg or state, because state update might be async/user typing
    const keyToUse = key !== undefined ? key : apiKey;
    
    // Pass key explicitely to service, and force refresh if user is typing
    const models = await fetchPollinationsModels(keyToUse, !!key);
    
    if (models.length > 0) {
      setAvailableModels(models);
      // Check if current model is in the list, if not, toggle custom
      const exists = models.some(m => m.name === currentModel);
      if (!exists && currentModel !== DEFAULT_MODEL) {
        setUseCustomModel(true);
      }
    } else {
        // If fetch fails, fallback to custom input
        setUseCustomModel(true);
    }
    setIsLoadingModels(false);
  };

  const handleTestConnection = async () => {
      setIsTesting(true);
      setTestResult(null);
      
      const testPayload = {
          model: model || DEFAULT_MODEL,
          messages: [{ role: 'user', content: 'Ping' }],
          max_tokens: 5
      };

      try {
          const response = await fetch(endpoint || DEFAULT_ENDPOINT, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  ...(apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {})
              },
              body: JSON.stringify(testPayload)
          });

          if (response.ok) {
              setTestResult('success');
          } else {
              setTestResult('error');
          }
      } catch (e) {
          console.error(e);
          setTestResult('error');
      } finally {
          setIsTesting(false);
      }
  };

  const handleSave = () => {
    // Safety: Trim whitespace to prevent common copy-paste errors
    // Use secureStorage for the key
    secureStorage.setItem('pollinations_api_key', apiKey.trim());
    
    localStorage.setItem('pollinations_endpoint', endpoint.trim() || DEFAULT_ENDPOINT);
    localStorage.setItem('pollinations_model', model.trim() || DEFAULT_MODEL);
    
    setIsSaved(true);
    setTimeout(() => {
        setIsSaved(false);
        onClose();
    }, 800);
  };

  const handleResetDefaults = () => {
      setEndpoint(DEFAULT_ENDPOINT);
      setModel(DEFAULT_MODEL);
      setUseCustomModel(false);
      setTestResult(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden ring-1 ring-white/20 animate-fade-in-up flex flex-col max-h-[90vh]">
        <div className="p-6 overflow-y-auto custom-scrollbar">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Key className="w-5 h-5 text-indigo-600" />
              {t('settings.title')}
            </h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors bg-gray-100 p-1 rounded-full">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-5">
             <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100">
                <p className="text-sm text-indigo-800 leading-relaxed flex items-start gap-2">
                   <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5" />
                   {t('settings.description')}
                </p>
             </div>

             {/* API Key Input */}
             <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">{t('settings.api_key_label')}</label>
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-4 w-4 text-gray-400" />
                    </div>
                    <input 
                    type="password" 
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    onBlur={() => loadModels(model, apiKey)} // Trigger load on blur
                    placeholder="sk-..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-mono text-sm bg-gray-50 focus:bg-white"
                    />
                </div>
                <div className="flex justify-between items-center mt-1.5 ml-1">
                    <p className="text-[10px] text-gray-400">
                    {t('settings.security_note')}
                    </p>
                    <a 
                    href="https://enter.pollinations.ai/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-indigo-600 hover:text-indigo-800 font-bold text-xs inline-flex items-center gap-1 hover:underline"
                    >
                    {t('settings.get_key')} <ExternalLink className="w-3 h-3" />
                    </a>
                </div>
             </div>

             <hr className="border-gray-100" />
             
             {/* Advanced Settings */}
             <div>
                 <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-bold text-gray-700">{t('settings.advanced_config')}</label>
                    <button onClick={handleResetDefaults} className="text-[10px] text-gray-400 hover:text-indigo-500 underline">
                        {t('settings.reset_defaults')}
                    </button>
                 </div>
                 
                 <div className="space-y-3">
                     {/* Model Selection */}
                     <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-semibold text-gray-500">{t('settings.model_label')}</label>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => setUseCustomModel(!useCustomModel)}
                              className="text-[10px] text-indigo-500 hover:text-indigo-700 underline"
                            >
                              {useCustomModel ? t('settings.model_select_list') : t('settings.model_select_list')}
                            </button>
                            <button 
                                onClick={() => loadModels(model)} 
                                disabled={isLoadingModels}
                                className="text-gray-400 hover:text-indigo-500"
                                title="Refresh Models"
                            >
                                <RefreshCw className={`w-3 h-3 ${isLoadingModels ? 'animate-spin' : ''}`} />
                            </button>
                          </div>
                        </div>
                        
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Box className="h-4 w-4 text-gray-400" />
                            </div>
                            
                            {useCustomModel ? (
                              <input 
                                  type="text" 
                                  value={model}
                                  onChange={(e) => setModel(e.target.value)}
                                  placeholder={DEFAULT_MODEL}
                                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono text-xs bg-gray-50 focus:bg-white text-gray-600"
                              />
                            ) : (
                              <div className="relative">
                                {isLoadingModels && availableModels.length === 0 ? (
                                    <div className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 bg-gray-50 text-gray-400 text-xs flex items-center">
                                       <Loader2 className="w-3 h-3 animate-spin mr-2"/> {t('settings.loading_models')}
                                    </div>
                                ) : (
                                  <select 
                                      value={model}
                                      onChange={(e) => setModel(e.target.value)}
                                      className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono text-xs bg-gray-50 focus:bg-white text-gray-800 appearance-none cursor-pointer"
                                  >
                                      {availableModels.map((m) => (
                                        <option key={m.name} value={m.name}>
                                          {m.name} {m.vision ? '👁️' : ''}
                                        </option>
                                      ))}
                                      {/* Fallback option if list is empty or doesn't have current model */}
                                      {!availableModels.some(m => m.name === model) && (
                                        <option value={model}>{model}</option>
                                      )}
                                  </select>
                                )}
                              </div>
                            )}
                        </div>
                        <p className="text-[10px] text-gray-400 mt-1">
                            {t('settings.model_hint')}
                        </p>
                     </div>

                     {/* Endpoint */}
                     <div>
                        <label className="text-xs font-semibold text-gray-500 mb-1 block">{t('settings.endpoint_label')}</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Server className="h-4 w-4 text-gray-400" />
                            </div>
                            <input 
                                type="text" 
                                value={endpoint}
                                onChange={(e) => setEndpoint(e.target.value)}
                                placeholder={DEFAULT_ENDPOINT}
                                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono text-xs bg-gray-50 focus:bg-white text-gray-600"
                            />
                        </div>
                     </div>
                     
                     {/* Test Connection */}
                     <div className="pt-2">
                         <button 
                            onClick={handleTestConnection}
                            disabled={isTesting}
                            className={`w-full py-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-2 transition-colors
                                ${testResult === 'success' 
                                    ? 'bg-green-50 border-green-200 text-green-700' 
                                    : testResult === 'error'
                                    ? 'bg-red-50 border-red-200 text-red-700'
                                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                }
                            `}
                         >
                             {isTesting ? <Loader2 className="w-3 h-3 animate-spin"/> : <Wifi className="w-3 h-3" />}
                             {isTesting ? t('settings.testing') : 
                              testResult === 'success' ? t('settings.test_success') : 
                              testResult === 'error' ? t('settings.test_error') :
                              t('settings.test_connection')}
                         </button>
                     </div>

                 </div>
             </div>

          </div>
        </div>

        <div className="p-6 pt-2 bg-white border-t border-gray-50">
            <button 
              onClick={handleSave}
              className={`w-full py-3 rounded-xl font-bold shadow-lg transform active:scale-95 transition-all flex items-center justify-center gap-2
                 ${isSaved ? 'bg-green-600 text-white' : 'bg-gray-900 hover:bg-black text-white'}
              `}
            >
              {isSaved ? <><Check className="w-5 h-5" /> {t('settings.saved')}</> : t('settings.save')}
            </button>
        </div>
      </div>
    </div>
  );
};
