# Tugas Kelompok Analisis Pelanggaran Prinsip Desain SOLID

Dalam satu kesatuan *codebase* (`src/tugas_solid/snippet_satu_kelompok.js`), kami menemukan **4 Pelanggaran Prinsip SOLID**. Tugas dibagi sedemikian rupa agar setiap anggota mengidentifikasi, menjelaskan, dan merefaktor (memperbaiki) satu pelanggaran.

---

## 1. Bagian Saya (MAULA) - Menganalisis & Merefaktor Pelanggaran SRP
**A. Letak Pelanggaran SRP (Single Responsibility Principle):**
Pada fungsi `checkout()` di dalam `KasirSystem`, fungsi tersebut memikul 3 beban tugas yang tidak saling berhubungan sekaligus:
1. Menghitung total harga *(Business Logic)*
2. Menyimpan data langsung ke database MySQL *(Infrastructure Logic)*
3. Mencetak struk ke layar/PDF *(Presentation/UI Logic)*

Hal ini mengakibatkan "God Object", di mana perubahan pada format kuitansi akan memaksa kita mengkompilasi/menguji ulang logika database.

**B. Class Diagram Perbaikan (Refactoring SRP):**
```mermaid
classDiagram
    class KasirSystemRefactored {
        - OrderCalculator calculator
        - TransactionRepository repository
        - ReceiptPrinter printer
        + checkout(items)
    }

    class OrderCalculator {
        + calculateTotal(items)
    }

    class TransactionRepository {
        + save(amount)
    }

    class ReceiptPrinter {
        + print(amount)
    }

    KasirSystemRefactored --> OrderCalculator : "Mendelegasikan hitungan"
    KasirSystemRefactored --> TransactionRepository : "Mendelegasikan DB"
    KasirSystemRefactored --> ReceiptPrinter : "Mendelegasikan Cetak"
```
*(Kode perbaikannya sudah saya sertakan di file `src/tugas_solid/refactor_bagian_maula.js`)*

---

## 2. Bagian Teman 2 - Menganalisis Pelanggaran OCP
**Letak Pelanggaran Open-Closed Principle:**
Pada fungsi `checkout()`, terdapat penggunaan `if-else` bersarang secara *hardcode* untuk mengecek tipe diskon (`reguler`, `reseller`, `vip`). Kode ini kaku. Jika di masa depan ada tipe pelanggan "Grosir", kita harus membongkar fungsi `checkout()` lagi.
**(Perlu direfactor menggunakan Design Pattern Strategy/Polymorphism oleh Teman 2).**

---

## 3. Bagian Teman 3 - Menganalisis Pelanggaran LSP
**Letak Pelanggaran Liskov Substitution Principle:**
Kelas `KasirMagang` mewarisi kelas induk `KasirSystem`. Namun, pada fungsi `refundTransaction()`, `KasirMagang` melempar *Error* (tidak mengizinkan refund). Ini merusak hierarki pewarisan karena *sub-class* gagal menggantikan *super-class* tanpa menyebabkan sistem *crash*.
**(Perlu direfactor menggunakan pemisahan interface oleh Teman 3).**

---

## 4. Bagian Teman 4 - Menganalisis Pelanggaran DIP
**Letak Pelanggaran Dependency Inversion Principle:**
Di dalam constructor `KasirSystem`, terdapat instansiasi kelas konkrit secara langsung: `this.database = new MySQLConnection();`. Ini berarti High-level module bergantung secara spesifik ke Low-level module. Jika toko berpindah dari MySQL ke MongoDB, seluruh *class* kasir harus dibongkar ulang.
**(Perlu direfactor menggunakan Dependency Injection / Interface oleh Teman 4).**
