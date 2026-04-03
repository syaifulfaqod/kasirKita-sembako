export const ESC = "\x1B";
export const GS = "\x1D";
export const LF = "\x0A";

export const COMMANDS = {
    INIT: ESC + "@",
    cut: GS + "V" + "\x41" + "\x03",
    alignCenter: ESC + "a" + "\x01",
    alignLeft: ESC + "a" + "\x00",
    alignRight: ESC + "a" + "\x02",
    boldOn: ESC + "E" + "\x01",
    boldOff: ESC + "E" + "\x00",
    fontA: ESC + "M" + "\x00",
    fontB: ESC + "M" + "\x01",
};

export const formatRupiah = (number) => {
    // Manual format to avoid NBSP (U+00A0) which prints as 'a' or garbage on some thermal printers
    const formatted = new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(number);
    return `Rp ${formatted}`;
};

// Helper for building receipt text content
const buildReceiptContent = (transaction, storeInfo) => {
    let content = "";

    // Commands are not needed for pure text, but useful for binary/bluetooth.
    // For RawBT intent, we use a simple text format or base64 command set.
    // Let's stick to text with some formatting for broad compatibility first,
    // or return the command bytes for deeper integration.

    // Helper to add lines
    const addLine = (text) => content += text + "\n";
    const addCenter = (text) => {
        // Simple centering for 32 chars
        const padding = Math.max(0, 32 - text.length) / 2;
        content += " ".repeat(Math.floor(padding)) + text + "\n";
    };

    addCenter(storeInfo.name.toUpperCase());
    addCenter(storeInfo.address);
    addCenter(storeInfo.phone || "");
    addLine("--------------------------------");

    addLine(`No: ${transaction.id}`);
    addLine(`Tgl: ${transaction.date}`);
    addLine(`Kasir: ${transaction.cashier || 'Admin'}`);
    addLine(`Plg: ${transaction.customerName || 'Umum'}`);
    addLine("--------------------------------");

    transaction.items.forEach(item => {
        addLine(`${item.name}`);
        const line = `${item.qty} x ${formatRupiah(item.price)} = ${formatRupiah(item.qty * item.price)}`;
        // Right align the total
        const padding = Math.max(0, 32 - line.length);
        addLine(" ".repeat(padding) + line);
    });

    addLine("--------------------------------");
    addLine(`TOTAL:    ${formatRupiah(transaction.total)}`);
    addLine(`Bayar:    ${formatRupiah(transaction.amountPaid)}`);

    const isLunas = transaction.status === 'Lunas';
    const statusText = isLunas ? 'LUNAS' : 'KURANG';
    addLine(`Status:   ${statusText}`);

    const label = isLunas ? 'Kembali' : 'Sisa';
    const val = isLunas ? transaction.change : transaction.debt;
    addLine(`${label.padEnd(9)}: ${formatRupiah(val)}`);

    addLine("\n");
    addCenter("Terima Kasih");
    addCenter("Barang yg dibeli tdk dpt ditukar");
    addLine("\n\n");

    return content;
};

// Print using RawBT App (Android Intent)
export const printRawBT = (transaction, storeInfo) => {
    const text = buildReceiptContent(transaction, storeInfo);

    // Base64 encode for robustness
    const base64Data = btoa(text);

    // Construct Intent URL
    // format: rawbt:base64,data
    const url = `rawbt:base64,${base64Data}`;

    window.location.href = url;
};

export const printReceipt = async (transaction, storeInfo) => {
    if (!navigator.bluetooth) {
        alert("Browser tidak mendukung Web Bluetooth. Gunakan Chrome di Android atau Desktop.");
        return;
    }

    try {
        const device = await navigator.bluetooth.requestDevice({
            filters: [
                { services: ['000018f0-0000-1000-8000-00805f9b34fb'] }, // Standard UUID
            ],
            optionalServices: [
                '000018f0-0000-1000-8000-00805f9b34fb',
                'e7810a71-73ae-499d-8c15-faa9aef0c3f2' // Another common one
            ],
            acceptAllDevices: false // Changing to false with filters is often more stable
        }).catch(err => {
            // Fallback to accept all if filter fails (user might pick manually)
            console.log("Filter failed, trying acceptAllDevices", err);
            return navigator.bluetooth.requestDevice({
                acceptAllDevices: true,
                optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb']
            });
        });

        if (!device) return;

        const server = await device.gatt.connect();

        let characteristic;
        try {
            const service = await server.getPrimaryService('000018f0-0000-1000-8000-00805f9b34fb');
            characteristic = await service.getCharacteristic('00002af1-0000-1000-8000-00805f9b34fb');
        } catch (e) {
            console.error("Service/Char not found", e);
            alert("Gagal koneksi service printer. Pastikan printer mendukung Web Bluetooth 18f0:2af1.");
            return;
        }

        const encoder = new TextEncoder();
        const data = [];

        // Helper to push string
        const addText = (text) => {
            const encoded = encoder.encode(text);
            encoded.forEach(b => data.push(b));
        };

        const addCmd = (cmd) => {
            for (let i = 0; i < cmd.length; i++) {
                data.push(cmd.charCodeAt(i));
            }
        };

        // Build Receipt (Binary Mode)
        addCmd(COMMANDS.INIT);
        addCmd(COMMANDS.alignCenter);
        addCmd(COMMANDS.boldOn);
        addText(storeInfo.name + LF);
        addCmd(COMMANDS.boldOff);
        addCmd(COMMANDS.fontB); // Smaller font
        addText(storeInfo.address + LF);
        addText(storeInfo.phone + LF);
        addText("--------------------------------" + LF);

        addCmd(COMMANDS.alignLeft);
        addText(`No: ${transaction.id}` + LF);
        addText(`Tgl: ${transaction.date}` + LF);
        addText(`Kasir: ${transaction.cashier || 'Admin'}` + LF);
        addText(`Plg: ${transaction.customerName || 'Umum'}` + LF);
        addText("--------------------------------" + LF);

        transaction.items.forEach(item => {
            addText(`${item.name}` + LF);
            addCmd(COMMANDS.alignRight);
            addText(`${item.qty} x ${formatRupiah(item.price)} = ${formatRupiah(item.qty * item.price)}` + LF);
            addCmd(COMMANDS.alignLeft);
        });

        addText("--------------------------------" + LF);
        addCmd(COMMANDS.boldOn);
        addText(`TOTAL: ${formatRupiah(transaction.total)}` + LF);
        addCmd(COMMANDS.boldOff);
        addText(`Bayar: ${formatRupiah(transaction.amountPaid)}` + LF);

        const isLunas = transaction.status === 'Lunas';
        const statusText = isLunas ? 'LUNAS' : 'KURANG';
        addText(`Status: ${statusText}` + LF);

        const label = isLunas ? 'Kembali' : 'Sisa';
        const val = isLunas ? transaction.change : transaction.debt;
        addText(`${label}: ${formatRupiah(val)}` + LF);

        addText(LF);
        addCmd(COMMANDS.alignCenter);
        addText("Terima Kasih" + LF);
        addText(LF + LF + LF); // Feed

        // Send chunks (max 512 bytes usually safe)
        const chunkSize = 100;
        const uint8Data = new Uint8Array(data);

        for (let i = 0; i < uint8Data.length; i += chunkSize) {
            const chunk = uint8Data.slice(i, i + chunkSize);
            await characteristic.writeValue(chunk);
        }

        setTimeout(() => {
            server.disconnect();
            alert("Berhasil mencetak via Bluetooth!");
        }, 1000);

    } catch (error) {
        console.error("Bluetooth print error:", error);
        alert("Gagal mencetak: " + error.message);
    }
};
