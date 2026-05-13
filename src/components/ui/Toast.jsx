import { useEffect } from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';

export const Toast = ({ message, type, onClose }) => {
    useEffect(() => {
        const timer = setTimeout(onClose, 3000);
        return () => clearTimeout(timer);
    }, [onClose]);

    return (
        <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl shadow-lg flex items-center justify-center gap-3 animate-in slide-in-from-bottom-5 fade-in duration-300 ${type === 'error' ? 'bg-red-600 text-white' : 'bg-gray-800 text-white'
            }`}>
            {type === 'error' ? <AlertCircle size={20} /> : <CheckCircle size={20} />}
            <span className="font-medium text-sm">{message}</span>
        </div>
    );
};
