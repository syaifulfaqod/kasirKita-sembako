/**
 * ========================================================
 * SNIPPET KELOMPOK (1 Snippet untuk 4 Orang)
 * Snippet ini sengaja dibuat dengan 4 Pelanggaran SOLID
 * agar setiap anggota kelompok bisa menganalisis 1 pelanggaran.
 * ========================================================
 */

class KasirSystem {
    constructor() {
        // [PELANGGARAN DIP] Bergantung langsung pada MySQL
        this.database = new MySQLConnection(); 
    }

    // [PELANGGARAN SRP] Satu fungsi mengurus perhitungan, database, dan UI (print)
    // [PELANGGARAN OCP] IF-ELSE yang kaku untuk tipe pelanggan
    checkout(userType, items) {
        let total = 0;
        for (let item of items) {
            total += item.price;
        }

        // Hitung diskon (OCP Violation)
        if (userType === "reguler") {
            total = total;
        } else if (userType === "reseller") {
            total = total - (total * 0.1);
        } else if (userType === "vip") {
            total = total - (total * 0.2);
        }

        // Simpan ke database (SRP Violation)
        this.database.saveTransaction(total);
        
        // Cetak Struk (SRP Violation)
        console.log("Mencetak struk: Total Rp" + total);
    }

    // [PELANGGARAN LSP] Anggap ini akan diturunkan ke kelas lain
    // yang tidak bisa melakukan refund, sehingga melempar Error.
    refundTransaction() {
        // Logika refund umum
        console.log("Proses refund berjalan");
    }
}

class KasirMagang extends KasirSystem {
    // Pelanggaran LSP: Kasir magang tidak boleh refund, 
    // mengubah ekspektasi dari parent class (Liskov Substitution rusak)
    refundTransaction() {
        throw new Error("Kasir magang tidak punya akses refund!");
    }
}

// Mock
class MySQLConnection { saveTransaction(amount) {} }
