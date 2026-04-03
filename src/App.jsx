import { useState, useEffect, useRef } from 'react';
import { ShoppingCart, Search, History, Home, Trash2, Plus, Minus, Receipt, X, ChevronRight, CheckCircle, Printer, Share2, LogOut, User, Loader2, PackagePlus, Camera, ScanLine, Image as ImageIcon, Wallet, BookUser, Banknote, CalendarClock, Settings, Store, MapPin, Phone, Save, RotateCcw, AlertTriangle, Edit3, Tag, Layers, Zap, Lock, Shield, Users, ArrowLeft, Users2, Menu, CreditCard, Clock, AlertCircle, Sparkles, TrendingUp, StickyNote, FileText, PenLine, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { jsPDF } from "jspdf";
import { supabase } from './supabaseConfig';
import { saveDataWithSync, syncDataWithCloud, subscribeRealtime, setupNetworkListener, saveLocal, loadLocal } from './utils/supabaseSync';

import { printRawBT } from './utils/printer';
import { callGemini } from './utils/gemini';
import { INITIAL_PRODUCTS, INITIAL_CATEGORIES } from './data/initialData';
import { LoginView } from './components/LoginView';
import { SubscriptionStatusBadge, SubscriptionLockScreen, SubscriptionBanner } from './components/Subscription';
import { BarcodeScanner } from './components/BarcodeScanner';
import { InsightModal } from './components/InsightModal';
import { saveDataToFile, shareData } from './utils/fileSystem';
import { backupToSQLite, restoreFromSQLite } from './utils/sqliteBackup';

// --- Helper Functions ---
const formatRupiah = (number) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(number);
};

// --- User Data Save (Supabase + LocalStorage) ---
const saveUserData = async (uid, key, data) => {
    if (!uid) return;
    try {
        await saveDataWithSync(uid, key, data);
    } catch (error) {
        console.error('Error saving user data:', error);
    }
};

// --- Toast/SnackBar Component ---
const Toast = ({ message, type, onClose }) => {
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

// --- Custom Alert Dialog ---
const AlertDialog = ({ title, message, onConfirm, onCancel, isOpen }) => {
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


// --- Sub-Components Placeholders ---
// These will be filled in by subsequent steps
const SidebarNav = ({ activeTab, setActiveTab, user, role, handleLogout }) => (
    <div className="hidden md:flex flex-col w-20 bg-white border-r border-gray-200 h-full items-center py-6 z-20 shadow-sm">
        <div className="mb-8">
            <div className="bg-blue-600 p-2 rounded-xl text-white">
                <ShoppingCart size={24} />
            </div>
        </div>

        <div className="flex-1 flex flex-col gap-4 w-full px-2">
            <button
                onClick={() => setActiveTab('pos')}
                className={`p-3 rounded-xl flex justify-center transition-all ${activeTab === 'pos' ? 'bg-blue-50 text-blue-600 shadow-sm' : 'text-gray-400 hover:bg-gray-50'}`}
                title="Kasir"
            >
                <Home size={24} />
            </button>
            <button
                onClick={() => setActiveTab('history')}
                className={`p-3 rounded-xl flex justify-center transition-all ${activeTab === 'history' ? 'bg-blue-50 text-blue-600 shadow-sm' : 'text-gray-400 hover:bg-gray-50'}`}
                title="Riwayat"
            >
                <History size={24} />
            </button>
            <button
                onClick={() => setActiveTab('notes')}
                className={`p-3 rounded-xl flex justify-center transition-all ${activeTab === 'notes' ? 'bg-blue-50 text-blue-600 shadow-sm' : 'text-gray-400 hover:bg-gray-50'}`}
                title="Catatan"
            >
                <StickyNote size={24} />
            </button>
            {role === 'owner' && (
                <button
                    onClick={() => setActiveTab('settings')}
                    className={`p-3 rounded-xl flex justify-center transition-all ${activeTab === 'settings' ? 'bg-blue-50 text-blue-600 shadow-sm' : 'text-gray-400 hover:bg-gray-50'}`}
                    title="Pengaturan"
                >
                    <Settings size={24} />
                </button>
            )}
        </div>

        <div className="flex flex-col gap-4 items-center">
            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden border border-gray-200">
                {user.user_metadata?.avatar_url ? <img src={user.user_metadata.avatar_url} alt="User" /> : <User size={20} className="text-gray-500" />}
            </div>
            <button onClick={handleLogout} className="p-3 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition">
                <LogOut size={24} />
            </button>
        </div>
    </div>
);
const HeaderMobile = ({ role, user, handleLogout, isOnline, isSyncing, handleManualSync }) => (
    <div className="bg-blue-600 text-white p-4 shadow-md sticky top-0 z-10 md:hidden">
        <div className="flex justify-between items-center max-w-md mx-auto">
            <div>
                <h1 className="text-xl font-bold tracking-tight">Kasir Kita</h1>
                <p className="text-blue-100 text-xs flex items-center gap-1">
                    <span className={`w-2 h-2 rounded-full ${role === 'owner' ? 'bg-yellow-400' : 'bg-green-400'}`}></span>
                    Mode: {role === 'owner' ? 'Owner' : 'Karyawan'}
                </p>
            </div>

            <div className="flex items-center gap-2">
                <button
                    onClick={handleManualSync}
                    disabled={isSyncing}
                    className={`p-1.5 rounded-lg transition ${isOnline ? 'bg-green-500/30 text-green-200' : 'bg-red-500/30 text-red-200'}`}
                    title={isOnline ? 'Online - Tap to sync' : 'Offline'}
                >
                    {isSyncing ? <RefreshCw size={16} className="animate-spin" /> : isOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
                </button>
                {user.user_metadata?.avatar_url ? (
                    <img src={user.user_metadata.avatar_url} alt="User" className="w-8 h-8 rounded-full border-2 border-white/30" />
                ) : (
                    <div className="bg-blue-500 p-1.5 rounded-full"><User size={20} /></div>
                )}
                <button onClick={handleLogout} className="p-1.5 bg-blue-700 rounded-lg text-blue-200 hover:bg-blue-800 hover:text-white transition">
                    <LogOut size={18} />
                </button>
            </div>
        </div>
    </div>
);
const ProductList = ({
    products, role, isEditMode, setIsEditMode, transactionMode, handleModeChange,
    categories, selectedCategory, setSelectedCategory, searchQuery, setSearchQuery,
    setEditingProduct, setIsProductModalOpen, subStatus, handleSubscriptionPayment,
    formatRupiah, getActivePrice, handleProductClick, addToCart
}) => {
    const [isScannerOpen, setIsScannerOpen] = useState(false);

    const handleScanSuccess = (decodedText) => {
        setIsScannerOpen(false);
        const product = products.find(p => p.id === decodedText);
        if (product) {
            addToCart(product);
            // Optional: Audio feedback or toast
        } else {
            alert(`Produk dengan barcode ${decodedText} tidak ditemukan!`);
        }
    };

    const filteredProducts = products.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = selectedCategory === "Semua" || product.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    return (
        <div className="pb-24 pt-4 px-4 md:p-6 md:pb-6 h-full overflow-y-auto no-scrollbar">
            <SubscriptionBanner status={subStatus.state} daysOverdue={subStatus.daysOverdue} onPay={handleSubscriptionPayment} />

            {/* Header Desktop View inside Product List */}
            <div className="hidden md:flex justify-between items-center mb-6 mt-4">
                <div>
                    <div className="flex items-center gap-3">
                        <h1 className="text-2xl font-bold text-gray-800">Menu Kasir</h1>
                        <SubscriptionStatusBadge status={subStatus.state} daysOverdue={subStatus.daysOverdue} />
                    </div>
                    <p className="text-gray-500 text-sm">{new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="bg-white px-3 py-1.5 rounded-lg border flex items-center gap-2 shadow-sm">
                        <span className={`w-2 h-2 rounded-full ${role === 'owner' ? 'bg-yellow-400' : 'bg-green-400'}`}></span>
                        <span className="text-sm font-medium text-gray-600">{role === 'owner' ? 'Owner' : 'Karyawan'}</span>
                    </div>
                </div>
            </div>

            {/* Mobile Header with Status */}
            <div className="md:hidden flex justify-between items-center mb-4 mt-2">
                <h2 className="text-xl font-bold text-gray-800">Menu Kasir</h2>
                <SubscriptionStatusBadge status={subStatus.state} daysOverdue={subStatus.daysOverdue} />
            </div>

            <div className="flex flex-col md:flex-row gap-3 mb-6 mt-2 md:mt-0">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Cari produk / barcode..."
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <button onClick={() => setIsScannerOpen(true)} className="absolute right-2 top-2 p-1 text-gray-400 hover:text-blue-600 active:scale-95 transition" title="Scan Barcode">
                        <ScanLine size={20} />
                    </button>
                </div>

                <div className="flex gap-2">
                    {/* Transaction Mode Toggle */}
                    <div className="flex items-center gap-1 bg-white p-1 rounded-xl border shadow-sm">
                        <button onClick={() => handleModeChange('normal')} className={`px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-2 transition ${transactionMode === 'normal' ? 'bg-blue-600 text-white shadow' : 'text-gray-500 hover:bg-gray-50'}`}>
                            <User size={16} /> <span className="hidden lg:inline">Normal</span>
                        </button>
                        <button onClick={() => handleModeChange('reseller')} className={`px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-2 transition ${transactionMode === 'reseller' ? 'bg-purple-600 text-white shadow' : 'text-gray-500 hover:bg-gray-50'}`}>
                            <Users2 size={16} /> <span className="hidden lg:inline">Reseller</span>
                        </button>
                    </div>

                    {/* Owner Edit Mode Toggle */}
                    {role === 'owner' && (
                        <button
                            onClick={() => setIsEditMode(!isEditMode)}
                            className={`px-3 rounded-xl border flex items-center justify-center transition-colors shadow-sm ${isEditMode ? 'bg-orange-500 text-white border-orange-600' : 'bg-white text-gray-600 border-gray-200'}`}
                            title={isEditMode ? "Matikan Mode Edit" : "Aktifkan Mode Edit"}
                        >
                            <Edit3 size={20} />
                        </button>
                    )}
                </div>
            </div>

            {isEditMode && role === 'owner' && (
                <div className="mb-4 bg-orange-50 border border-orange-200 p-2 rounded-lg flex items-center gap-2 animate-in slide-in-from-top-2">
                    <AlertTriangle size={16} className="text-orange-600" />
                    <p className="text-xs text-orange-700 font-medium">Mode Edit Aktif. Klik produk untuk mengubah.</p>
                </div>
            )}

            <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar mb-2">
                {categories.map(cat => (
                    <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${selectedCategory === cat
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                            }`}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* Responsive Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredProducts.map(product => {
                    const displayPrice = getActivePrice(product);
                    return (
                        <div
                            key={product.id}
                            onClick={() => handleProductClick(product)}
                            className={`bg-white p-3 rounded-2xl shadow-sm border active:scale-[0.98] transition-all cursor-pointer flex flex-col h-full relative hover:shadow-md ${isEditMode && role === 'owner' ? 'border-orange-300 ring-2 ring-orange-100' : 'border-gray-100'
                                } ${(!product.isUnlimited && product.stock <= 0) ? 'opacity-60 grayscale' : ''}`}
                        >
                            <div className="absolute top-2 right-2 z-10">
                                {product.isUnlimited ? (
                                    <span className="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-medium shadow-sm">∞</span>
                                ) : (
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium shadow-sm ${product.stock > 0 ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>
                                        Stok: {product.stock}
                                    </span>
                                )}
                            </div>

                            <div className={`h-28 md:h-32 ${product.color || 'bg-gray-100'} rounded-xl flex items-center justify-center text-4xl mb-3 overflow-hidden`}>
                                {product.image ? (
                                    <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                                ) : (
                                    <span>{product.icon || '📦'}</span>
                                )}
                            </div>
                            <h3 className="font-semibold text-gray-800 text-sm md:text-base mb-1 leading-tight line-clamp-2">{product.name}</h3>
                            <div className="mt-auto flex justify-between items-center">
                                <div className="flex flex-col">
                                    <span className={`font-bold text-sm md:text-base ${transactionMode === 'reseller' ? 'text-purple-600' : 'text-blue-600'}`}>{formatRupiah(displayPrice)}</span>
                                    {transactionMode === 'reseller' && <span className="text-[10px] text-gray-400 line-through">{formatRupiah(product.price)}</span>}
                                </div>
                                <div className={`p-1.5 rounded-lg ${isEditMode && role === 'owner' ? 'bg-orange-100 text-orange-600' : (!product.isUnlimited && product.stock <= 0) ? 'bg-gray-200 text-gray-400' : 'bg-blue-50 text-blue-600'}`}>
                                    {isEditMode && role === 'owner' ? <Edit3 size={18} /> : <Plus size={18} />}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {filteredProducts.length === 0 && (
                <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                    <PackagePlus size={48} className="mb-2 opacity-50" />
                    <p>Produk tidak ditemukan</p>
                </div>
            )}

            {/* Floating Add Product Button (Owner Only) - Responsive Placement */}
            {role === 'owner' && (
                <div className="fixed bottom-24 right-4 md:bottom-8 md:right-8 z-20">
                    <button
                        onClick={() => {
                            setEditingProduct(null);
                            setIsProductModalOpen(true);
                        }}
                        className="bg-blue-600 text-white p-4 rounded-full shadow-lg shadow-blue-300 hover:bg-blue-700 active:scale-90 transition-transform flex items-center justify-center"
                    >
                        <PackagePlus size={24} />
                    </button>
                </div>
            )}

            {/* Real Barcode Scanner Modal */}
            {isScannerOpen && (
                <BarcodeScanner
                    onScanSuccess={handleScanSuccess}
                    onClose={() => setIsScannerOpen(false)}
                />
            )}
        </div>
    );
};
const NotesView = ({ notes, setNotes, user }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [currentNote, setCurrentNote] = useState({ id: null, title: "", content: "" });
    const [searchQuery, setSearchQuery] = useState("");

    const handleSaveNote = (e) => {
        e.preventDefault();
        if (!currentNote.title.trim() || !currentNote.content.trim()) return;

        if (currentNote.id) {
            // Edit existing
            setNotes(prev => prev.map(n => n.id === currentNote.id ? { ...currentNote, date: new Date().toLocaleString() } : n));
        } else {
            // Add new
            const newNote = {
                id: Date.now().toString(),
                title: currentNote.title,
                content: currentNote.content,
                date: new Date().toLocaleString()
            };
            setNotes([newNote, ...notes]);
        }
        setIsEditing(false);
        setCurrentNote({ id: null, title: "", content: "" });
    };

    const handleDeleteNote = (id) => {
        if (confirm("Hapus catatan ini?")) {
            setNotes(prev => prev.filter(n => n.id !== id));
        }
    };

    const filteredNotes = notes.filter(n =>
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.content.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="pb-24 pt-4 px-4 md:p-8 h-full overflow-y-auto no-scrollbar relative">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2"><StickyNote className="text-yellow-500" /> Catatan Toko</h2>
                <button
                    onClick={() => { setCurrentNote({ id: null, title: "", content: "" }); setIsEditing(true); }}
                    className="bg-blue-600 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-blue-700 transition"
                >
                    <Plus size={18} /> Buat Catatan
                </button>
            </div>

            {/* Search */}
            <div className="relative mb-6">
                <Search className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
                <input
                    type="text"
                    placeholder="Cari catatan..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            {filteredNotes.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-gray-400 text-center">
                    <FileText size={48} className="mb-2 opacity-50" />
                    <p>Belum ada catatan.</p>
                    <p className="text-xs mt-1">Simpan ide, pengingat, atau daftar belanja di sini.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredNotes.map(note => (
                        <div key={note.id} className="bg-yellow-50 p-5 rounded-2xl shadow-sm border border-yellow-200 hover:shadow-md transition group relative">
                            <h3 className="font-bold text-gray-800 mb-2 truncate pr-6">{note.title}</h3>
                            <p className="text-gray-600 text-sm whitespace-pre-wrap line-clamp-4 h-20 mb-3 leading-relaxed">{note.content}</p>
                            <div className="flex justify-between items-center text-xs text-gray-400 border-t border-yellow-200/50 pt-2">
                                <span className="flex items-center gap-1"><Clock size={12} /> {note.date}</span>
                                <div className="flex gap-2">
                                    <button onClick={() => { setCurrentNote(note); setIsEditing(true); }} className="p-1.5 bg-white rounded-lg text-blue-600 hover:bg-blue-50 border border-yellow-100"><Edit3 size={14} /></button>
                                    <button onClick={() => handleDeleteNote(note.id)} className="p-1.5 bg-white rounded-lg text-red-600 hover:bg-red-50 border border-yellow-100"><Trash2 size={14} /></button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Editor Modal */}
            {isEditing && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-2xl animate-in zoom-in-95">
                        <div className="flex justify-between items-center mb-4 border-b border-gray-100 pb-2">
                            <h3 className="font-bold text-lg text-gray-800">{currentNote.id ? "Edit Catatan" : "Catatan Baru"}</h3>
                            <button onClick={() => setIsEditing(false)} className="p-2 hover:bg-gray-100 rounded-full"><X size={20} /></button>
                        </div>
                        <form onSubmit={handleSaveNote}>
                            <input
                                type="text"
                                placeholder="Judul Catatan..."
                                className="w-full text-lg font-bold mb-4 p-2 border-b border-gray-100 focus:outline-none focus:border-blue-500 bg-transparent placeholder-gray-400"
                                value={currentNote.title}
                                onChange={(e) => setCurrentNote({ ...currentNote, title: e.target.value })}
                                autoFocus
                            />
                            <textarea
                                placeholder="Tulis isi catatan di sini..."
                                className="w-full h-48 p-3 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none text-sm leading-relaxed mb-4"
                                value={currentNote.content}
                                onChange={(e) => setCurrentNote({ ...currentNote, content: e.target.value })}
                            ></textarea>
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setIsEditing(false)} className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-xl">Batal</button>
                                <button type="submit" className="px-6 py-2 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 shadow-md">Simpan</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

const SettingsView = ({ role, storeInfo, setStoreInfo, pinConfig, setPinConfig, categories, handleAddCategory, handleDeleteCategory, setHistory, products, history, user, notes, setNotes }) => {
    // Initialize with safe defaults if storeInfo/pinConfig are missing

    const [formData, setFormData] = useState(storeInfo || { name: "", address: "", phone: "" });
    const [newCategory, setNewCategory] = useState("");
    const [tempPinConfig, setTempPinConfig] = useState(pinConfig || { owner: "1234", employee: "0000" });
    const [toast, setToast] = useState(null); // { message, type }
    const [showRestoreAlert, setShowRestoreAlert] = useState(false);
    const [pendingRestoreFile, setPendingRestoreFile] = useState(null);
    const fileInputRef = useRef(null);

    // Sync state with props if they change (important for async data loading)
    useEffect(() => {
        if (storeInfo) setFormData(storeInfo);
    }, [storeInfo]);

    useEffect(() => {
        if (pinConfig) setTempPinConfig(pinConfig);
    }, [pinConfig]);

    if (role !== 'owner') {
        return (
            <div className="h-full flex items-center justify-center bg-gray-50 px-4">
                <div className="text-center text-gray-500">
                    <Lock size={48} className="mx-auto mb-4 opacity-30" />
                    <p>Akses ditolak. Halaman ini hanya untuk Owner.</p>
                </div>
            </div>
        )
    }

    const handleSave = () => {
        setStoreInfo(formData);
        setPinConfig(tempPinConfig);
        alert("Pengaturan Berhasil Disimpan!");
    };

    const handleSQLiteBackup = async () => {
        try {
            const data = {
                products: JSON.stringify(products),
                history: JSON.stringify(history),
                categories: JSON.stringify(categories),
                storeInfo: JSON.stringify(storeInfo),
                pinConfig: JSON.stringify(pinConfig),
                notes: JSON.stringify(notes),
            };

            await backupToSQLite(data);
            setToast({ message: "Backup berhasil! File tersimpan di folder Dokumen.", type: "success" });
        } catch (error) {
            console.error(error);
            setToast({ message: "Gagal melakukan backup: " + error.message, type: "error" });
        }
    };

    const onFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Custom validation for file extension since Android picker might not filter correctly with custom ext
        if (!file.name.toLowerCase().endsWith('.ipulganteng')) {
            setToast({ message: "File tidak valid! Harap pilih file dengan ekstensi .ipulganteng", type: "error" });
            e.target.value = ''; // Reset input
            return;
        }

        setPendingRestoreFile(file);
        setShowRestoreAlert(true);
        e.target.value = '';
    };

    const confirmRestore = () => {
        setShowRestoreAlert(false);
        if (!pendingRestoreFile) return;

        // "Membuka koneksi" - Reading the file
        const reader = new FileReader();

        reader.onload = async (event) => {
            try {
                const buffer = event.target.result;

                // Process Restore
                const data = await restoreFromSQLite(buffer);

                // Update Local Storage ("Database connection")
                if (data.products) saveLocal(user.id, 'products', JSON.parse(data.products));
                if (data.history) saveLocal(user.id, 'history', JSON.parse(data.history));
                if (data.categories) saveLocal(user.id, 'categories', JSON.parse(data.categories));
                if (data.storeInfo) saveLocal(user.id, 'storeInfo', JSON.parse(data.storeInfo));
                if (data.pinConfig) saveLocal(user.id, 'pinConfig', JSON.parse(data.pinConfig));
                if (data.notes) {
                    saveLocal(user.id, 'notes', JSON.parse(data.notes));
                }

                setToast({ message: "Data berhasil dipulihkan! Aplikasi akan dimuat ulang...", type: "success" });

                // "Inisialisasi ulang koneksi" - Reload app to refresh all states
                setTimeout(() => window.location.reload(), 2000);

            } catch (err) {
                console.error("Restore Error:", err);
                let errorMessage = "Gagal memulihkan data.";

                if (err.message && err.message.includes("format")) {
                    errorMessage = "Format file rusak atau bukan database valid.";
                } else if (err.name === "DatabaseError") {
                    errorMessage = "Struktur database tidak sesuai.";
                }

                setToast({ message: errorMessage + " (Cek Log)", type: "error" });
            }
        };

        reader.onerror = () => {
            setToast({ message: "Gagal membaca file. Pastikan izin penyimpanan aktif.", type: "error" });
        };

        reader.readAsArrayBuffer(pendingRestoreFile);
    };

    // Safe access to nested properties
    const safePinConfig = tempPinConfig || { owner: '1234', employee: '0000' };

    return (
        <div className="pb-24 pt-4 px-4 md:p-8 h-full overflow-y-auto no-scrollbar relative">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            <AlertDialog
                isOpen={showRestoreAlert}
                title="Konfirmasi Restore Data"
                message="PERINGATAN: Proses ini akan menimpa seluruh data saat ini dengan data dari file backup. Data yang belum dibackup akan hilang permanen. Apakah Anda yakin?"
                onConfirm={confirmRestore}
                onCancel={() => { setShowRestoreAlert(false); setPendingRestoreFile(null); }}
            />
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Pengaturan Toko</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Store Info Form */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-600 mb-4 flex items-center gap-2">
                        <Store size={20} className="text-blue-500" /> Informasi Struk
                    </h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Nama Toko</label>
                            <input type="text" value={formData.name || ""} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Alamat Toko</label>
                            <input type="text" value={formData.address || ""} onChange={(e) => setFormData({ ...formData, address: e.target.value })} className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Nomor Telepon</label>
                            <input type="text" value={formData.phone || ""} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                        </div>
                    </div>
                </div>

                {/* PIN Management */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-600 mb-4 flex items-center gap-2">
                        <Lock size={20} className="text-green-500" /> Keamanan & Akses
                    </h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">PIN Owner (Saat ini: {safePinConfig.owner})</label>
                            <input type="text" inputMode="numeric" maxLength={4} value={safePinConfig.owner} onChange={(e) => setTempPinConfig({ ...safePinConfig, owner: e.target.value })} className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-mono tracking-widest" />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">PIN Karyawan (Saat ini: {safePinConfig.employee})</label>
                            <input type="text" inputMode="numeric" maxLength={4} value={safePinConfig.employee} onChange={(e) => setTempPinConfig({ ...safePinConfig, employee: e.target.value })} className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-mono tracking-widest" />
                        </div>

                        <div className="pt-4 mt-4 border-t border-gray-100">
                            <label className="block text-xs font-medium text-gray-500 mb-2">Cadangan Data (SQLite)</label>
                            <div className="flex gap-2">
                                <button onClick={handleSQLiteBackup} className="flex-1 bg-blue-50 text-blue-700 py-2.5 rounded-lg text-xs font-bold hover:bg-blue-100 flex items-center justify-center gap-1 border border-blue-200 transition">
                                    <Save size={14} /> Cadangkan Data
                                </button>
                                <label className="flex-1 bg-orange-50 text-orange-700 py-2.5 rounded-lg text-xs font-bold hover:bg-orange-100 flex items-center justify-center gap-1 cursor-pointer border border-orange-200 transition">
                                    <RotateCcw size={14} /> Pulihkan Data
                                    <input
                                        type="file"
                                        accept="*/*"
                                        className="hidden"
                                        onChange={onFileChange}
                                        ref={fileInputRef}
                                    />
                                </label>
                            </div>
                            <p className="text-[10px] text-gray-400 mt-2 text-center">Format: .ipulganteng | Lokasi: Dokumen</p>
                        </div>
                    </div>
                </div>

                {/* Category Management */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 md:col-span-2">
                    <h3 className="text-lg font-semibold text-gray-600 mb-4 flex items-center gap-2">
                        <Layers size={20} className="text-purple-500" /> Manajemen Kategori
                    </h3>
                    <div className="mb-4 flex gap-2">
                        <input type="text" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Kategori baru..." className="flex-1 p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm" />
                        <button onClick={() => { handleAddCategory(newCategory); setNewCategory(""); }} className="bg-purple-600 text-white px-4 rounded-lg hover:bg-purple-700"><Plus size={20} /></button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {categories.map(cat => (
                            <div key={cat} className="bg-gray-100 px-3 py-1.5 rounded-full text-sm text-gray-700 flex items-center gap-2">
                                {cat}
                                {cat !== "Semua" && <button onClick={() => handleDeleteCategory(cat)} className="text-gray-400 hover:text-red-500"><X size={14} /></button>}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="mt-8 flex flex-col md:flex-row gap-4">
                <button onClick={handleSave} className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg hover:bg-blue-700 active:scale-95 transition"><Save size={18} /> Simpan Perubahan</button>
            </div>
        </div>
    );
};
const CartComponent = ({ isMobile, isCartOpen, setIsCartOpen, cart, cartCount, cartTotal, handleCheckout, transactionMode, updateQty, removeFromCart, formatRupiah }) => {
    const [cashReceived, setCashReceived] = useState('');
    const [customerName, setCustomerName] = useState('');
    const total = cartTotal;
    const paid = parseInt(cashReceived) || 0;
    const isFullPaid = paid >= total;
    const debt = isFullPaid ? 0 : total - paid;
    const change = isFullPaid ? paid - total : 0;

    useEffect(() => {
        if (isMobile && !isCartOpen) { setCashReceived(''); setCustomerName(''); }
    }, [isCartOpen, isMobile]);

    const onCheckout = () => {
        if (!isFullPaid && !customerName.trim()) { alert("Nama pelanggan wajib diisi untuk transaksi hutang!"); return; }
        handleCheckout(paid, customerName);
        setCashReceived('');
        setCustomerName('');
    };

    if (isMobile && !isCartOpen) return null;

    // Menggunakan className langsung tanpa komponen Wrapper inline
    // untuk menghindari masalah focus loss pada input
    const wrapperClassName = isMobile
        ? "fixed inset-0 z-50 flex flex-col bg-gray-50 transition-transform duration-300"
        : "hidden md:flex w-96 flex-col bg-white border-l border-gray-200 h-full shadow-xl z-10";

    return (
        <div className={wrapperClassName}>
            <div className={`bg-white p-4 shadow-sm flex justify-between items-center border-b border-gray-100 ${!isMobile && "py-5"}`}>
                <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <ShoppingCart size={20} className="text-blue-600" />
                    Keranjang ({cartCount})
                </h2>
                {isMobile && <button onClick={() => setIsCartOpen(false)} className="p-2 bg-gray-100 rounded-full"><X size={20} /></button>}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                {cart.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400">
                        <ShoppingCart size={48} className="mb-4 opacity-20" />
                        <p>Keranjang kosong</p>
                        {isMobile && <button onClick={() => setIsCartOpen(false)} className="mt-4 text-blue-600 font-medium">Mulai Belanja</button>}
                    </div>
                ) : (
                    cart.map(item => (
                        <div key={item.id} className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
                            <div className={`w-12 h-12 ${item.color || 'bg-gray-100'} rounded-lg flex items-center justify-center text-xl overflow-hidden`}>{item.image ? <img src={item.image} className="w-full h-full object-cover" /> : item.icon}</div>
                            <div className="flex-1">
                                <h4 className="font-medium text-gray-800 text-sm line-clamp-1">{item.name}</h4>
                                <p className={`font-bold text-sm ${transactionMode === 'reseller' ? 'text-purple-600' : 'text-blue-600'}`}>{formatRupiah(item.price)}</p>
                            </div>
                            <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-1">
                                <button onClick={() => item.qty > 1 ? updateQty(item.id, -1) : removeFromCart(item.id)} className="w-6 h-6 flex items-center justify-center bg-white rounded shadow-sm text-gray-600 hover:text-red-500 active:scale-90 transition">{item.qty === 1 ? <Trash2 size={12} /> : <Minus size={12} />}</button>
                                <span className="font-semibold text-sm w-4 text-center">{item.qty}</span>
                                <button onClick={() => updateQty(item.id, 1)} className="w-6 h-6 flex items-center justify-center bg-white rounded shadow-sm text-blue-600 active:scale-90 transition"><Plus size={12} /></button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {cart.length > 0 && (
                <div className="bg-white p-4 border-t border-gray-100 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                    <div className="mb-2 flex justify-between text-xs text-gray-500">
                        <span>Mode:</span>
                        <span className={`font-bold ${transactionMode === 'reseller' ? 'text-purple-600' : 'text-blue-600'}`}>{transactionMode === 'reseller' ? 'Reseller' : 'Normal'}</span>
                    </div>

                    <div className="flex justify-between mb-4">
                        <span className="text-gray-600">Total</span>
                        <span className="font-bold text-xl text-blue-600">{formatRupiah(cartTotal)}</span>
                    </div>

                    <div className="mb-4">
                        <input
                            type="number"
                            className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:outline-none text-lg font-bold bg-gray-50"
                            placeholder="Rp 0 (Tunai)"
                            value={cashReceived}
                            onChange={(e) => setCashReceived(e.target.value)}
                        />
                        <div className="mt-2 flex justify-between text-xs font-medium">
                            {isFullPaid ? <span className="text-green-600">Kembalian: {formatRupiah(change)}</span> : <span className="text-red-600">Kurang: {formatRupiah(debt)}</span>}
                        </div>
                    </div>

                    <div className="mb-4">
                        <input
                            type="text"
                            placeholder={isFullPaid ? "Nama Pelanggan (Opsional)" : "Nama Pelanggan (Wajib)"}
                            className={`w-full p-3 rounded-xl border ${!isFullPaid && !customerName.trim() ? 'border-red-300 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'} focus:outline-none focus:ring-2 text-sm`}
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                        />
                    </div>

                    <button onClick={onCheckout} className={`w-full py-3.5 rounded-xl font-bold text-lg shadow-lg active:scale-[0.98] transition-transform flex items-center justify-center gap-2 text-white ${!isFullPaid ? 'bg-orange-500 shadow-orange-200 hover:bg-orange-600' : 'bg-blue-600 shadow-blue-200 hover:bg-blue-700'}`}>{!isFullPaid ? 'Catat Hutang / DP' : 'Bayar Sekarang'} <ChevronRight size={20} /></button>
                </div>
            )}
        </div>
    );
};
const ProductFormModal = ({ isProductModalOpen, editingProduct, setIsProductModalOpen, setEditingProduct, products, categories, handleSaveProduct, handleDeleteProduct }) => {
    // ... [No changes to component logic, keeping it same]
    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [resellerPrice, setResellerPrice] = useState("");
    const [category, setCategory] = useState("Lainnya");
    const [barcode, setBarcode] = useState("");
    const [stockType, setStockType] = useState("unlimited");
    const [stock, setStock] = useState("");
    const [imagePreview, setImagePreview] = useState(null);
    const [isScanning, setIsScanning] = useState(false);
    const fileInputRef = useRef(null);
    const cameraInputRef = useRef(null);

    // Effect to populate form when editing
    useEffect(() => {
        if (editingProduct) {
            setName(editingProduct.name);
            setPrice(editingProduct.price);
            setResellerPrice(editingProduct.resellerPrice);
            setCategory(editingProduct.category);
            setBarcode(editingProduct.id);
            setStockType(editingProduct.isUnlimited ? "unlimited" : "limited");
            setStock(editingProduct.stock);
            setImagePreview(editingProduct.image);
        } else {
            // Reset form
            setName(""); setPrice(""); setResellerPrice(""); setCategory("Lainnya"); setBarcode(""); setStockType("unlimited"); setStock(""); setImagePreview(null);
        }
    }, [editingProduct, isProductModalOpen]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!name || !price) return;
        const productData = {
            id: barcode || `PROD-${Date.now()}`,
            name, price: parseInt(price), resellerPrice: parseInt(resellerPrice) || parseInt(price),
            category, icon: "📦", image: imagePreview,
            stock: stockType === 'limited' ? parseInt(stock) : 0, isUnlimited: stockType === 'unlimited',
            color: editingProduct ? editingProduct.color : "bg-gray-100"
        };
        handleSaveProduct(productData);
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) { const reader = new FileReader(); reader.onloadend = () => setImagePreview(reader.result); reader.readAsDataURL(file); }
    };

    const [isScannerOpen, setIsScannerOpen] = useState(false);

    const handleScanSuccess = (decodedText) => {
        setBarcode(decodedText);
        setIsScannerOpen(false);
    };

    return (
        <div className={`fixed inset-0 z-50 flex flex-col bg-gray-50 transition-transform duration-300 no-print ${isProductModalOpen ? 'translate-y-0' : 'translate-y-full'} md:translate-y-0 md:bg-black/50 md:items-center md:justify-center ${!isProductModalOpen && 'md:hidden'}`}>
            <div className="bg-white w-full h-full md:h-auto md:max-w-lg md:rounded-2xl flex flex-col md:max-h-[90vh] md:overflow-hidden shadow-2xl">
                <div className="bg-white p-4 shadow-sm flex justify-between items-center border-b border-gray-100">
                    <h2 className="text-lg font-bold text-gray-800">{editingProduct ? "Edit Produk" : "Tambah Produk Baru"}</h2>
                    <button onClick={() => { setIsProductModalOpen(false); setEditingProduct(null); }} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200"><X size={20} /></button>
                </div>
                <div className="flex-1 overflow-y-auto p-6">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="flex flex-col items-center gap-3 mb-2">
                            <div className="w-32 h-32 bg-gray-100 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center overflow-hidden relative">
                                {imagePreview ? (
                                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                                ) : (
                                    <ImageIcon className="text-gray-300" size={40} />
                                )}
                                {imagePreview && (
                                    <button
                                        type="button"
                                        onClick={() => setImagePreview(null)}
                                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1"
                                    >
                                        <X size={12} />
                                    </button>
                                )}
                            </div>

                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => cameraInputRef.current?.click()}
                                    className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-100"
                                >
                                    <Camera size={16} /> Kamera
                                </button>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200"
                                >
                                    <ImageIcon size={16} /> Galeri
                                </button>
                            </div>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleImageChange}
                            />
                            <input
                                ref={cameraInputRef}
                                type="file"
                                accept="image/*"
                                capture="environment"
                                className="hidden"
                                onChange={handleImageChange}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className="block text-sm font-medium text-gray-700 mb-1">Nama</label><input type="text" required className="w-full p-3 rounded-xl border border-gray-200" value={name} onChange={(e) => setName(e.target.value)} /></div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                                <select className="w-full p-3 rounded-xl border border-gray-200 bg-white" value={category} onChange={(e) => setCategory(e.target.value)}>
                                    {categories.filter(c => c !== "Semua").map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className="block text-sm font-medium text-gray-700 mb-1">Harga Normal</label><input type="number" required className="w-full p-3 rounded-xl border border-gray-200" value={price} onChange={(e) => setPrice(e.target.value)} /></div>
                            <div><label className="block text-sm font-medium text-purple-700 mb-1">Harga Reseller</label><input type="number" className="w-full p-3 rounded-xl border border-purple-200 bg-purple-50" value={resellerPrice} onChange={(e) => setResellerPrice(e.target.value)} /></div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Kode / Barcode</label>
                            <div className="flex gap-2 relative">
                                <input type="text" className="w-full p-3 pl-10 rounded-xl border border-gray-200" value={barcode} onChange={(e) => setBarcode(e.target.value)} disabled={!!editingProduct} />
                                <ScanLine className="absolute left-3 top-3.5 text-gray-400" size={18} />
                                {!editingProduct && <button type="button" onClick={() => setIsScannerOpen(true)} className="bg-gray-800 text-white px-3 rounded-xl"><Camera size={20} /></button>}
                            </div>
                        </div>
                        {isScannerOpen && (
                            <BarcodeScanner
                                onScanSuccess={handleScanSuccess}
                                onClose={() => setIsScannerOpen(false)}
                            />
                        )}
                        <div className="bg-gray-50 p-3 rounded-xl border border-gray-200">
                            <div className="flex gap-4 mb-2">
                                <label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="stockType" value="unlimited" checked={stockType === 'unlimited'} onChange={() => setStockType('unlimited')} className="w-4 h-4 text-blue-600" /><span className="text-sm text-gray-700">Tak Terbatas</span></label>
                                <label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="stockType" value="limited" checked={stockType === 'limited'} onChange={() => setStockType('limited')} className="w-4 h-4 text-blue-600" /><span className="text-sm text-gray-700">Terbatas</span></label>
                            </div>
                            {stockType === 'limited' && <input type="number" className="w-full p-2 rounded-lg border border-gray-300" placeholder="Stok..." value={stock} onChange={(e) => setStock(e.target.value)} />}
                        </div>
                        <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold">{editingProduct ? "Simpan Perubahan" : "Simpan Produk"}</button>
                        {editingProduct && <button type="button" onClick={() => handleDeleteProduct(editingProduct.id)} className="w-full bg-red-100 text-red-600 py-3 rounded-xl font-bold mt-2">Hapus Produk</button>}
                    </form>
                </div>
            </div >
        </div >
    );
};
const HistoryView = ({ history, role, handleGenerateInsight, setCurrentTransaction, setShowReceipt, setSelectedDebtTrx, setIsDebtModalOpen, formatRupiah }) => {
    const [filter, setFilter] = useState('Semua');
    const [historySearch, setHistorySearch] = useState("");

    const filteredHistory = history.filter(trx => {
        const matchesFilter = filter === 'Semua' ? true :
            filter === 'Lunas' ? trx.status === 'Lunas' :
                trx.status === 'Belum Lunas';

        const searchLower = historySearch.toLowerCase();
        const matchesSearch = trx.id.toLowerCase().includes(searchLower) ||
            trx.customerName.toLowerCase().includes(searchLower);

        return matchesFilter && matchesSearch;
    });

    return (
        <div className="pb-24 pt-4 px-4 md:p-8 h-full overflow-y-auto no-scrollbar">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Riwayat Transaksi</h2>
                {role === 'owner' && (
                    <button
                        onClick={handleGenerateInsight}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-xl font-medium hover:bg-purple-200 transition"
                    >
                        <TrendingUp size={18} />
                        <span className="hidden md:inline">Analisis Penjualan ✨</span>
                        <span className="md:hidden">Analisis ✨</span>
                    </button>
                )}
            </div>

            {/* Search & Filter Bar */}
            <div className="flex flex-col md:flex-row gap-3 mb-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Cari No. Transaksi / Nama Pelanggan..."
                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        value={historySearch}
                        onChange={(e) => setHistorySearch(e.target.value)}
                    />
                </div>

                <div className="flex p-1 bg-white rounded-xl border border-gray-200 w-full md:w-auto md:inline-flex">
                    {['Semua', 'Lunas', 'Hutang'].map((f) => (
                        <button key={f} onClick={() => setFilter(f)} className={`flex-1 md:flex-none md:w-24 py-2 text-sm font-medium rounded-lg transition-all ${filter === f ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:text-gray-700'}`}>{f}</button>
                    ))}
                </div>
            </div>

            {filteredHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-gray-400"><History size={48} className="mb-2 opacity-50" /><p>Belum ada transaksi</p></div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {filteredHistory.map((trx) => (
                        <div key={trx.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                            <div className="flex justify-between items-start mb-3">
                                <div>
                                    <p className="text-xs text-gray-500 font-mono">{trx.id}</p>
                                    <div className="flex items-center gap-2">
                                        <p className="text-xs text-gray-400">{trx.date}</p>
                                        {trx.mode === 'Reseller' && <span className="text-[10px] bg-purple-100 text-purple-700 px-1 rounded">Reseller</span>}
                                    </div>
                                </div>
                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${trx.status === 'Lunas' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{trx.status}</span>
                            </div>

                            {/* Show Customer Name if exists (even for paid transactions) or if Debt */}
                            {(trx.status === 'Belum Lunas' || (trx.customerName && trx.customerName !== 'Umum')) && (
                                <div className={`mb-3 p-3 rounded-lg border flex justify-between items-center ${trx.status === 'Belum Lunas' ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100'}`}>
                                    <div><p className="text-xs text-gray-500">Pelanggan</p><p className="font-semibold text-gray-800 text-sm">{trx.customerName}</p></div>
                                    {trx.status === 'Belum Lunas' && <div className="text-right"><p className="text-xs text-gray-500">Sisa Hutang</p><p className="font-bold text-red-600 text-lg">{formatRupiah(trx.debt)}</p></div>}
                                </div>
                            )}

                            <div className="border-t border-dashed border-gray-200 my-3 pt-3">
                                <div className="flex justify-between items-center"><span className="text-sm text-gray-600">{trx.items.length} Menu</span><span className="font-bold text-lg text-blue-600">{formatRupiah(trx.total)}</span></div>
                                {trx.status === 'Belum Lunas' && <div className="flex justify-between items-center mt-1 text-xs text-gray-400"><span>Terbayar: {formatRupiah(trx.amountPaid)}</span></div>}
                            </div>
                            <div className="flex gap-2 mt-2">
                                <button onClick={() => { setCurrentTransaction(trx); setShowReceipt(true); }} className="flex-1 text-center text-sm text-blue-600 font-medium py-2.5 bg-blue-50 rounded-xl hover:bg-blue-100 transition">Lihat Struk</button>
                                {trx.status === 'Belum Lunas' && role === 'owner' && <button onClick={() => { setSelectedDebtTrx(trx); setIsDebtModalOpen(true); }} className="flex-1 text-center text-sm text-white font-medium py-2.5 bg-green-600 rounded-xl hover:bg-green-700 transition">Bayar Cicilan</button>}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
const DebtPaymentModal = ({ isDebtModalOpen, selectedDebtTrx, handlePayDebt, setIsDebtModalOpen, formatRupiah }) => {
    const [amount, setAmount] = useState('');
    if (!isDebtModalOpen || !selectedDebtTrx) return null;
    const handleSubmit = (e) => {
        e.preventDefault();
        const val = parseInt(amount);
        if (val > 0 && val <= selectedDebtTrx.debt) { handlePayDebt(selectedDebtTrx.id, val); setAmount(''); } else { alert("Nominal tidak valid!"); }
    };
    return (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-xs rounded-2xl p-6 shadow-xl">
                <h3 className="font-bold text-gray-800 mb-4">Bayar Cicilan</h3>
                <div className="mb-4 bg-gray-50 p-3 rounded-xl border border-gray-100"><p className="text-xs text-gray-500">Sisa Hutang Saat Ini</p><p className="text-xl font-bold text-red-600">{formatRupiah(selectedDebtTrx.debt)}</p></div>
                <form onSubmit={handleSubmit}><input type="number" className="w-full p-3 rounded-xl border mb-4" placeholder="Rp..." value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /><div className="flex gap-2"><button type="button" onClick={() => setIsDebtModalOpen(false)} className="flex-1 py-2 text-gray-600">Batal</button><button className="flex-1 bg-green-600 text-white py-2 rounded-xl">Bayar</button></div></form>
            </div>
        </div>
    );
};
const ReceiptModal = ({ showReceipt, currentTransaction, storeInfo, setShowReceipt, formatRupiah, user }) => {
    if (!showReceipt || !currentTransaction) return null;

    // --- Helper untuk memformat teks struk (Center alignment ala thermal printer) ---
    const formatReceiptText = () => {
        const line = "--------------------------------\n";
        const center = (text) => {
            const width = 32; // Lebar standar 58mm
            const padding = Math.max(0, width - text.length) / 2;
            return " ".repeat(Math.floor(padding)) + text + "\n";
        };

        let text = "";
        text += center(storeInfo.name.toUpperCase());
        text += center(storeInfo.address);
        text += center(storeInfo.phone || "");
        text += "\n";
        text += `Tgl: ${currentTransaction.date}\n`;
        text += `No:  ${currentTransaction.id}\n`;
        text += `Kasir: ${currentTransaction.cashier || 'Admin'}\n`;
        if (currentTransaction.customerName && currentTransaction.customerName !== 'Umum') {
            text += `Pelanggan: ${currentTransaction.customerName}\n`;
        }
        text += line;

        currentTransaction.items.forEach(item => {
            text += `${item.name}\n`;
            text += `${item.qty} x ${item.price} = ${item.qty * item.price}\n`;
        });

        text += line;
        text += `Total    : ${formatRupiah(currentTransaction.total)}\n`;
        text += `Tunai    : ${formatRupiah(currentTransaction.amountPaid)}\n`;
        const sisaLabel = currentTransaction.status === 'Lunas' ? 'Kembali' : 'Sisa';
        const sisaVal = currentTransaction.status === 'Lunas' ? currentTransaction.change : currentTransaction.debt;
        text += `${sisaLabel.padEnd(9)}: ${formatRupiah(sisaVal)}\n`;
        text += line;
        text += center("Terima Kasih");
        text += center("Barang yang sudah dibeli");
        text += center("tidak dapat ditukar/dikembalikan");
        text += "\n\n\n";

        return text;
    };

    const handlePrint = async () => {
        try {
            // Setup PDF 58mm
            // 58mm = approx 164pt or 2.28 inches.
            // Height is dynamic based on content, but we start with a fixed height and let viewer handle it, 
            // or we just set a long height. JS PDF A4 is default. 
            // We use custom format. width 58mm.
            const doc = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: [58, 200] // 58mm lebar, 200mm tinggi (estimasi panjang)
            });

            // Config
            const pageWidth = 58;
            const margin = 2;
            const maxLineWidth = pageWidth - (margin * 2);
            let y = 5;
            const lineHeight = 4;

            // --- Content Drawing ---
            doc.setFontSize(9);
            doc.setFont("helvetica", "bold");
            doc.text(storeInfo.name.toUpperCase(), pageWidth / 2, y, { align: 'center' });
            y += lineHeight;

            doc.setFontSize(7);
            doc.setFont("helvetica", "normal");
            doc.text(storeInfo.address, pageWidth / 2, y, { align: 'center', maxWidth: maxLineWidth });
            // Adjust y based on text wrapping if needed, but for now fixed increment
            y += lineHeight;
            doc.text(storeInfo.phone || "-", pageWidth / 2, y, { align: 'center' });
            y += lineHeight + 2;

            // Separator
            doc.setLineWidth(0.1);
            doc.line(margin, y, pageWidth - margin, y);
            y += 3;

            // Info Details
            doc.setFontSize(7);
            doc.text(`Tgl: ${currentTransaction.date}`, margin, y);
            y += lineHeight;
            doc.text(`No: ${currentTransaction.id}`, margin, y);
            y += lineHeight;

            // Add Cashier Name
            const cashierName = currentTransaction.cashier || "Admin";
            doc.text(`Kasir: ${cashierName}`, margin, y);
            y += lineHeight + 2;

            doc.line(margin, y, pageWidth - margin, y);
            y += 3;

            // Items
            currentTransaction.items.forEach(item => {
                const title = `${item.name}`;
                doc.text(title, margin, y, { maxWidth: maxLineWidth - 15 });

                // Jika nama panjang, y akan nambah otomatis? No in jspdf standard text.
                // We assume short names or single line for simplicity or basic wrapping.
                // We'll put price on same line or next.
                // Let's put Qty x Price on next line
                y += lineHeight;

                doc.text(`${item.qty} x ${formatRupiah(item.price)}`, margin, y);
                doc.text(`${formatRupiah(item.price * item.qty)}`, pageWidth - margin, y, { align: 'right' });
                y += lineHeight + 1;
            });

            y += 2;
            doc.line(margin, y, pageWidth - margin, y);
            y += 4;

            // Totals
            doc.setFont("helvetica", "bold");
            doc.text(`Total:`, margin, y);
            doc.text(formatRupiah(currentTransaction.total), pageWidth - margin, y, { align: 'right' });
            y += lineHeight;

            doc.setFont("helvetica", "normal");
            doc.text(`Bayar:`, margin, y);
            doc.text(formatRupiah(currentTransaction.amountPaid), pageWidth - margin, y, { align: 'right' });
            y += lineHeight;

            const isLunas = currentTransaction.status === 'Lunas';
            doc.text(isLunas ? 'Kembali:' : 'Sisa:', margin, y);
            doc.text(formatRupiah(isLunas ? currentTransaction.change : currentTransaction.debt), pageWidth - margin, y, { align: 'right' });
            y += lineHeight + 4;

            // Footer
            doc.setFontSize(7);
            doc.text("Terima Kasih", pageWidth / 2, y, { align: 'center' });
            y += lineHeight;
            doc.text("Barang tidak dapat ditukar", pageWidth / 2, y, { align: 'center' });

            // --- Save & Share ---
            const pdfBlob = doc.output('blob');
            const pdfFile = new File([pdfBlob], `Struk-${currentTransaction.id}.pdf`, { type: 'application/pdf' });

            // Share API
            if (navigator.share && navigator.canShare({ files: [pdfFile] })) {
                await navigator.share({
                    files: [pdfFile],
                    title: 'Cetak Struk',
                    text: 'Struk Belanja'
                });
            } else {
                // Fallback: Open Blob URL
                const blobUrl = URL.createObjectURL(pdfBlob);
                window.open(blobUrl, '_blank');
            }

        } catch (error) {
            console.error("PDF Print Error:", error);
            alert("Gagal membuat PDF. Coba lagi.");
        }
    };

    const handleWhatsApp = () => {
        const itemsList = currentTransaction.items.map(item => `${item.name} x${item.qty} = ${formatRupiah(item.price * item.qty)}`).join('\n');
        const cashierInfo = `Kasir: ${currentTransaction.cashier || 'Admin'}`;
        const customerInfo = currentTransaction.customerName && currentTransaction.customerName !== 'Umum' ? `\nPelanggan: ${currentTransaction.customerName}` : '';
        const text = `*${storeInfo.name}*\n${storeInfo.address}\n\nNo: ${currentTransaction.id}\n${cashierInfo}${customerInfo}\nStatus: ${currentTransaction.status === 'Belum Lunas' ? 'BELUM LUNAS' : 'LUNAS'}\n\n${itemsList}\n\nTotal: ${formatRupiah(currentTransaction.total)}\nTerbayar: ${formatRupiah(currentTransaction.amountPaid)}\nSisa: ${formatRupiah(currentTransaction.debt)}`;

        const isNativeApp = window.Capacitor && window.Capacitor.isNative;
        if (isNativeApp) {
            // On Android Capacitor, use intent URL to launch WhatsApp directly
            const intentUrl = `intent://send?text=${encodeURIComponent(text)}#Intent;scheme=whatsapp;package=com.whatsapp;end;`;
            window.location.href = intentUrl;
        } else {
            // Web fallback
            const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
            window.open(url, '_blank');
        }
    };



    const handleRawBTPrint = () => {
        printRawBT(currentTransaction, storeInfo);
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <style>{`@media print { body * { visibility: hidden; } #printable-receipt, #printable-receipt * { visibility: visible; } #printable-receipt { position: fixed; left: 0; top: 0; width: 100%; padding: 0; margin: 0; background: white; color: black; border: none; box-shadow: none; } .no-print-in-modal { display: none !important; } }`}</style>
            <div className="bg-white w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
                <div className="p-4 bg-gray-50 flex flex-col h-full overflow-hidden">
                    <div id="printable-receipt" className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 overflow-y-auto mb-4 font-mono text-sm leading-relaxed">
                        <div className="text-center border-b border-dashed border-gray-300 pb-4 mb-4">
                            <h3 className="font-bold text-xl uppercase tracking-wider">{storeInfo.name}</h3>
                            <p className="text-xs text-gray-500 mt-1">{storeInfo.address}</p>
                            <p className="text-xs text-gray-500">{storeInfo.phone}</p>
                            <div className="flex justify-between mt-4 text-xs text-gray-500 border-t border-dashed border-gray-200 pt-2">
                                <span>{currentTransaction.date}</span>
                                <span>#{currentTransaction.id.slice(-6)}</span>
                            </div>
                            <div className="flex justify-between mt-1 text-xs text-gray-500">
                                <span>Kasir: {currentTransaction.cashier || 'Admin'}</span>
                                {currentTransaction.customerName && currentTransaction.customerName !== 'Umum' && <span>Pel: {currentTransaction.customerName}</span>}
                            </div>
                        </div>
                        <div className="space-y-3 mb-6">
                            {currentTransaction.items.map((item, idx) => (
                                <div key={idx} className="flex flex-col border-b border-gray-50 pb-2">
                                    <span className="text-gray-800 font-medium">{item.name}</span>
                                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                                        <span>{item.qty} x {formatRupiah(item.price)}</span>
                                        <span className="font-semibold text-gray-700">{formatRupiah(item.price * item.qty)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="border-t-2 border-dashed border-gray-300 pt-4 space-y-2">
                            <div className="flex justify-between text-base font-bold">
                                <span>Total</span>
                                <span>{formatRupiah(currentTransaction.total)}</span>
                            </div>
                            <div className="flex justify-between text-sm text-gray-600">
                                <span>Tunai</span>
                                <span>{formatRupiah(currentTransaction.amountPaid)}</span>
                            </div>
                            <div className={`flex justify-between text-sm font-bold ${currentTransaction.status === 'Lunas' ? 'text-green-600' : 'text-red-600'}`}>
                                <span>{currentTransaction.status === 'Lunas' ? 'Kembali' : 'Sisa Hutang'}</span>
                                <span>{formatRupiah(currentTransaction.status === 'Lunas' ? currentTransaction.change : currentTransaction.debt)}</span>
                            </div>
                        </div>
                        <div className="mt-8 text-center text-xs text-gray-400">
                            <p>Terima Kasih</p>
                            <p>Barang yang dibeli tidak dapat ditukar</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 no-print-in-modal shrink-0">
                        <button onClick={handleRawBTPrint} className="col-span-1 flex items-center justify-center gap-2 bg-gray-900 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-gray-200 active:scale-95 transition-transform text-xs">
                            <Printer size={16} /> Print RawBT
                        </button>
                        <button onClick={handleWhatsApp} className="col-span-1 flex items-center justify-center gap-2 bg-green-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-green-200 active:scale-95 transition-transform text-xs">
                            <Share2 size={16} /> Kirim WA
                        </button>
                    </div>
                    <button onClick={() => setShowReceipt(false)} className="w-full mt-3 text-center text-gray-500 text-sm py-3 font-medium hover:bg-gray-100 rounded-xl no-print-in-modal transition-colors">
                        Tutup
                    </button>
                    <div className="text-[10px] text-center text-gray-400 mt-2 no-print-in-modal bg-yellow-50 p-2 rounded-lg border border-yellow-100">
                        <p>💡 Tips: Pilih <b>RawBT</b> atau aplikasi printer Anda saat menu muncul.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Main App Component ---

export default function App() {
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    // App Config & Role State
    console.log("App Version: Supabase-Realtime-v1");
    // Load initial role from storage if available to prevent reset on reload (e.g. after camera intent)
    const [role, setRole] = useState(() => localStorage.getItem('kasirkita_role') || null);
    const [pinConfig, setPinConfig] = useState({ owner: '1234', employee: '0000' });
    const [showRoleSelection, setShowRoleSelection] = useState(true);
    const [pinInput, setPinInput] = useState("");
    const [targetRole, setTargetRole] = useState(null);

    // Update useEffect to respect stored role
    useEffect(() => {
        if (role) {
            localStorage.setItem('kasirkita_role', role);
        } else {
            localStorage.removeItem('kasirkita_role');
        }
    }, [role]);

    // Subscription State
    const [subStatus, setSubStatus] = useState({ state: 'active', daysUsed: 0, daysOverdue: 0 });
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [simulatedDateOffset, setSimulatedDateOffset] = useState(0);

    // AI State
    const [isInsightOpen, setIsInsightOpen] = useState(false);
    const [insightLoading, setInsightLoading] = useState(false);
    const [insightText, setInsightText] = useState("");

    // Data State
    const [products, setProducts] = useState(INITIAL_PRODUCTS);
    const [categories, setCategories] = useState(INITIAL_CATEGORIES);
    const [activeTab, setActiveTab] = useState('pos');
    const [cart, setCart] = useState([]);
    const [history, setHistory] = useState([]);
    const [storeInfo, setStoreInfo] = useState({
        name: "KASIR KITA",
        address: "Jl. Teknologi No. 10, Jakarta",
        phone: "0812-3456-7890"
    });
    const [notes, setNotes] = useState([]);

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("Semua");
    const [transactionMode, setTransactionMode] = useState('normal');

    // UI State
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [isEditMode, setIsEditMode] = useState(false);

    const [showReceipt, setShowReceipt] = useState(false);
    const [currentTransaction, setCurrentTransaction] = useState(null);
    const [isDebtModalOpen, setIsDebtModalOpen] = useState(false);
    const [selectedDebtTrx, setSelectedDebtTrx] = useState(null);

    // Flag to track if data has been loaded for current user
    const [dataLoaded, setDataLoaded] = useState(false);

    // --- Supabase: Initial data download + Realtime subscription ---
    useEffect(() => {
        let unsubscribeRealtime = () => { };
        let unsubscribeNetwork = () => { };

        if (user && user.id) {
            setDataLoaded(false);

            // 1. Try to load from local cache first (instant)
            const localProducts = loadLocal(user.id, 'products');
            const localHistory = loadLocal(user.id, 'history');
            const localCategories = loadLocal(user.id, 'categories');
            const localStoreInfo = loadLocal(user.id, 'storeInfo');
            const localPinConfig = loadLocal(user.id, 'pinConfig');
            const localNotes = loadLocal(user.id, 'notes');

            if (localProducts) setProducts(localProducts);
            if (localHistory) setHistory(localHistory);
            if (localCategories) setCategories(localCategories);
            if (localStoreInfo) setStoreInfo(localStoreInfo);
            if (localPinConfig) setPinConfig(localPinConfig);
            if (localNotes) setNotes(localNotes);

            setDataLoaded(true);

            // 2. Download fresh data from cloud (async)
            syncDataWithCloud(user.id).then((cloudData) => {
                if (cloudData) {
                    console.log("Data synced from Supabase Cloud");
                    if (cloudData.products) setProducts(cloudData.products);
                    if (cloudData.history) setHistory(cloudData.history);
                    if (cloudData.categories) setCategories(cloudData.categories);
                    if (cloudData.storeInfo) setStoreInfo(cloudData.storeInfo);
                    if (cloudData.pinConfig) setPinConfig(cloudData.pinConfig);
                    if (cloudData.notes) setNotes(cloudData.notes);
                } else {
                    console.log("No cloud data or offline — using local cache.");
                }
            });

            // 3. Subscribe to realtime updates from other devices
            unsubscribeRealtime = subscribeRealtime(user.id, {
                onProductsChange: (products) => setProducts(products),
                onHistoryChange: (history) => setHistory(history),
                onCategoriesChange: (categories) => setCategories(categories),
                onStoreInfoChange: (storeInfo) => setStoreInfo(storeInfo),
                onPinConfigChange: (pinConfig) => setPinConfig(pinConfig),
                onNotesChange: (notes) => setNotes(notes),
            });

            // 4. Setup network listener for auto-sync when back online
            unsubscribeNetwork = setupNetworkListener(user.id, (syncedData) => {
                if (syncedData) {
                    if (syncedData.products) setProducts(syncedData.products);
                    if (syncedData.history) setHistory(syncedData.history);
                    if (syncedData.categories) setCategories(syncedData.categories);
                    if (syncedData.storeInfo) setStoreInfo(syncedData.storeInfo);
                    if (syncedData.pinConfig) setPinConfig(syncedData.pinConfig);
                    if (syncedData.notes) setNotes(syncedData.notes);
                }
            });
        }

        return () => {
            unsubscribeRealtime();
            unsubscribeNetwork();
        };
    }, [user]);

    // --- Online status state ---
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [isSyncing, setIsSyncing] = useState(false);

    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // --- Debounced Data Saving (consolidated) ---
    // Save all data types with debounce to avoid excessive cloud writes
    useEffect(() => {
        if (!user?.id || !dataLoaded) return;
        const timeoutId = setTimeout(() => {
            saveUserData(user.id, 'products', products);
        }, 1500);
        return () => clearTimeout(timeoutId);
    }, [products, user, dataLoaded]);

    useEffect(() => {
        if (!user?.id || !dataLoaded) return;
        const timeoutId = setTimeout(() => {
            saveUserData(user.id, 'history', history);
        }, 1500);
        return () => clearTimeout(timeoutId);
    }, [history, user, dataLoaded]);

    useEffect(() => {
        if (!user?.id || !dataLoaded) return;
        const timeoutId = setTimeout(() => {
            saveUserData(user.id, 'categories', categories);
        }, 1500);
        return () => clearTimeout(timeoutId);
    }, [categories, user, dataLoaded]);

    useEffect(() => {
        if (!user?.id || !dataLoaded) return;
        const timeoutId = setTimeout(() => {
            saveUserData(user.id, 'storeInfo', storeInfo);
        }, 1500);
        return () => clearTimeout(timeoutId);
    }, [storeInfo, user, dataLoaded]);

    useEffect(() => {
        if (!user?.id || !dataLoaded) return;
        const timeoutId = setTimeout(() => {
            saveUserData(user.id, 'pinConfig', pinConfig);
        }, 1500);
        return () => clearTimeout(timeoutId);
    }, [pinConfig, user, dataLoaded]);

    useEffect(() => {
        if (!user?.id || !dataLoaded) return;
        const timeoutId = setTimeout(() => {
            saveUserData(user.id, 'notes', notes);
        }, 1500);
        return () => clearTimeout(timeoutId);
    }, [notes, user, dataLoaded]);

    // --- Auto-Save to File (Native JSON backup) ---
    useEffect(() => {
        if (dataLoaded) {
            const currentData = {
                products,
                history,
                categories,
                storeInfo,
                pinConfig,
                notes,
                timestamp: new Date().toISOString()
            };
            const timeoutId = setTimeout(() => {
                saveDataToFile(currentData);
            }, 3000);
            return () => clearTimeout(timeoutId);
        }
    }, [products, history, categories, storeInfo, pinConfig, dataLoaded]);


    // --- Subscription Logic ---
    useEffect(() => {
        checkSubscriptionStatus();
    }, [simulatedDateOffset]);

    const checkSubscriptionStatus = () => {
        let startDate = localStorage.getItem('app_start_date');
        if (!startDate) {
            startDate = Date.now().toString();
            localStorage.setItem('app_start_date', startDate);
        }

        let validUntil = localStorage.getItem('sub_valid_until');
        if (!validUntil) {
            const trialEnd = parseInt(startDate) + (14 * 24 * 60 * 60 * 1000);
            validUntil = trialEnd.toString();
        }

        const now = Date.now() + (simulatedDateOffset * 24 * 60 * 60 * 1000);
        const validUntilDate = parseInt(validUntil);
        const diffTime = now - validUntilDate;
        const daysOverdue = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (now < validUntilDate) {
            const daysLeft = Math.ceil((validUntilDate - now) / (1000 * 60 * 60 * 24));
            if (daysLeft <= 3 && !localStorage.getItem('has_paid_once')) {
                setSubStatus({ state: 'trial_ending', daysOverdue: 0 });
            } else {
                setSubStatus({ state: 'active', daysOverdue: 0 });
            }
        } else {
            if (daysOverdue <= 7) {
                setSubStatus({ state: 'grace_period', daysOverdue: daysOverdue });
            } else {
                setSubStatus({ state: 'locked', daysOverdue: daysOverdue });
            }
        }
    };

    const handleSubscriptionPayment = () => {
        setIsPaymentModalOpen(true);
        setTimeout(() => {
            const now = Date.now() + (simulatedDateOffset * 24 * 60 * 60 * 1000);
            let currentValidUntil = parseInt(localStorage.getItem('sub_valid_until') || '0');
            let newBaseDate = Math.max(now, currentValidUntil);

            if (!currentValidUntil) {
                let startDate = parseInt(localStorage.getItem('app_start_date'));
                let trialEnd = startDate + (14 * 24 * 60 * 60 * 1000);
                newBaseDate = Math.max(now, trialEnd);
            }

            const newValidUntil = newBaseDate + (30 * 24 * 60 * 60 * 1000);

            localStorage.setItem('sub_valid_until', newValidUntil.toString());
            localStorage.setItem('has_paid_once', 'true');

            setIsPaymentModalOpen(false);
            alert("Pembayaran Berhasil! Masa aktif diperpanjang 30 hari.");
            checkSubscriptionStatus();
        }, 1500);
    };

    // --- Supabase Auth Effect ---
    useEffect(() => {
        // Check initial session
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session?.user) {
                setUser(session.user);
                const savedRole = localStorage.getItem('kasirkita_role');
                if (savedRole) {
                    setRole(savedRole);
                    setShowRoleSelection(false);
                }
            }
            setAuthLoading(false);
        });

        // Listen to auth changes (login, logout, token refresh)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (event, session) => {
                console.log('Auth event:', event);
                if (session?.user) {
                    setUser(session.user);
                    const savedRole = localStorage.getItem('kasirkita_role');
                    if (savedRole) {
                        setRole(savedRole);
                        setShowRoleSelection(false);
                    }
                } else {
                    setUser(null);
                    setRole(null);
                    setShowRoleSelection(true);
                }
                setAuthLoading(false);
            }
        );

        return () => subscription.unsubscribe();
    }, []);

    // handleLogin is not needed — LoginView handles Google OAuth directly via Supabase
    // The auth state change listener above will automatically pick up the session

    // Manual sync trigger
    const handleManualSync = async () => {
        if (!user?.id) return;
        setIsSyncing(true);
        try {
            const data = await syncDataWithCloud(user.id);
            if (data) {
                if (data.products) setProducts(data.products);
                if (data.history) setHistory(data.history);
                if (data.categories) setCategories(data.categories);
                if (data.storeInfo) setStoreInfo(data.storeInfo);
                if (data.pinConfig) setPinConfig(data.pinConfig);
                if (data.notes) setNotes(data.notes);
            }
        } catch (e) {
            console.error('Manual sync failed:', e);
        } finally {
            setIsSyncing(false);
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        setRole(null);
        setPinInput("");
        setTargetRole(null);
        setShowRoleSelection(true);

        // Hapus session key
        localStorage.removeItem('kasirkita_role');
        localStorage.removeItem('kasirkita_user_email');
        localStorage.removeItem('app_start_date');

        // Reset Data State
        setProducts(INITIAL_PRODUCTS);
        setHistory([]);
        setCart([]);
        setStoreInfo({
            name: "KASIR KITA",
            address: "Jl. Teknologi No. 10, Jakarta",
            phone: "0812-3456-7890"
        });
        setNotes([]);
        setDataLoaded(false);
    };


    // --- AI Functions ---
    const handleGenerateInsight = async () => {
        if (history.length === 0) {
            alert("Belum ada data transaksi untuk dianalisis.");
            return;
        }

        setIsInsightOpen(true);
        setInsightLoading(true);

        const historySummary = history.slice(0, 20).map(t =>
            `- ${t.date}: ${formatRupiah(t.total)} (${t.items.length} items) - Status: ${t.status}`
        ).join('\n');

        const prompt = `
      Saya pemilik toko UMKM. Tolong analisis data penjualan terakhir saya ini dan berikan insight singkat (maksimal 3 poin utama) dan 1 saran strategi penjualan yang kreatif. Gunakan Bahasa Indonesia yang ramah dan memotivasi.
      
      Data Penjualan:
      ${historySummary}
    `;

        const result = await callGemini(prompt);
        setInsightText(result);
        setInsightLoading(false);
    };

    // --- Role & PIN Logic ---

    const handleRoleSelect = (selectedRole) => {
        setTargetRole(selectedRole);
        setPinInput("");
    };

    const handlePinSubmit = (val) => {
        const newPin = pinInput + val;
        setPinInput(newPin);

        if (newPin.length === 4) {
            verifyPin(newPin);
        }
    };

    const verifyPin = (enteredPin) => {
        if (targetRole === 'owner' && enteredPin === pinConfig.owner) {
            setRole('owner');
            setShowRoleSelection(false);
        } else if (targetRole === 'employee' && enteredPin === pinConfig.employee) {
            setRole('employee');
            setShowRoleSelection(false);
        } else {
            alert("PIN Salah! Silakan coba lagi.");
            setPinInput("");
        }
    };

    const handleBackspace = () => {
        setPinInput(prev => prev.slice(0, -1));
    };

    // --- Price Mode Logic ---

    const handleModeChange = (mode) => {
        setTransactionMode(mode);
        setCart(prevCart => prevCart.map(item => {
            const product = products.find(p => p.id === item.id);
            if (product) {
                const newPrice = mode === 'reseller' ? (product.resellerPrice || product.price) : product.price;
                return { ...item, price: newPrice };
            }
            return item;
        }));
    };

    const getActivePrice = (product) => {
        return transactionMode === 'reseller' ? (product.resellerPrice || product.price) : product.price;
    };

    // --- Category Logic ---
    const handleAddCategory = (newCat) => {
        if (newCat && !categories.includes(newCat)) {
            setCategories([...categories, newCat]);
        }
    };

    const handleDeleteCategory = (catToDelete) => {
        if (catToDelete === "Semua") return;
        setCategories(categories.filter(c => c !== catToDelete));
        if (selectedCategory === catToDelete) setSelectedCategory("Semua");
    };

    // --- Product Logic ---
    const handleSaveProduct = (productData) => {
        if (editingProduct) {
            setProducts(products.map(p => p.id === productData.id ? productData : p));
        } else {
            setProducts([...products, productData]);
        }
        setIsProductModalOpen(false);
        setEditingProduct(null);
    };

    const handleDeleteProduct = (productId) => {
        if (confirm("Apakah Anda yakin ingin menghapus produk ini?")) {
            setProducts(products.filter(p => p.id !== productId));
            setCart(cart.filter(c => c.id !== productId));
            setIsProductModalOpen(false);
            setEditingProduct(null);
        }
    };

    const handleProductClick = (product) => {
        if (role === 'owner' && isEditMode) {
            setEditingProduct(product);
            setIsProductModalOpen(true);
        } else {
            addToCart(product);
        }
    };

    const addToCart = (product) => {
        setCart(prev => {
            const existing = prev.find(item => item.id === product.id);

            if (!product.isUnlimited) {
                const currentQtyInCart = existing ? existing.qty : 0;
                if (currentQtyInCart + 1 > product.stock) {
                    alert(`Stok tidak mencukupi! Sisa stok: ${product.stock}`);
                    return prev;
                }
            }

            const activePrice = getActivePrice(product);

            if (existing) {
                return prev.map(item =>
                    item.id === product.id
                        ? { ...item, qty: item.qty + 1, price: activePrice }
                        : item
                );
            }
            return [...prev, { ...product, qty: 1, price: activePrice }];
        });
    };

    const updateQty = (id, delta) => {
        setCart(prev => prev.map(item => {
            if (item.id === id) {
                if (delta > 0 && !item.isUnlimited) {
                    if (item.qty + delta > item.stock) {
                        alert(`Stok mentok! Hanya ada ${item.stock}`);
                        return item;
                    }
                }
                const newQty = item.qty + delta;
                return newQty > 0 ? { ...item, qty: newQty } : item;
            }
            return item;
        }));
    };

    const removeFromCart = (id) => {
        setCart(prev => prev.filter(item => item.id !== id));
    };

    const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

    const handleCheckout = (amountPaid, customerName) => {
        // amountPaid is passed from child
        if (cart.length === 0) return;
        const total = cartTotal;
        const paid = parseInt(amountPaid) || 0;
        const isFullPaid = paid >= total;
        const debt = isFullPaid ? 0 : total - paid;
        const change = isFullPaid ? paid - total : 0;
        const status = isFullPaid ? 'Lunas' : 'Belum Lunas';

        const updatedProducts = products.map(p => {
            const cartItem = cart.find(c => c.id === p.id);
            if (cartItem && !p.isUnlimited) {
                return { ...p, stock: p.stock - cartItem.qty };
            }
            return p;
        });
        setProducts(updatedProducts);

        const transaction = {
            id: `TRX-${Date.now().toString().slice(-6)}`,
            date: new Date().toLocaleString('id-ID'),
            items: [...cart],
            total: total,
            amountPaid: paid,
            debt: debt,
            change: change,
            customerName: customerName || 'Umum',
            status: status,
            cashier: user?.user_metadata?.full_name || user?.email || "Admin",
            mode: transactionMode === 'reseller' ? 'Reseller' : 'Normal',
            history: [{ date: new Date().toLocaleString('id-ID'), amount: paid, type: 'Pembayaran Awal' }]
        };

        setHistory([transaction, ...history]);
        setCurrentTransaction(transaction);
        setCart([]);
        setIsCartOpen(false);
        setShowReceipt(true);
    };

    const handlePayDebt = (transactionId, amount) => {
        setHistory(prev => prev.map(trx => {
            if (trx.id === transactionId) {
                const newPaid = trx.amountPaid + amount;
                const newDebt = trx.total - newPaid;
                const newStatus = newDebt <= 0 ? 'Lunas' : 'Belum Lunas';
                return {
                    ...trx,
                    amountPaid: newPaid,
                    debt: newDebt > 0 ? newDebt : 0,
                    status: newStatus,
                    history: [...trx.history, { date: new Date().toLocaleString('id-ID'), amount: amount, type: 'Cicilan' }]
                };
            }
            return trx;
        }));
        setIsDebtModalOpen(false);
    };

    // --- Views ---

    if (authLoading) {
        return <div className="min-h-screen bg-blue-600 flex items-center justify-center text-white"><Loader2 size={40} className="animate-spin" /></div>;
    }

    if (!user) {
        return <LoginView />;
    }

    // --- Subscription Locked View ---
    if (subStatus.state === 'locked' && !isPaymentModalOpen) {
        return <SubscriptionLockScreen status={subStatus} onPay={handleSubscriptionPayment} />;
    }

    // --- Payment Loading Modal ---
    if (isPaymentModalOpen) {
        return (
            <div className="fixed inset-0 z-[200] bg-black/80 flex flex-col items-center justify-center text-white">
                <Loader2 size={60} className="animate-spin mb-4 text-blue-500" />
                <h2 className="text-xl font-bold">Memproses Pembayaran...</h2>
                <p className="text-gray-400">Mohon tunggu sebentar</p>
            </div>
        );
    }

    // --- Role Selection & PIN View ---
    if (showRoleSelection) {
        return (
            <div className="min-h-screen bg-gray-50 font-sans text-gray-900 flex justify-center items-center p-4">
                <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl overflow-hidden relative">

                    <div className="bg-blue-600 p-6 text-center text-white">
                        <h2 className="text-xl font-bold">Pilih Mode Akses</h2>
                        <p className="text-blue-100 text-sm">Masuk sebagai Owner atau Karyawan</p>
                    </div>

                    <div className="p-6">
                        {!targetRole ? (
                            <div className="space-y-4">
                                <button
                                    onClick={() => handleRoleSelect('owner')}
                                    className="w-full bg-gradient-to-r from-blue-600 to-blue-500 text-white p-4 rounded-2xl shadow-lg flex items-center justify-between group active:scale-95 transition-transform"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="bg-white/20 p-2 rounded-xl"><Shield size={24} /></div>
                                        <div className="text-left">
                                            <p className="font-bold">Owner</p>
                                            <p className="text-xs text-blue-100">Akses Penuh & Pengaturan</p>
                                        </div>
                                    </div>
                                    <ChevronRight className="opacity-50 group-hover:opacity-100" />
                                </button>

                                <button
                                    onClick={() => handleRoleSelect('employee')}
                                    className="w-full bg-white border border-gray-200 text-gray-700 p-4 rounded-2xl shadow-sm flex items-center justify-between group active:scale-95 transition-transform hover:bg-gray-50"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="bg-gray-100 p-2 rounded-xl"><Users size={24} className="text-gray-600" /></div>
                                        <div className="text-left">
                                            <p className="font-bold">Karyawan</p>
                                            <p className="text-xs text-gray-400">Kasir & Riwayat Saja</p>
                                        </div>
                                    </div>
                                    <ChevronRight className="opacity-30 group-hover:opacity-100" />
                                </button>

                                <div className="mt-8 text-center">
                                    <button onClick={handleLogout} className="text-gray-400 text-sm flex items-center justify-center gap-2 hover:text-red-500">
                                        <LogOut size={16} /> Logout Akun Google
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                                <div className="flex items-center justify-between mb-6">
                                    <button onClick={() => { setTargetRole(null); setPinInput(""); }} className="text-gray-400 hover:text-gray-600"><ArrowLeft /></button>
                                    <h3 className="font-bold text-gray-800">Masukkan PIN {targetRole === 'owner' ? 'Owner' : 'Karyawan'}</h3>
                                    <div className="w-6"></div>
                                </div>

                                <div className="flex justify-center gap-3 mb-8">
                                    {[...Array(4)].map((_, i) => (
                                        <div key={i} className={`w-4 h-4 rounded-full border-2 ${i < pinInput.length ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`} />
                                    ))}
                                </div>

                                <div className="grid grid-cols-3 gap-4 mb-4">
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                                        <button
                                            key={num}
                                            onClick={() => handlePinSubmit(num.toString())}
                                            className="h-16 rounded-2xl bg-gray-50 text-2xl font-bold text-gray-700 active:bg-blue-100 active:text-blue-600 transition-colors shadow-sm border border-gray-100"
                                        >
                                            {num}
                                        </button>
                                    ))}
                                    <div />
                                    <button
                                        onClick={() => handlePinSubmit("0")}
                                        className="h-16 rounded-2xl bg-gray-50 text-2xl font-bold text-gray-700 active:bg-blue-100 active:text-blue-600 transition-colors shadow-sm border border-gray-100"
                                    >
                                        0
                                    </button>
                                    <button
                                        onClick={handleBackspace}
                                        className="h-16 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-500 active:bg-red-50 active:text-red-500 transition-colors shadow-sm border border-gray-100"
                                    >
                                        <X size={24} />
                                    </button>
                                </div>
                                <p className="text-center text-xs text-gray-400 mt-4">Default PIN: Owner (1234), Karyawan (0000)</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // --- Main Layout ---

    return (
        <div className="flex h-screen bg-gray-100 font-sans text-gray-900 overflow-hidden">

            {/* 1. Sidebar Nav (Tablet/Desktop) */}
            <SidebarNav activeTab={activeTab} setActiveTab={setActiveTab} user={user} role={role} handleLogout={handleLogout} />

            {/* 2. Main Content Area */}
            <div className="flex-1 flex flex-col h-full min-w-0 relative">
                <HeaderMobile role={role} user={user} handleLogout={handleLogout} isOnline={isOnline} isSyncing={isSyncing} handleManualSync={handleManualSync} />
                <div className="flex-1 relative overflow-hidden bg-gray-50 md:rounded-l-3xl md:my-2 md:ml-0 shadow-inner">
                    {activeTab === 'pos' ?
                        <ProductList
                            products={products} role={role} isEditMode={isEditMode} setIsEditMode={setIsEditMode}
                            transactionMode={transactionMode} handleModeChange={handleModeChange}
                            categories={categories} selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory}
                            searchQuery={searchQuery} setSearchQuery={setSearchQuery} setEditingProduct={setEditingProduct}
                            setIsProductModalOpen={setIsProductModalOpen} subStatus={subStatus} handleSubscriptionPayment={handleSubscriptionPayment}
                            formatRupiah={formatRupiah} getActivePrice={getActivePrice} handleProductClick={handleProductClick} addToCart={addToCart}
                        />
                        : activeTab === 'history' ?
                            <HistoryView
                                history={history} role={role} handleGenerateInsight={handleGenerateInsight}
                                setCurrentTransaction={setCurrentTransaction} setShowReceipt={setShowReceipt}
                                setSelectedDebtTrx={setSelectedDebtTrx} setIsDebtModalOpen={setIsDebtModalOpen} formatRupiah={formatRupiah}
                            />
                            : activeTab === 'notes' ?
                                <NotesView notes={notes} setNotes={setNotes} user={user} />
                                : <SettingsView
                                    role={role} storeInfo={storeInfo} setStoreInfo={setStoreInfo}
                                    pinConfig={pinConfig} setPinConfig={setPinConfig} categories={categories}
                                    handleAddCategory={handleAddCategory} handleDeleteCategory={handleDeleteCategory} setHistory={setHistory}
                                    products={products} history={history} user={user} notes={notes} setNotes={setNotes}
                                />
                    }
                </div>

                {/* Bottom Nav (Mobile Only) */}
                <div className="bg-white border-t border-gray-100 md:hidden sticky bottom-0 flex justify-around items-center p-2 pb-4 z-30">
                    <button onClick={() => setActiveTab('pos')} className={`flex flex-col items-center gap-1 p-2 w-16 rounded-xl transition ${activeTab === 'pos' ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}><Home size={24} /><span className="text-[10px] font-medium">Kasir</span></button>
                    <button onClick={() => setActiveTab('history')} className={`flex flex-col items-center gap-1 p-2 w-16 rounded-xl transition ${activeTab === 'history' ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}><History size={24} /><span className="text-[10px] font-medium">Riwayat</span></button>
                    <button onClick={() => setActiveTab('notes')} className={`flex flex-col items-center gap-1 p-2 w-16 rounded-xl transition ${activeTab === 'notes' ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}><StickyNote size={24} /><span className="text-[10px] font-medium">Catatan</span></button>
                    {role === 'owner' && <button onClick={() => setActiveTab('settings')} className={`flex flex-col items-center gap-1 p-2 w-16 rounded-xl transition ${activeTab === 'settings' ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}><Settings size={24} /><span className="text-[10px] font-medium">Atur</span></button>}
                </div>
            </div>

            {/* 3. Persistent Right Sidebar Cart (Tablet/Desktop) */}
            <CartComponent isMobile={false} isCartOpen={true} cart={cart} cartCount={cartCount} cartTotal={cartTotal} handleCheckout={handleCheckout} transactionMode={transactionMode} updateQty={updateQty} removeFromCart={removeFromCart} formatRupiah={formatRupiah} />

            {/* 4. Mobile Floating Cart Button & Modal */}
            {activeTab === 'pos' && cartCount > 0 && (
                <div className="md:hidden fixed bottom-20 left-1/2 -translate-x-1/2 w-full max-w-md px-4 z-20 no-print">
                    <button onClick={() => setIsCartOpen(true)} className="w-full bg-blue-600 text-white p-3 rounded-xl shadow-lg shadow-blue-200 flex justify-between items-center animate-in slide-in-from-bottom-5 duration-300">
                        <div className="flex items-center gap-3"><div className="bg-white/20 p-2 rounded-lg"><ShoppingCart size={20} /></div><div className="text-left"><p className="text-xs text-blue-100">{cartCount} Item</p><p className="font-bold text-sm">Lihat Keranjang</p></div></div><span className="font-bold">{formatRupiah(cartTotal)}</span>
                    </button>
                </div>
            )}
            <CartComponent isMobile={true} isCartOpen={isCartOpen} setIsCartOpen={setIsCartOpen} cart={cart} cartCount={cartCount} cartTotal={cartTotal} handleCheckout={handleCheckout} transactionMode={transactionMode} updateQty={updateQty} removeFromCart={removeFromCart} formatRupiah={formatRupiah} />

            <ProductFormModal
                isProductModalOpen={isProductModalOpen} editingProduct={editingProduct} setIsProductModalOpen={setIsProductModalOpen}
                setEditingProduct={setEditingProduct} products={products} categories={categories}
                handleSaveProduct={handleSaveProduct} handleDeleteProduct={handleDeleteProduct}
            />
            <DebtPaymentModal isDebtModalOpen={isDebtModalOpen} selectedDebtTrx={selectedDebtTrx} handlePayDebt={handlePayDebt} setIsDebtModalOpen={setIsDebtModalOpen} formatRupiah={formatRupiah} />
            <ReceiptModal showReceipt={showReceipt} currentTransaction={currentTransaction} storeInfo={storeInfo} setShowReceipt={setShowReceipt} formatRupiah={formatRupiah} user={user} />
            <InsightModal isOpen={isInsightOpen} onClose={() => setIsInsightOpen(false)} insightText={insightText} isLoading={insightLoading} />
        </div>
    );
}
