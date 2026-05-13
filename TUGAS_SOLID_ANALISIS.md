# Analisis & Refactoring Pelanggaran Prinsip SOLID
**Tugas: Desain Perangkat Lunak - KasirKita Sembako**

## 1. Identifikasi Masalah (Pelanggaran SOLID)

Pada file utama `src/App.jsx`, ditemukan banyak pelanggaran prinsip desain yang membuat kode menjadi kaku dan sulit dimaintain (Software Rot).

### a. Pelanggaran SRP (Single Responsibility Principle)
Komponen `App.jsx` bertindak sebagai *God Object*. Semua UI (seperti `Toast` dan `AlertDialog`), logika state, hingga fungsi helper format mata uang (`formatRupiah`) ditulis dalam satu file yang sama. Hal ini mengakibatkan `App.jsx` berukuran sangat besar dan rentan mengalami *merge conflict*.

### b. Pelanggaran OCP (Open-Closed Principle)
Pada blok rendering harga keranjang, terdapat kondisi hardcode:
```javascript
<span className={`font-bold ${transactionMode === 'reseller' ? 'text-purple-600' : 'text-blue-600'}`}>
    {formatRupiah(item.price)}
</span>
```
Jika kita ingin menambah mode pelanggan baru (misalnya "Grosir" atau "VIP"), kita harus mengedit dan memodifikasi komponen UI secara langsung, yang seharusnya "Tertutup" untuk modifikasi.

### c. Pelanggaran DIP (Dependency Inversion Principle)
Pada `confirmRestore`, komponen UI bergantung langsung dengan `FileReader` dan akses *local storage*.
```javascript
const reader = new FileReader();
// UI harus mengerti cara parse ArrayBuffer ke SQLite
const data = await restoreFromSQLite(buffer);
saveLocal(user.id, 'products', JSON.parse(data.products));
```
UI tidak bergantung pada abstraksi, melainkan pada implementasi detail *low-level*.

---

## 2. Refactoring dan Solusi
Kami telah melakukan *extract* kode untuk memperbaiki pelanggaran di atas:

1.  **[SRP]** Memisahkan `Toast` ke `src/components/ui/Toast.jsx`
2.  **[SRP]** Memisahkan `AlertDialog` ke `src/components/ui/AlertDialog.jsx`
3.  **[SRP]** Memindahkan fungsi `formatRupiah` ke `src/utils/currency.js`
4.  **[OCP]** Menerapkan Design Pattern (Strategy) dengan membuat `src/services/PricingStrategy.js`. Harga kini dihitung lewat service, dan jika ada level pelanggan baru, UI tidak perlu diubah.
5.  **[DIP]** Membuat abstraksi logika pemulihan dengan `src/services/BackupService.js`. Komponen UI `SettingsView` kini hanya memanggil `await BackupService.restoreData(file, user.id);`

---

## 3. Class Diagram 

### A. Sebelum Refactoring (Bad Design)
```mermaid
classDiagram
    class App {
        +formatRupiah()
        +Toast()
        +AlertDialog()
        +confirmRestore()
        +renderUI()
    }
    class FileReader {
        +readAsArrayBuffer()
    }
    class LocalStorage {
        +setItem()
    }
    App --> FileReader : Direct Coupling
    App --> LocalStorage : Direct Coupling
```

### B. Setelah Refactoring (Good Design)
```mermaid
classDiagram
    class App {
        +renderUI()
    }
    class PricingStrategy {
        +getActivePrice(product, mode)
    }
    class BackupService {
        +restoreData(file, userId)
    }
    class Toast {
        +render()
    }
    class AlertDialog {
        +render()
    }
    
    App --> PricingStrategy : "Delegates Pricing"
    App --> BackupService : "Delegates Restore"
    App --> Toast : "Imports UI"
    App --> AlertDialog : "Imports UI"
```
