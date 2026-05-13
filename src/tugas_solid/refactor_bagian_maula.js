/**
 * ========================================================
 * REFACTOR BAGIAN ANDA (MAULA)
 * Fokus: Memperbaiki Pelanggaran SRP (Single Responsibility Principle)
 * ========================================================
 */

// 1. Class yang HANYA mengurus perhitungan bisnis (Harga & Item)
class OrderCalculator {
    calculateTotal(items) {
        let total = 0;
        for (let item of items) {
            total += item.price;
        }
        return total;
    }
}

// 2. Class yang HANYA mengurus penyimpanan Database
class TransactionRepository {
    save(amount) {
        // Logika simpan ke DB
        console.log("Menyimpan transaksi ke database: Rp" + amount);
    }
}

// 3. Class yang HANYA mengurus UI / Cetak PDF
class ReceiptPrinter {
    print(amount) {
        console.log("Mencetak struk PDF: Total Rp" + amount);
    }
}

// 4. Class Induk (Facade/Controller) yang menggabungkan semuanya secara rapi
class KasirSystemRefactored {
    constructor() {
        this.calculator = new OrderCalculator();
        this.repository = new TransactionRepository();
        this.printer = new ReceiptPrinter();
    }

    checkout(items) {
        // SRP Terpenuhi: Fungsi ini mendelegasikan tugas ke ahlinya masing-masing
        const total = this.calculator.calculateTotal(items);
        this.repository.save(total);
        this.printer.print(total);
    }
}
