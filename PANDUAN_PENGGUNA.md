# Panduan Pengguna Aplikasi Kasir Kita

Selamat! Aplikasi **Kasir Kita** Anda sudah siap. Berikut adalah cara membuka dan menggunakan aplikasi ini.

## 1. Menjalankan Aplikasi

Pastikan Anda sudah berada di folder proyek (`d:\app-KasirKita`) melalui terminal/command prompt.

1.  **Install dependencies** (hanya perlu dilakukan sekali di awal):
    ```bash
    npm install
    ```
2.  **Jalankan aplikasi**:
    ```bash
    npm run dev
    ```
3.  Tunggu hingga muncul tulisan seperti `Local: http://localhost:5173/`.
4.  Buka browser (Chrome/Edge/Firefox) di Laptop: `https://localhost:5173`.
5.  **PENTING - Membuka di HP**:
    - Lihat di terminal komputer Anda, cari tulisan **Network**, contoh: `https://192.168.1.5:5173/`
    - Ketik alamat tersebut di Chrome HP Anda.
    - Akan muncul peringatan **"Your connection is not private"** atau **"Koneksi tidak aman"**.
    - Klik **Advanced (Lanjutan)** -> **Proceed to... (Lanjutkan ke...)**.
    - *Ini normal karena kita menggunakan sertifikat developer lokal agar Kamera & Bluetooth bisa aktif.*

## 2. Cara Menggunakan Fitur

Saat aplikasi terbuka, Anda akan melihat halaman Login. Gunakan data berikut untuk simulasi:

### A. Masuk ke Aplikasi (Login)
- Klik tombol **"Masuk dengan Google"**.
- (Ini adalah simulasi, jadi Anda akan langsung masuk tanpa password asli Google untuk saat ini).

### B. Memilih Peran (Role)
Aplikasi memiliki dua mode pengguna dengan keamanan PIN:

1.  **Owner (Pemilik Toko)**
    - Pilih kartu **Owner**.
    - Masukkan PIN: **1234**
    - **Fitur Khusus Owner**:
        - Bisa edit/hapus produk.
        - Bisa menambah produk baru (tombol + biru melayang).
        - Bisa akses menu **Pengaturan** (ikon gerigi).
        - Bisa melihat analisis penjualan AI.
        - Bisa mengubah mode harga produk (Normal / Reseller).

2.  **Karyawan (Kasir)**
    - Pilih kartu **Karyawan**.
    - Masukkan PIN: **0000**
    - **Fitur**: Hanya bisa melakukan transaksi penjualan standar. Tidak bisa mengubah harga atau data toko.

### C. Melakukan Transaksi
1.  **Pilih Produk**: Klik produk di layar untuk memasukkannya ke keranjang.
2.  **Keranjang**:
    - Lihat sisi kanan (di Desktop) atau klik ikon keranjang (di HP).
    - Sesuaikan jumlah barang dengan tombol `+` atau `-`.
3.  **Checkout**:
    - Masukkan nominal uang yang diterima pelanggan.
    - Jika uang kurang, sistem akan mencatatnya sebagai **Hutang** (wajib isi nama pelanggan).
    - Klik **Bayar Sekarang**.
4.  **Struk**: Setelah bayar, struk akan muncul. Anda bisa mencetaknya atau kirim via WhatsApp.

### D. Fitur Lainnya
- **Mode Reseller**: Klik tombol "Reseller" di atas daftar produk untuk mengubah harga ke harga khusus reseller (lebih murah).
- **Pembayaran Angsuran**: Jika ada pelanggan berhutang, owner bisa mencatat pembayarannya melalui menu **Riwayat**.
### E. Menjadikan Aplikasi Android (APK) - Paling Aman
Agar tidak muncul peringatan "Not Secure" dan terlihat profesional, ubah menjadi APK:

1.  **Stop Server**: Tekan `Ctrl + C` di terminal.
2.  **Build**: Ketik `npm run build` (tunggu selesai).
3.  **Sync**: Ketik `npx cap sync`.
4.  **Buka Android Studio**: Ketik `npx cap open android`.
5.  Di Android Studio:
    - Tunggu loading selesai (Gradle Sync).
    - Klik menu **Build** -> **Build Bundle(s) / APK(s)** -> **Build APK(s)**.
    - Setelah selesai, klik **locate** di pojok kanan bawah.
    - File `app-debug.apk` siap dikirim ke HP dan diinstall!

### F. Analisis AI

## Catatan Penting
- **Simulasi API**: Aplikasi ini menggunakan "Stub" untuk Google Auth dan Gemini AI agar bisa jalan langsung tanpa setting ribet di awal.
- **Data Tersimpan Otomatis**: Data produk dan transaksi kini disimpan secara **Online (Cloud)**. Anda bisa login di HP lain dengan akun Google yang sama, dan data akan otomatis muncul (Sinkronisasi Real-time).
- **Cetak Bluetooth**: Fitur cetak struk via Bluetooth (tanpa aplikasi tambahan) bekerja paling baik menggunakan browser **Google Chrome** di Android. Pastikan printer sudah dipairing/disambungkan ke HP sebelum mencetak.
- **Kirim Nota WA**: Klik tombol "Kirim WA" pada struk untuk langsung membuka WhatsApp dengan format pesan yang rapi.

Semoga aplikasi Kasir Kita membantu bisnis Anda! 🚀
