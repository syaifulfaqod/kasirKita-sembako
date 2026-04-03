import React from 'react';
import { AlertCircle, Clock, CheckCircle, Zap, Lock, CreditCard } from 'lucide-react';

export const SubscriptionStatusBadge = ({ status, daysOverdue }) => {
    const isPaid = typeof window !== 'undefined' ? localStorage.getItem('has_paid_once') : false;

    if (status === 'grace_period') {
        return (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold border border-red-200 animate-pulse">
                <AlertCircle size={14} />
                <span>Jatuh Tempo! (Nonaktif dlm {7 - daysOverdue} hari)</span>
            </div>
        );
    }

    if (status === 'trial_ending') {
        return (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold border border-orange-200">
                <Clock size={14} />
                <span>Trial Hampir Habis</span>
            </div>
        );
    }

    if (status === 'active') {
        if (isPaid) {
            return (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold border border-green-200">
                    <CheckCircle size={14} />
                    <span>Premium Aktif</span>
                </div>
            );
        } else {
            return (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold border border-blue-200">
                    <Zap size={14} />
                    <span>Mode Trial</span>
                </div>
            );
        }
    }

    return null;
};

export const SubscriptionLockScreen = ({ status, onPay }) => (
    <div className="fixed inset-0 z-[100] bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-md rounded-3xl p-8 text-center shadow-2xl animate-in zoom-in duration-300">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Lock size={40} className="text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Akun Dinonaktifkan</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
                Maaf, masa tenggang pembayaran Anda telah berakhir (H+7).<br />
                Silakan lakukan pembayaran berlangganan untuk kembali mengakses aplikasi Kasir Kita.
            </p>

            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-6">
                <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-gray-600">Tagihan</span>
                    <span className="font-bold text-gray-800">Bulanan</span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Nominal</span>
                    <span className="font-bold text-2xl text-blue-600">Rp 30.000</span>
                </div>
            </div>

            <button
                onClick={onPay}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2"
            >
                <CreditCard size={20} />
                Bayar Sekarang
            </button>

            <p className="mt-4 text-xs text-gray-400">Pembayaran aman & terverifikasi otomatis.</p>
        </div>
    </div>
);

export const SubscriptionBanner = ({ status, daysOverdue, onPay }) => {
    if (status === 'active') return null;

    return (
        <div className={`p-3 text-sm flex justify-between items-center ${status === 'locked' ? 'bg-red-600 text-white' : 'bg-orange-500 text-white'}`}>
            <div className="flex items-center gap-2">
                <AlertCircle size={18} />
                <span className="font-medium">
                    {status === 'trial_ending' ? 'Masa percobaan akan segera berakhir.' :
                        status === 'grace_period' ? `Tagihan jatuh tempo! Akun akan dikunci dalam ${7 - daysOverdue} hari.` :
                            'Langganan Kedaluwarsa.'}
                </span>
            </div>
            <button onClick={onPay} className="bg-white/20 hover:bg-white/30 px-3 py-1 rounded-lg text-xs font-bold transition">
                Bayar
            </button>
        </div>
    );
};
