import React from 'react';

export const AlertDialog = ({ title, message, onConfirm, onCancel, isOpen }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 scale-100 animate-in zoom-in-95 duration-200">
                <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
                <p className="text-gray-600 mb-6 text-sm leading-relaxed">{message}</p>
                <div className="flex gap-3 justify-end">
                    <button onClick={onCancel} className="px-4 py-2 rounded-xl text-gray-600 font-medium hover:bg-gray-100 transition">Batal</button>
                    <button onClick={onConfirm} className="px-4 py-2 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 shadow-md transition">Ya, Lanjutkan</button>
                </div>
            </div>
        </div>
    );
};
