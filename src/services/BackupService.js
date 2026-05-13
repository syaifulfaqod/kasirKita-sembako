import { restoreFromSQLite } from '../utils/sqliteBackup';
import { saveLocal } from '../utils/supabaseSync';

export const BackupService = {
    async restoreData(file, userId) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = async (event) => {
                try {
                    const buffer = event.target.result;
                    const data = await restoreFromSQLite(buffer);
                    
                    if (data.products) saveLocal(userId, 'products', JSON.parse(data.products));
                    if (data.history) saveLocal(userId, 'history', JSON.parse(data.history));
                    if (data.categories) saveLocal(userId, 'categories', JSON.parse(data.categories));
                    if (data.storeInfo) saveLocal(userId, 'storeInfo', JSON.parse(data.storeInfo));
                    if (data.pinConfig) saveLocal(userId, 'pinConfig', JSON.parse(data.pinConfig));
                    if (data.notes) saveLocal(userId, 'notes', JSON.parse(data.notes));

                    resolve("Data berhasil dipulihkan!");
                } catch (err) {
                    let errorMessage = "Gagal memulihkan data.";
                    if (err.message && err.message.includes("format")) {
                        errorMessage = "Format file rusak atau bukan database valid.";
                    } else if (err.name === "DatabaseError") {
                        errorMessage = "Struktur database tidak sesuai.";
                    }
                    reject(errorMessage);
                }
            };

            reader.onerror = () => {
                reject("Gagal membaca file.");
            };

            reader.readAsArrayBuffer(file);
        });
    }
};
