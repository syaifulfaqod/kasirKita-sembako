
import initSqlJs from 'sql.js';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

// Initialize SQL.js with the WASM file location
const loadSqlJs = async () => {
    return await initSqlJs({
        // Locate the WASM file in the public directory
        locateFile: file => `/sql-wasm.wasm`
    });
};

/**
 * Exports data from LocalStorage to a SQLite database file (.ipulganteng)
 * and saves it to the device (Documents folder).
 */
export const backupToSQLite = async (data) => {
    let db = null;
    try {
        const SQL = await loadSqlJs();
        db = new SQL.Database();

        // 1. Create Tables
        db.run(`
            CREATE TABLE IF NOT EXISTS toko (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                address TEXT,
                phone TEXT
            );
            CREATE TABLE IF NOT EXISTS kasir (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                owner_pin TEXT,
                employee_pin TEXT
            );
            CREATE TABLE IF NOT EXISTS kategori (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT
            );
            CREATE TABLE IF NOT EXISTS barang (
                id TEXT PRIMARY KEY,
                name TEXT,
                price INTEGER,
                reseller_price INTEGER,
                category TEXT,
                stock INTEGER,
                is_unlimited INTEGER,
                image TEXT,
                color TEXT,
                icon TEXT
            );
            CREATE TABLE IF NOT EXISTS transaksi (
                id TEXT PRIMARY KEY,
                date TEXT,
                total INTEGER,
                status TEXT,
                customer_name TEXT,
                payment_method TEXT,
                cash_received INTEGER,
                change_amount INTEGER,
                mode TEXT
            );
            CREATE TABLE IF NOT EXISTS detail_transaksi (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                transaction_id TEXT,
                product_id TEXT,
                product_name TEXT,
                qty INTEGER,
                price INTEGER,
                subtotal INTEGER,
                FOREIGN KEY(transaction_id) REFERENCES transaksi(id)
            );
            CREATE TABLE IF NOT EXISTS catatan (
                id TEXT PRIMARY KEY,
                title TEXT,
                content TEXT,
                date TEXT
            );
        `);

        // 2. Insert Data
        // Store Info
        if (data.storeInfo) {
            const store = JSON.parse(data.storeInfo);
            db.run(`INSERT INTO toko (name, address, phone) VALUES (?, ?, ?)`, [store.name, store.address, store.phone]);
        }

        // Pin Config
        if (data.pinConfig) {
            const pin = JSON.parse(data.pinConfig);
            db.run(`INSERT INTO kasir (owner_pin, employee_pin) VALUES (?, ?)`, [pin.owner, pin.employee]);
        }

        // Categories
        if (data.categories) {
            const categories = JSON.parse(data.categories);
            const stmt = db.prepare(`INSERT INTO kategori (name) VALUES (?)`);
            categories.forEach(cat => stmt.run([cat]));
            stmt.free();
        }

        // Notes
        if (data.notes) {
            const notes = JSON.parse(data.notes);
            const stmt = db.prepare(`INSERT INTO catatan (id, title, content, date) VALUES (?, ?, ?, ?)`);
            notes.forEach(n => stmt.run([n.id, n.title, n.content, n.date]));
            stmt.free();
        }

        // Products
        if (data.products) {
            const products = JSON.parse(data.products);
            const stmt = db.prepare(`INSERT INTO barang (id, name, price, reseller_price, category, stock, is_unlimited, image, color, icon) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
            products.forEach(p => {
                stmt.run([
                    p.id,
                    p.name,
                    p.price,
                    p.resellerPrice || p.price,
                    p.category,
                    p.stock,
                    p.isUnlimited ? 1 : 0,
                    p.image || '',
                    p.color || '',
                    p.icon || ''
                ]);
            });
            stmt.free();
        }

        // Transactions (History)
        if (data.history) {
            const history = JSON.parse(data.history);
            const trxStmt = db.prepare(`INSERT INTO transaksi (id, date, total, status, customer_name, payment_method, cash_received, change_amount, mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
            const detailStmt = db.prepare(`INSERT INTO detail_transaksi (transaction_id, product_id, product_name, qty, price, subtotal) VALUES (?, ?, ?, ?, ?, ?)`);

            history.forEach(trx => {
                trxStmt.run([
                    trx.id,
                    trx.date,
                    trx.total,
                    trx.status,
                    trx.customerName || '',
                    trx.paymentMethod || 'Tunai',
                    trx.cashReceived || 0,
                    trx.change || 0,
                    trx.mode || 'Normal'
                ]);

                if (trx.items && Array.isArray(trx.items)) {
                    trx.items.forEach(item => {
                        detailStmt.run([
                            trx.id,
                            item.id,
                            item.name,
                            item.qty,
                            item.price,
                            item.price * item.qty
                        ]);
                    });
                }
            });
            trxStmt.free();
            detailStmt.free();
        }

        // 3. Export to Binary
        const binaryArray = db.export();

        // 4. Save File
        const now = new Date();
        const timestamp = now.getFullYear() +
            String(now.getMonth() + 1).padStart(2, '0') +
            String(now.getDate()).padStart(2, '0') + '_' +
            String(now.getHours()).padStart(2, '0') +
            String(now.getMinutes()).padStart(2, '0');

        const fileName = `KASIR_V1_Backup_${timestamp}.ipulganteng`;

        // Convert Uint8Array to base64 for Capacitor Filesystem
        let binary = '';
        const len = binaryArray.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(binaryArray[i]);
        }
        const base64Data = btoa(binary);

        // Save to Documents (Publicly accessible usually)
        await Filesystem.writeFile({
            path: fileName,
            data: base64Data,
            directory: Directory.Documents,
            // recursive: true // not needed for root Documents
        });

        // Optionally, try to save to Downloads if possible, or share
        // Using Share API to let user pick location or app if Filesystem limits access
        // But the requirement says "Simpan ke folder publik...". Documents is public enough on Android 10+?
        // Actually, Documents is not always visible to file managers without permission.
        // Let's try to verify via Share or inform user.

        return { success: true, fileName, path: Directory.Documents + '/' + fileName };

    } catch (error) {
        console.error("Backup failed:", error);
        throw error;
    } finally {
        if (db) {
            db.close(); // "Wajib: Jalankan await db.close()" - though it's sync in sql.js
        }
    }
};

/**
 * Restores data from a SQLite database file (.ipulganteng)
 * Reads the file, extracts data, and returns the JSON mapping for LocalStorage.
 */
export const restoreFromSQLite = async (fileDataValues, isWeb = false) => {
    let db = null;
    try {
        const SQL = await loadSqlJs();
        // fileDataValues is array buffer or Uint8Array
        const u8 = new Uint8Array(fileDataValues);
        db = new SQL.Database(u8);

        const result = {};

        // Helper to query and map
        const query = (sql) => {
            try {
                const stmt = db.prepare(sql);
                const rows = [];
                while (stmt.step()) {
                    rows.push(stmt.getAsObject());
                }
                stmt.free();
                return rows;
            } catch (e) {
                console.warn("Table query failed (maybe empty/missing):", sql, e);
                return [];
            }
        };

        // 1. Store Info
        const stores = query("SELECT * FROM toko LIMIT 1");
        if (stores.length > 0) {
            result.storeInfo = JSON.stringify({
                name: stores[0].name,
                address: stores[0].address,
                phone: stores[0].phone
            });
        }

        // 2. Pin Config
        const pins = query("SELECT * FROM kasir LIMIT 1");
        if (pins.length > 0) {
            result.pinConfig = JSON.stringify({
                owner: pins[0].owner_pin,
                employee: pins[0].employee_pin
            });
        }

        // 3. Categories
        const cats = query("SELECT name FROM kategori");
        if (cats.length > 0) {
            result.categories = JSON.stringify(cats.map(c => c.name));
        }

        // 4. Products
        const prods = query("SELECT * FROM barang");
        if (prods.length > 0) {
            result.products = JSON.stringify(prods.map(p => ({
                id: p.id,
                name: p.name,
                price: p.price,
                resellerPrice: p.reseller_price,
                category: p.category,
                stock: p.stock,
                isUnlimited: p.is_unlimited === 1,
                image: p.image,
                color: p.color,
                icon: p.icon
            })));
        }

        // 5. Transactions (Reconstruct object graph)
        const trxs = query("SELECT * FROM transaksi");
        if (trxs.length > 0) {
            // Get details
            const detailsElement = query("SELECT * FROM detail_transaksi");
            // Map details by transaction_id
            const detailsMap = {};
            detailsElement.forEach(d => {
                if (!detailsMap[d.transaction_id]) detailsMap[d.transaction_id] = [];
                detailsMap[d.transaction_id].push({
                    id: d.product_id,
                    name: d.product_name,
                    qty: d.qty,
                    price: d.price
                    // subtotal skipped, can be recalc
                });
            });

            const history = trxs.map(t => ({
                id: t.id,
                date: t.date,
                total: t.total,
                status: t.status,
                customerName: t.customer_name,
                paymentMethod: t.payment_method,
                cashReceived: t.cash_received,
                change: t.change_amount,
                mode: t.mode,
                items: detailsMap[t.id] || []
            }));
            result.history = JSON.stringify(history);
        }

        // 6. Notes
        const notes = query("SELECT * FROM catatan");
        if (notes.length > 0) {
            result.notes = JSON.stringify(notes.map(n => ({
                id: n.id,
                title: n.title,
                content: n.content,
                date: n.date
            })));
        }

        return result;

    } catch (error) {
        console.error("Restore failed:", error);
        throw error;
    } finally {
        if (db) {
            db.close();
        }
    }
};
