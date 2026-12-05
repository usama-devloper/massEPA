/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sparkles, Loader2, Upload, FileText, CheckCircle2 } from 'lucide-react';
import { extractInspectionData } from '../services/geminiService';
import { InspectionData } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface AIAssistProps {
  onDataExtracted: (data: Partial<InspectionData>) => void;
}

const AIAssist: React.FC<AIAssistProps> = ({ onDataExtracted }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [inputText, setInputText] = useState('');
  const [success, setSuccess] = useState(false);

  const handleProcessText = async () => {
    if (!inputText.trim()) return;
    setIsProcessing(true);
    const result = await extractInspectionData(inputText);
    if (result) {
      onDataExtracted(result);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setIsOpen(false);
        setInputText('');
      }, 1500);
    }
    setIsProcessing(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      const data = base64.split(',')[1];
      const result = await extractInspectionData({ mimeType: file.type, data });
      if (result) {
        onDataExtracted(result);
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          setIsOpen(false);
        }, 1500);
      }
      setIsProcessing(false);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-full font-medium shadow-lg hover:shadow-xl transition-all active:scale-95"
      >
        <Sparkles size={16} />
        <span>AI Smart Populate</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="absolute top-12 right-0 w-96 bg-white border border-gray-200 rounded-xl shadow-2xl p-4 z-50 overflow-hidden"
          >
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <Sparkles size={16} className="text-purple-600" />
                AI Assistant
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600">×</button>
            </div>

            {success ? (
              <div className="py-8 flex flex-col items-center justify-center text-green-600">
                <CheckCircle2 size={48} className="mb-2 animate-bounce" />
                <span className="font-semibold">Data extracted successfully!</span>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-xs text-gray-500">
                  Paste raw notes, property descriptions, or upload a photo of the property label to auto-fill fields.
                </div>
                
                <textarea 
                  className="w-full h-32 p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all font-sans"
                  placeholder="Paste text here... (e.g. Hoofdstraat 123, Amsterdam. J. de Vries is the owner...)"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                />

                <div className="flex items-center gap-2">
                  <button 
                    disabled={isProcessing || !inputText.trim()}
                    onClick={handleProcessText}
                    className="flex-1 bg-purple-600 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-purple-700 transition-colors"
                  >
                    {isProcessing ? <Loader2 className="animate-spin" size={18} /> : <FileText size={18} />}
                    Process Text
                  </button>
                  
                  <label className="cursor-pointer bg-blue-50 text-blue-600 p-2 rounded-lg hover:bg-blue-100 transition-colors border border-blue-100">
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} disabled={isProcessing} />
                    <Upload size={20} />
                  </label>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AIAssist;
