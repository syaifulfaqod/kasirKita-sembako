import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, Camera, RefreshCw } from 'lucide-react';

export const BarcodeScanner = ({ onScanSuccess, onScanFailure, onClose }) => {
    const [scanError, setScanError] = useState(null);
    const [isScanning, setIsScanning] = useState(true);
    const scannerRef = useRef(null);

    useEffect(() => {
        const scannerId = "reader";
        let html5Qrcode = null;

        const startScanner = async () => {
            try {
                html5Qrcode = new Html5Qrcode(scannerId);
                scannerRef.current = html5Qrcode;

                const config = {
                    fps: 10,
                    qrbox: { width: 250, height: 250 },
                    aspectRatio: 1.0
                };

                // Try to start with back camera specifically
                await html5Qrcode.start(
                    { facingMode: "environment" },
                    config,
                    (decodedText, decodedResult) => {
                        // Success
                        onScanSuccess(decodedText, decodedResult);
                    },
                    (errorMessage) => {
                        // Scan error (common when moving)
                        // Ignore for UI, maybe log if needed
                    }
                );
                setIsScanning(true);
            } catch (err) {
                console.error("Error starting scanner:", err);
                setScanError("Gagal membuka kamera. Pastikan izin diberikan.");
                if (onScanFailure) onScanFailure(err);
            }
        };

        // Add a small delay to ensure DOM is ready
        const timer = setTimeout(() => {
            startScanner();
        }, 500);

        return () => {
            clearTimeout(timer);
            if (scannerRef.current && scannerRef.current.isScanning) {
                scannerRef.current.stop().then(() => {
                    scannerRef.current.clear();
                }).catch(err => console.error("Failed to stop scanner", err));
            }
        };
    }, []);

    const handleRestart = () => {
        setScanError(null);
        // Force reload or retry logic could go here, but component remount is usually easier
    };

    return (
        <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-2xl overflow-hidden relative shadow-2xl">
                {/* Header */}
                <div className="bg-gray-900 text-white p-4 flex justify-between items-center">
                    <h3 className="font-bold flex items-center gap-2">
                        <Camera size={20} /> Scan Barcode Otomatis
                    </h3>
                    <button
                        onClick={onClose}
                        className="p-1.5 bg-gray-800 rounded-full hover:bg-gray-700 transition"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Scanner Container */}
                <div className="p-0 bg-black relative min-h-[300px] flex items-center justify-center">
                    <div id="reader" className="w-full h-full"></div>

                    {/* Overlay guide line */}
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        <div className="w-64 h-48 border-2 border-red-500 rounded-xl relative">
                            <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-red-500 -ml-1 -mt-1"></div>
                            <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-red-500 -mr-1 -mt-1"></div>
                            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-red-500 -ml-1 -mb-1"></div>
                            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-red-500 -mr-1 -mb-1"></div>
                            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-red-500/50 animate-pulse"></div>
                        </div>
                    </div>
                </div>

                {/* Footer / Instructions */}
                <div className="bg-white p-4 text-center">
                    <p className="text-sm text-gray-600 mb-2">
                        Arahkan kamera ke barcode produk.<br />
                        Scanning berjalan otomatis.
                    </p>
                    {scanError && (
                        <div className="bg-red-50 text-red-600 p-2 rounded-lg text-sm mb-2 flex flex-col items-center gap-2">
                            <p> {scanError}</p>
                            <button onClick={() => window.location.reload()} className="flex items-center gap-1 text-xs bg-red-100 px-2 py-1 rounded-md"><RefreshCw size={12} /> Refresh Halaman</button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
