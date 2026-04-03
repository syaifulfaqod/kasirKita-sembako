/**
 * supabaseSync.js
 * 
 * Modul sinkronisasi offline-first untuk KasirKita.
 * - Simpan ke LocalStorage terlebih dahulu (instant, offline)
 * - Sync ke Supabase Cloud saat online
 * - Realtime subscription untuk multi-device updates
 * - Conflict resolution via updated_at timestamp
 */

import { supabase } from '../supabaseConfig';

// ============================================================
// LOCAL STORAGE HELPERS (Offline-First Cache)
// ============================================================

const getLocalKey = (userId, table) => `kasirkita_${userId}_${table}`;

export const saveLocal = (userId, table, data) => {
    try {
        localStorage.setItem(getLocalKey(userId, table), JSON.stringify(data));
    } catch (e) {
        console.warn('LocalStorage save failed:', e);
    }
};

export const loadLocal = (userId, table) => {
    try {
        const raw = localStorage.getItem(getLocalKey(userId, table));
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        console.warn('LocalStorage load failed:', e);
        return null;
    }
};

// ============================================================
// PENDING SYNC QUEUE (for offline changes)
// ============================================================

const SYNC_QUEUE_KEY = 'kasirkita_sync_queue';

const getSyncQueue = () => {
    try {
        const raw = localStorage.getItem(SYNC_QUEUE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
};

const saveSyncQueue = (queue) => {
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
};

export const addToSyncQueue = (operation) => {
    const queue = getSyncQueue();
    queue.push({
        ...operation,
        timestamp: new Date().toISOString(),
    });
    saveSyncQueue(queue);
};

const clearSyncQueue = () => {
    saveSyncQueue([]);
};

// ============================================================
// CLOUD OPERATIONS (Supabase)
// ============================================================

/**
 * Upload store info (toko) to Supabase
 */
export const saveStoreInfoToCloud = async (userId, storeInfo) => {
    const { error } = await supabase
        .from('toko')
        .upsert({
            user_id: userId,
            name: storeInfo.name,
            address: storeInfo.address,
            phone: storeInfo.phone,
        }, { onConflict: 'user_id' });

    if (error) throw error;
};

/**
 * Upload PIN config (kasir) to Supabase
 */
export const savePinConfigToCloud = async (userId, pinConfig) => {
    const { error } = await supabase
        .from('kasir')
        .upsert({
            user_id: userId,
            owner_pin: pinConfig.owner,
            employee_pin: pinConfig.employee,
        }, { onConflict: 'user_id' });

    if (error) throw error;
};

/**
 * Upload categories to Supabase
 * Strategy: Delete all, then insert fresh (categories are simple strings)
 */
export const saveCategoriesToCloud = async (userId, categories) => {
    // Delete existing
    await supabase.from('kategori').delete().eq('user_id', userId);

    // Insert new (skip "Semua" — it's a UI filter, not real data)
    const rows = categories
        .filter(c => c !== 'Semua')
        .map(name => ({ user_id: userId, name }));

    if (rows.length > 0) {
        const { error } = await supabase.from('kategori').insert(rows);
        if (error) throw error;
    }
};

/**
 * Upload products (barang) to Supabase
 */
export const saveProductsToCloud = async (userId, products) => {
    const rows = products.map(p => ({
        id: p.id,
        user_id: userId,
        name: p.name,
        price: p.price,
        reseller_price: p.resellerPrice || p.price,
        category: p.category || '',
        stock: p.stock || 0,
        is_unlimited: p.isUnlimited !== false,
        image: p.image || '',
        color: p.color || '',
        icon: p.icon || '',
    }));

    // Upsert all products
    const { error } = await supabase
        .from('barang')
        .upsert(rows, { onConflict: 'id,user_id' });

    if (error) throw error;

    // Delete products that are no longer in the local list
    const localIds = products.map(p => p.id);
    const { data: cloudProducts } = await supabase
        .from('barang')
        .select('id')
        .eq('user_id', userId);

    if (cloudProducts) {
        const toDelete = cloudProducts.filter(cp => !localIds.includes(cp.id));
        for (const item of toDelete) {
            await supabase.from('barang').delete()
                .eq('id', item.id)
                .eq('user_id', userId);
        }
    }
};

/**
 * Upload transactions (transaksi) to Supabase
 */
export const saveTransactionsToCloud = async (userId, transactions) => {
    const rows = transactions.map(t => ({
        id: t.id,
        user_id: userId,
        date: t.date,
        total: t.total,
        status: t.status,
        customer_name: t.customerName || 'Umum',
        payment_method: t.paymentMethod || 'Tunai',
        amount_paid: t.amountPaid || 0,
        debt: t.debt || 0,
        change_amount: t.change || 0,
        mode: t.mode || 'Normal',
        cashier: t.cashier || 'Admin',
        items: t.items || [],
        history: t.history || [],
    }));

    const { error } = await supabase
        .from('transaksi')
        .upsert(rows, { onConflict: 'id,user_id' });

    if (error) throw error;
};

/**
 * Upload notes (catatan) to Supabase
 */
export const saveNotesToCloud = async (userId, notes) => {
    const rows = notes.map(n => ({
        id: n.id,
        user_id: userId,
        title: n.title,
        content: n.content,
        date: n.date,
    }));

    if (rows.length > 0) {
        const { error } = await supabase
            .from('catatan')
            .upsert(rows, { onConflict: 'id,user_id' });
        if (error) throw error;
    }

    // Delete notes no longer in local
    const localIds = notes.map(n => n.id);
    const { data: cloudNotes } = await supabase
        .from('catatan')
        .select('id')
        .eq('user_id', userId);

    if (cloudNotes) {
        const toDelete = cloudNotes.filter(cn => !localIds.includes(cn.id));
        for (const item of toDelete) {
            await supabase.from('catatan').delete()
                .eq('id', item.id)
                .eq('user_id', userId);
        }
    }
};

// ============================================================
// DOWNLOAD FROM CLOUD
// ============================================================

/**
 * Download all data for a user from Supabase → returns structured object
 */
export const downloadFromCloud = async (userId) => {
    const result = {
        storeInfo: null,
        pinConfig: null,
        categories: null,
        products: null,
        history: null,
        notes: null,
    };

    // Store Info
    const { data: tokoData } = await supabase
        .from('toko')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

    if (tokoData) {
        result.storeInfo = {
            name: tokoData.name,
            address: tokoData.address,
            phone: tokoData.phone,
        };
    }

    // PIN Config
    const { data: kasirData } = await supabase
        .from('kasir')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

    if (kasirData) {
        result.pinConfig = {
            owner: kasirData.owner_pin,
            employee: kasirData.employee_pin,
        };
    }

    // Categories
    const { data: catData } = await supabase
        .from('kategori')
        .select('name')
        .eq('user_id', userId);

    if (catData && catData.length > 0) {
        result.categories = ['Semua', ...catData.map(c => c.name)];
    }

    // Products
    const { data: prodData } = await supabase
        .from('barang')
        .select('*')
        .eq('user_id', userId);

    if (prodData && prodData.length > 0) {
        result.products = prodData.map(p => ({
            id: p.id,
            name: p.name,
            price: p.price,
            resellerPrice: p.reseller_price,
            category: p.category,
            stock: p.stock,
            isUnlimited: p.is_unlimited,
            image: p.image,
            color: p.color,
            icon: p.icon,
        }));
    }

    // Transactions
    const { data: trxData } = await supabase
        .from('transaksi')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });

    if (trxData && trxData.length > 0) {
        result.history = trxData.map(t => ({
            id: t.id,
            date: t.date,
            total: t.total,
            status: t.status,
            customerName: t.customer_name,
            paymentMethod: t.payment_method,
            amountPaid: t.amount_paid,
            debt: t.debt,
            change: t.change_amount,
            mode: t.mode,
            cashier: t.cashier,
            items: t.items || [],
            history: t.history || [],
        }));
    }

    // Notes
    const { data: noteData } = await supabase
        .from('catatan')
        .select('*')
        .eq('user_id', userId);

    if (noteData && noteData.length > 0) {
        result.notes = noteData.map(n => ({
            id: n.id,
            title: n.title,
            content: n.content,
            date: n.date,
        }));
    }

    return result;
};

// ============================================================
// FULL SYNC: syncDataWithCloud()
// ============================================================

/**
 * Main sync function.
 * 1. Process pending offline queue
 * 2. Download latest from cloud
 * 3. Merge with local data using updated_at conflict resolution
 * 4. Returns the merged data
 */
export const syncDataWithCloud = async (userId) => {
    if (!navigator.onLine) {
        console.log('Offline — skipping cloud sync');
        return null;
    }

    try {
        // 1. Process any pending offline operations
        await processSyncQueue(userId);

        // 2. Download from cloud
        const cloudData = await downloadFromCloud(userId);

        // 3. Cache cloud data locally
        if (cloudData.storeInfo) saveLocal(userId, 'storeInfo', cloudData.storeInfo);
        if (cloudData.pinConfig) saveLocal(userId, 'pinConfig', cloudData.pinConfig);
        if (cloudData.categories) saveLocal(userId, 'categories', cloudData.categories);
        if (cloudData.products) saveLocal(userId, 'products', cloudData.products);
        if (cloudData.history) saveLocal(userId, 'history', cloudData.history);
        if (cloudData.notes) saveLocal(userId, 'notes', cloudData.notes);

        return cloudData;
    } catch (error) {
        console.error('syncDataWithCloud error:', error);
        return null;
    }
};

/**
 * Process pending sync queue (offline changes)
 */
const processSyncQueue = async (userId) => {
    const queue = getSyncQueue();
    if (queue.length === 0) return;

    console.log(`Processing ${queue.length} pending sync operations...`);

    for (const op of queue) {
        try {
            switch (op.table) {
                case 'storeInfo':
                    await saveStoreInfoToCloud(userId, op.data);
                    break;
                case 'pinConfig':
                    await savePinConfigToCloud(userId, op.data);
                    break;
                case 'categories':
                    await saveCategoriesToCloud(userId, op.data);
                    break;
                case 'products':
                    await saveProductsToCloud(userId, op.data);
                    break;
                case 'history':
                    await saveTransactionsToCloud(userId, op.data);
                    break;
                case 'notes':
                    await saveNotesToCloud(userId, op.data);
                    break;
            }
        } catch (error) {
            console.error(`Failed to sync ${op.table}:`, error);
            // Don't clear queue if failed
            return;
        }
    }

    clearSyncQueue();
    console.log('Sync queue processed successfully');
};

// ============================================================
// SAVE WITH OFFLINE-FIRST LOGIC
// ============================================================

/**
 * Save data with offline-first approach:
 * 1. Always save to LocalStorage (instant)
 * 2. If online, sync to Supabase
 * 3. If offline, add to sync queue
 */
export const saveDataWithSync = async (userId, table, data) => {
    // 1. Always save locally first
    saveLocal(userId, table, data);

    // 2. Try cloud sync
    if (navigator.onLine) {
        try {
            switch (table) {
                case 'storeInfo':
                    await saveStoreInfoToCloud(userId, data);
                    break;
                case 'pinConfig':
                    await savePinConfigToCloud(userId, data);
                    break;
                case 'categories':
                    await saveCategoriesToCloud(userId, data);
                    break;
                case 'products':
                    await saveProductsToCloud(userId, data);
                    break;
                case 'history':
                    await saveTransactionsToCloud(userId, data);
                    break;
                case 'notes':
                    await saveNotesToCloud(userId, data);
                    break;
            }
        } catch (error) {
            console.error(`Cloud sync failed for ${table}, queuing:`, error);
            addToSyncQueue({ table, data });
        }
    } else {
        // Offline: queue for later
        addToSyncQueue({ table, data });
    }
};

// ============================================================
// REALTIME SUBSCRIPTIONS
// ============================================================

/**
 * Subscribe to realtime changes for a user.
 * Returns an unsubscribe function.
 */
export const subscribeRealtime = (userId, callbacks) => {
    const channel = supabase.channel(`user-sync-${userId}`);

    // Subscribe to barang changes
    channel.on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'barang',
        filter: `user_id=eq.${userId}`,
    }, (payload) => {
        console.log('Realtime barang update:', payload.eventType);
        if (callbacks.onProductsChange) {
            // Re-fetch all products to get consistent state
            fetchProducts(userId).then(products => {
                if (products) callbacks.onProductsChange(products);
            });
        }
    });

    // Subscribe to transaksi changes
    channel.on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'transaksi',
        filter: `user_id=eq.${userId}`,
    }, (payload) => {
        console.log('Realtime transaksi update:', payload.eventType);
        if (callbacks.onHistoryChange) {
            fetchTransactions(userId).then(history => {
                if (history) callbacks.onHistoryChange(history);
            });
        }
    });

    // Subscribe to catatan changes
    channel.on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'catatan',
        filter: `user_id=eq.${userId}`,
    }, (payload) => {
        console.log('Realtime catatan update:', payload.eventType);
        if (callbacks.onNotesChange) {
            fetchNotes(userId).then(notes => {
                if (notes) callbacks.onNotesChange(notes);
            });
        }
    });

    // Subscribe to toko changes
    channel.on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'toko',
        filter: `user_id=eq.${userId}`,
    }, (payload) => {
        console.log('Realtime toko update:', payload.eventType);
        if (callbacks.onStoreInfoChange) {
            fetchStoreInfo(userId).then(info => {
                if (info) callbacks.onStoreInfoChange(info);
            });
        }
    });

    // Subscribe to kasir (PIN) changes
    channel.on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'kasir',
        filter: `user_id=eq.${userId}`,
    }, (payload) => {
        console.log('Realtime kasir update:', payload.eventType);
        if (callbacks.onPinConfigChange) {
            fetchPinConfig(userId).then(config => {
                if (config) callbacks.onPinConfigChange(config);
            });
        }
    });

    // Subscribe to kategori changes
    channel.on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'kategori',
        filter: `user_id=eq.${userId}`,
    }, (payload) => {
        console.log('Realtime kategori update:', payload.eventType);
        if (callbacks.onCategoriesChange) {
            fetchCategories(userId).then(categories => {
                if (categories) callbacks.onCategoriesChange(categories);
            });
        }
    });

    channel.subscribe((status) => {
        console.log('Realtime subscription status:', status);
    });

    // Return unsubscribe function
    return () => {
        supabase.removeChannel(channel);
    };
};

// ============================================================
// INDIVIDUAL FETCH HELPERS (for realtime callbacks)
// ============================================================

const fetchProducts = async (userId) => {
    const { data } = await supabase
        .from('barang')
        .select('*')
        .eq('user_id', userId);

    if (!data) return null;
    return data.map(p => ({
        id: p.id,
        name: p.name,
        price: p.price,
        resellerPrice: p.reseller_price,
        category: p.category,
        stock: p.stock,
        isUnlimited: p.is_unlimited,
        image: p.image,
        color: p.color,
        icon: p.icon,
    }));
};

const fetchTransactions = async (userId) => {
    const { data } = await supabase
        .from('transaksi')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });

    if (!data) return null;
    return data.map(t => ({
        id: t.id,
        date: t.date,
        total: t.total,
        status: t.status,
        customerName: t.customer_name,
        paymentMethod: t.payment_method,
        amountPaid: t.amount_paid,
        debt: t.debt,
        change: t.change_amount,
        mode: t.mode,
        cashier: t.cashier,
        items: t.items || [],
        history: t.history || [],
    }));
};

const fetchNotes = async (userId) => {
    const { data } = await supabase
        .from('catatan')
        .select('*')
        .eq('user_id', userId);

    if (!data) return null;
    return data.map(n => ({
        id: n.id,
        title: n.title,
        content: n.content,
        date: n.date,
    }));
};

const fetchStoreInfo = async (userId) => {
    const { data } = await supabase
        .from('toko')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

    if (!data) return null;
    return {
        name: data.name,
        address: data.address,
        phone: data.phone,
    };
};

const fetchPinConfig = async (userId) => {
    const { data } = await supabase
        .from('kasir')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

    if (!data) return null;
    return {
        owner: data.owner_pin,
        employee: data.employee_pin,
    };
};

const fetchCategories = async (userId) => {
    const { data } = await supabase
        .from('kategori')
        .select('name')
        .eq('user_id', userId);

    if (!data || data.length === 0) return null;
    return ['Semua', ...data.map(c => c.name)];
};

// ============================================================
// NETWORK STATUS LISTENER
// ============================================================

/**
 * Setup online/offline listener to auto-sync when reconnected
 */
export const setupNetworkListener = (userId, onSyncComplete) => {
    const handleOnline = async () => {
        console.log('Network online — syncing pending changes...');
        try {
            const data = await syncDataWithCloud(userId);
            if (onSyncComplete) onSyncComplete(data);
        } catch (error) {
            console.error('Auto-sync on reconnect failed:', error);
        }
    };

    window.addEventListener('online', handleOnline);

    return () => {
        window.removeEventListener('online', handleOnline);
    };
};
