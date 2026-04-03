import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const FILE_NAME = 'kasirkita_backup.json';

// Helper to check if platform is native (iOS/Android) or web
const isNative = () => {
    return window.Capacitor && window.Capacitor.isNative;
};

/**
 * Saves the entire application state to a JSON file in the Documents directory.
 * @param {Object} data - The data to save (products, history, etc.)
 */
export const saveDataToFile = async (data) => {
    try {
        const jsonData = JSON.stringify(data, null, 2);

        if (isNative()) {
            await Filesystem.writeFile({
                path: FILE_NAME,
                data: jsonData,
                directory: Directory.Cache,
                encoding: Encoding.UTF8,
            });
            console.log('Data saved to file successfully (Native)');
        } else {
            // Fallback for Web: Save to LocalStorage acts as "File" persistence in this context
            // But to simulate "file" for sharing, we rely on the download blob logic which is separate.
            // Here we just log it.
            console.log('Data saved (Web Mode - LocalStorage handled by App.jsx)');
        }
    } catch (error) {
        console.error('Error saving data to file:', error);
    }
};

/**
 * Loads the application state from the JSON file.
 */
export const loadDataFromFile = async () => {
    try {
        if (isNative()) {
            const contents = await Filesystem.readFile({
                path: FILE_NAME,
                directory: Directory.Cache,
                encoding: Encoding.UTF8,
            });
            return JSON.parse(contents.data);
        } else {
            console.warn('loadDataFromFile not implemented for web (use localStorage)');
            return null;
        }
    } catch (error) {
        // File might not exist yet
        console.log('No backup file found or error reading:', error);
        return null;
    }
};

/**
 * Shares the backup file using the native Share sheet.
 * On web, it triggers a file download.
 * @param {Object} currentData - The current data to share (in case file read fails or for web)
 */
export const shareData = async (currentData) => {
    try {
        if (isNative()) {
            // Generate timestamped filename
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const dynamicFileName = `kasirkita_backup_${timestamp}.json`;
            const jsonData = JSON.stringify(currentData, null, 2);

            await Filesystem.writeFile({
                path: dynamicFileName,
                data: jsonData,
                directory: Directory.Cache,
                encoding: Encoding.UTF8,
            });

            const uriResult = await Filesystem.getUri({
                path: dynamicFileName,
                directory: Directory.Cache,
            });

            await Share.share({
                title: 'Backup Data Kasir Kita',
                text: 'Berikut adalah file backup data Kasir Kita. Simpan file ini untuk memulihkan data di HP lain.',
                url: uriResult.uri,
                dialogTitle: 'Kirim Data Backup',
            });
        } else {
            // Web Fallback: Download as file
            const blob = new Blob([JSON.stringify(currentData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `backup_kasirkita_${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    } catch (error) {
        console.error('Error sharing data:', error);
        alert('Gagal membagikan data: ' + error.message);
    }
};
