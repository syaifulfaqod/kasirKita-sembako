# Panduan Backup & Restore Data Kasir Kita

## 📥 Cara Backup (Cadangkan Data)

1. Buka aplikasi **Kasir Kita**
2. Login dengan nama kasir Anda
3. Pilih mode **Owner** (masukkan PIN Owner)
4. Tap menu **Pengaturan** (ikon ⚙️ di bawah)
5. Scroll ke bagian **Cadangan Data**
6. Tap tombol **"Backup Data"**
7. File JSON akan otomatis terunduh dengan nama seperti:  
   `backup_kasirkita_2026-02-11.json`
8. File ini berisi semua data: produk, riwayat transaksi, kategori, info toko, dan PIN

---

## 📤 Cara Kirim Data ke HP Lain

1. Setelah backup, cari file JSON yang sudah terunduh  
   (biasanya ada di folder **Download** di HP Anda)
2. Buka **WhatsApp** atau aplikasi pengiriman file lainnya
3. Kirim file `.json` tersebut ke HP tujuan
4. Di HP tujuan, **simpan/download** file tersebut

---

## 🔄 Cara Restore (Pulihkan Data) di HP Lain

1. Pastikan file `.json` backup sudah tersimpan di HP baru
2. Buka aplikasi **Kasir Kita** di HP baru
3. Login dan masuk sebagai **Owner**
4. Buka menu **Pengaturan** (ikon ⚙️)
5. Scroll ke bagian **Cadangan Data**
6. Tap tombol **"Restore"**
7. Pilih file `.json` yang sudah dikirim tadi
8. Tunggu sampai muncul notifikasi **"Data berhasil dipulihkan!"**
9. Halaman akan dimuat ulang secara otomatis
10. Semua data (produk, riwayat, kategori, info toko) akan tersedia

---

## ⚠️ Catatan Penting

- **Backup secara berkala** untuk menghindari kehilangan data
- File backup berformat `.json` — jangan diubah isinya secara manual
- Saat restore, data lama di HP tujuan akan **ditimpa** dengan data dari file backup
- Pastikan koneksi internet aktif agar data juga tersinkronisasi ke server
