# 📱 Panduan Menjalankan KasirKita di Android

Panduan ini menjelaskan langkah demi langkah cara menjalankan aplikasi KasirKita di HP Android Anda, mulai dari setup Supabase sampai build APK.

---

## Langkah 1: Buat Project Supabase (Gratis)

1. Buka [https://supabase.com](https://supabase.com) → klik **"Start your project"**
2. Login dengan akun **GitHub** (buat akun GitHub dulu kalau belum punya)
3. Klik **"New Project"**
4. Isi:
   - **Organization**: pilih yang ada atau buat baru
   - **Name**: `kasirkita` (atau nama bebas)
   - **Database Password**: catat password ini baik-baik
   - **Region**: pilih **Southeast Asia (Singapore)** supaya cepat
5. Klik **"Create new project"** → tunggu sampai selesai (1-2 menit)

---

## Langkah 2: Ambil URL dan Anon Key

1. Di dashboard Supabase, klik ⚙️ **"Project Settings"** (ikon gear di sidebar kiri bawah)
2. Klik **"API"** di menu sebelah kiri
3. Anda akan melihat:
   - **Project URL** — contoh: `https://abcdefghij.supabase.co`
   - **anon public key** — kunci panjang yang dimulai dengan `eyJ...`
4. **Salin kedua nilai tersebut**
5. Buka file `src/supabaseConfig.js` di project Anda
6. Ganti nilainya:

```javascript
const supabaseUrl = 'https://abcdefghij.supabase.co';   // ← ganti dengan URL Anda
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIs...';      // ← ganti dengan anon key Anda
```

---

## Langkah 3: Jalankan SQL Migration

1. Di dashboard Supabase, klik **"SQL Editor"** di sidebar kiri (ikon database)
2. Klik **"New query"**
3. Buka file `supabase_migration.sql` yang ada di folder project Anda
4. **Salin seluruh isi file** dan **tempel** di SQL Editor Supabase
5. Klik tombol **"Run"** (atau tekan Ctrl+Enter)
6. Pastikan muncul pesan **"Success"** tanpa error

> ⚠️ Ini akan membuat semua tabel (toko, kasir, kategori, barang, transaksi, catatan) lengkap dengan security rules.

---

## Langkah 4: Aktifkan Google Login

1. Di dashboard Supabase, klik **"Authentication"** di sidebar kiri
2. Klik tab **"Providers"**
3. Cari dan klik **"Google"**
4. Aktifkan toggle **"Enable Sign in with Google"**
5. Anda perlu **Client ID** dan **Client Secret** dari Google:

### Cara Dapat Google Client ID:

1. Buka [Google Cloud Console](https://console.cloud.google.com/)
2. Buat project baru atau pilih project yang sudah ada
3. Pergi ke **"APIs & Services"** → **"Credentials"**
4. Klik **"+ CREATE CREDENTIALS"** → pilih **"OAuth client ID"**
5. Kalau diminta, klik **"Configure consent screen"** dulu:
   - Pilih **External** → **Create**
   - Isi **App name**: `KasirKita`
   - Isi **User support email**: email Google Anda
   - Isi **Developer contact email**: email Google Anda
   - Klik **Save and Continue** sampai selesai
6. Kembali ke **Credentials** → **"+ CREATE CREDENTIALS"** → **"OAuth client ID"**
7. Application type: **Web application**
8. Name: `KasirKita Supabase`
9. Di **"Authorized redirect URIs"**, tambahkan:
   ```
   https://ABCDEFGHIJ.supabase.co/auth/v1/callback
   ```
   (Ganti `ABCDEFGHIJ` dengan ID project Supabase Anda)
10. Klik **Create**
11. **Salin Client ID dan Client Secret**

### Masukkan ke Supabase:

1. Kembali ke Supabase → Authentication → Providers → Google
2. Paste **Client ID** dan **Client Secret**
3. Klik **Save**

---

## Langkah 5: Build dan Jalankan di Android

Buka Terminal (CMD/PowerShell) di folder project `d:\app-KasirKita`, lalu jalankan perintah berikut **satu per satu**:

### 5a. Build Web App

```bash
npm run build
```

Tunggu sampai muncul pesan `✓ built in ...`

### 5b. Sync ke Android

```bash
npx cap sync android
```

Ini akan menyalin file web ke folder Android.

### 5c. Buka di Android Studio

```bash
npx cap open android
```

Ini akan membuka project Android di **Android Studio**.

> 💡 Pastikan Anda sudah menginstall [Android Studio](https://developer.android.com/studio) sebelumnya.

### 5d. Build APK dari Android Studio

1. Di Android Studio, tunggu sampai **Gradle sync** selesai (ada progress bar di bawah)
2. Klik menu **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**
3. Tunggu sampai muncul notifikasi **"BUILD SUCCESSFUL"**
4. Klik **"locate"** di notifikasi untuk menemukan file APK
5. File APK biasanya ada di:
   ```
   d:\app-KasirKita\android\app\build\outputs\apk\debug\app-debug.apk
   ```

### 5e. Install APK ke HP Android

**Cara 1 — Via Kabel USB:**
1. Sambungkan HP ke komputer via kabel USB
2. Copy file `app-debug.apk` ke HP
3. Buka file APK di HP → izinkan install dari sumber tidak dikenal → Install

**Cara 2 — Via WhatsApp/Telegram:**
1. Kirim file `app-debug.apk` ke diri sendiri via WhatsApp atau Telegram
2. Download dan install di HP

**Cara 3 — Langsung dari Android Studio:**
1. Sambungkan HP ke komputer via USB
2. Aktifkan **USB Debugging** di HP (Settings → Developer Options → USB Debugging)
3. Di Android Studio, pilih device Anda di dropdown atas
4. Klik tombol ▶️ **Run** (segitiga hijau)

---

## Langkah 6: Test Aplikasi

1. Buka aplikasi **KasirKita** di HP
2. Klik **"Masuk dengan Google"**
3. Pilih akun Google Anda
4. Pilih mode **Owner** atau **Karyawan**
5. Masukkan PIN (default: Owner = `1234`, Karyawan = `0000`)
6. Selamat! Anda sudah masuk ke aplikasi 🎉

### Cek Status Online:
- Di header atas, ada ikon **WiFi hijau** = Online (data sync ke cloud)
- Ikon **WiFi merah** = Offline (data tersimpan di HP, akan sync saat online)
- Tap ikon WiFi untuk **manual sync**

---

## Troubleshooting (Masalah Umum)

| Masalah | Solusi |
|---------|--------|
| Login Google error | Pastikan redirect URI di Google Console sudah benar |
| Data tidak muncul | Cek apakah SQL migration sudah dijalankan di Supabase |
| Build error | Jalankan `npm install --legacy-peer-deps` lalu coba build lagi |
| APK tidak bisa install | Aktifkan "Install dari sumber tidak dikenal" di Settings HP |
| Sync tidak jalan | Pastikan URL dan Anon Key di `supabaseConfig.js` sudah benar |

---

## Ringkasan Perintah Terminal

```bash
# 1. Build web
npm run build

# 2. Sync ke Android
npx cap sync android

# 3. Buka di Android Studio
npx cap open android
```

Setelah itu, build APK dari Android Studio.
