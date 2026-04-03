import React from 'react';
import { Sparkles, X, Loader2 } from 'lucide-react';

export const InsightModal = ({ isOpen, onClose, insightText, isLoading }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-2xl animate-in zoom-in duration-200 flex flex-col max-h-[80vh]">
                <div className="flex justify-between items-center mb-4 border-b border-gray-100 pb-4">
                    <div className="flex items-center gap-2 text-purple-600">
                        <Sparkles size={24} />
                        <h2 className="text-xl font-bold">Analisis Penjualan AI</h2>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full"><X size={20} /></button>
                </div>

                <div className="flex-1 overflow-y-auto pr-2">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center h-48 gap-4 text-gray-500">
                            <Loader2 size={40} className="animate-spin text-purple-500" />
                            <p className="animate-pulse">Sedang menganalisis data penjualan...</p>
                        </div>
                    ) : (
                        <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed whitespace-pre-line">
                            {insightText}
                        </div>
                    )}
                </div>

                <div className="mt-6 pt-4 border-t border-gray-100 text-center text-xs text-gray-400">
                    Analisis didukung oleh Gemini AI
                </div>
            </div>
        </div>
    );
};
