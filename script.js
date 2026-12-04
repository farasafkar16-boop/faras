
let items = JSON.parse(localStorage.getItem("inventaris") || "[]");
let loans = JSON.parse(localStorage.getItem("peminjaman") || "[]");
let editId = null;

const rupiah = n => "Rp" + Number(n).toLocaleString("id-ID");

const save = () => {
    localStorage.setItem("inventaris", JSON.stringify(items));
    localStorage.setItem("peminjaman", JSON.stringify(loans));
};

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}

function showPage(id, button) {
    document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
    document.querySelectorAll("nav button").forEach(b => b.classList.remove("active"));

    document.getElementById(id).classList.add("active");
    button.classList.add("active");

    refresh();
}

function resetForm() {
    document.getElementById("itemForm").reset();
    editId = null;
    document.getElementById("saveItem").textContent = "+ Simpan Barang";
}

document.getElementById("itemForm").addEventListener("submit", e => {
    e.preventDefault();

    const data = {
        id: editId || Date.now(),
        nama: document.getElementById("nama").value.trim(),
        kategori: document.getElementById("kategori").value,
        jumlah: Number(document.getElementById("jumlah").value),
        harga: Number(document.getElementById("harga").value),
        kondisi: document.getElementById("kondisi").value,
        lokasi: document.getElementById("lokasi").value
    };

    if (editId) {
        const old = items.find(x => x.id === editId);
        data.jumlah = old.jumlah + (data.jumlah - old.jumlah);
        items = items.map(x => x.id === editId ? data : x);
    } else {
        items.push(data);
    }

    save();
    resetForm();
    refresh();
    alert("Data inventaris berhasil disimpan!");
});

function renderItems() {
    const q = document.getElementById("searchItem").value.toLowerCase();

    const filtered = items.filter(x => x.nama.toLowerCase().includes(q));

    document.getElementById("itemTable").innerHTML = filtered.map(x => `
        <tr>
            <td>${escapeHTML(x.nama)}</td>
            <td>${escapeHTML(x.kategori)}</td>
            <td>${x.jumlah}</td>
            <td>${rupiah(x.harga)}</td>
            <td>${escapeHTML(x.kondisi)}</td>
            <td>
                <button class="action" onclick="editItem(${x.id})">Edit</button>
                <button class="action delete" onclick="deleteItem(${x.id})">Hapus</button>
            </td>
        </tr>
    `).join("") || '<tr><td colspan="6" class="empty">Belum ada data inventaris</td></tr>';
}

function editItem(id) {
    const x = items.find(i => i.id === id);

    editId = id;
    document.getElementById("nama").value = x.nama;
    document.getElementById("kategori").value = x.kategori;
    document.getElementById("jumlah").value = x.jumlah;
    document.getElementById("harga").value = x.harga;
    document.getElementById("kondisi").value = x.kondisi;
    document.getElementById("lokasi").value = x.lokasi;

    document.getElementById("saveItem").textContent = "Simpan Perubahan";
}

function deleteItem(id) {
    if (loans.some(l => l.itemId === id && l.status === "Dipinjam")) {
        return alert("Barang masih dipinjam dan belum dapat dihapus.");
    }

    if (confirm("Yakin ingin menghapus barang ini?")) {
        items = items.filter(x => x.id !== id);
        save();
        refresh();
    }
}

function renderOptions() {
    document.getElementById("barangPinjam").innerHTML = items.map(x =>
        `<option value="${x.id}">${escapeHTML(x.nama)} (Stok: ${x.jumlah})</option>`
    ).join("");

    if (!items.length) {
        document.getElementById("barangPinjam").innerHTML = '<option value="">Belum ada barang</option>';
    }
}

document.getElementById("loanForm").addEventListener("submit", e => {
    e.preventDefault();

    const id = Number(document.getElementById("barangPinjam").value);
    const item = items.find(x => x.id === id);
    const qty = Number(document.getElementById("jumlahPinjam").value);

    if (!item || qty < 1 || qty > item.jumlah) {
        return alert("Stok barang tidak mencukupi!");
    }

    const tanggal = document.getElementById("tanggalPinjam").value;
    const kembali = document.getElementById("tanggalKembali").value;

    if (kembali < tanggal) {
        return alert("Tanggal kembali tidak boleh sebelum tanggal pinjam!");
    }

    item.jumlah -= qty;

    loans.push({
        id: Date.now(),
        itemId: id,
        nama: item.nama,
        peminjam: document.getElementById("peminjam").value.trim(),
        jumlah: qty,
        tanggal: tanggal,
        kembali: kembali,
        keperluan: document.getElementById("keperluan").value,
        status: "Dipinjam"
    });

    save();
    document.getElementById("loanForm").reset();
    refresh();

    alert("Peminjaman berhasil dicatat!");
});

function returnItem(id) {
    const loan = loans.find(x => x.id === id);

    if (!confirm("Konfirmasi pengembalian barang?")) return;

    const item = items.find(x => x.id === loan.itemId);

    if (item) item.jumlah += loan.jumlah;

    loan.status = "Dikembalikan";
    loan.tanggalAktual = new Date().toISOString().slice(0, 10);

    save();
    refresh();
}

function renderLoans() {
    const active = loans.filter(x => x.status === "Dipinjam");

    document.getElementById("loanTable").innerHTML = active.map(x => `
        <tr>
            <td>${escapeHTML(x.peminjam)}</td>
            <td>${escapeHTML(x.nama)}</td>
            <td>${x.jumlah}</td>
            <td>${x.tanggal}</td>
            <td>${x.kembali}</td>
            <td><button class="action return" onclick="returnItem(${x.id})">Kembalikan</button></td>
        </tr>
    `).join("") || '<tr><td colspan="6" class="empty">Tidak ada peminjaman aktif</td></tr>';
}

function renderHistory() {
    document.getElementById("historyTable").innerHTML = loans.slice().reverse().map(x => `
        <tr>
            <td>${escapeHTML(x.peminjam)}</td>
            <td>${escapeHTML(x.nama)}</td>
            <td>${x.jumlah}</td>
            <td>${x.tanggal}</td>
            <td>${escapeHTML(x.keperluan)}</td>
            <td><span class="badge ${x.status === "Dipinjam" ? "borrowed" : "returned"}">${x.status}</span></td>
        </tr>
    `).join("") || '<tr><td colspan="6" class="empty">Belum ada riwayat</td></tr>';

    document.getElementById("dashboardHistory").innerHTML = loans.slice(-5).reverse().map(x => `
        <tr>
            <td>${escapeHTML(x.peminjam)}</td>
            <td>${escapeHTML(x.nama)}</td>
            <td>${x.jumlah}</td>
            <td>${x.status}</td>
        </tr>
    `).join("") || '<tr><td colspan="4" class="empty">Belum ada transaksi</td></tr>';
}

function renderValue() {
    const total = items.reduce((s, x) => s + x.jumlah * x.harga, 0);
    const count = items.reduce((s, x) => s + x.jumlah, 0);

    document.getElementById("assetValue").textContent = rupiah(total);
    document.getElementById("assetCount").textContent = count;
    document.getElementById("averageValue").textContent = rupiah(count ? total / count : 0);

    document.getElementById("valueTable").innerHTML = items.map(x => {
        const value = x.jumlah * x.harga;

        return `
            <tr>
                <td>${escapeHTML(x.nama)}</td>
                <td>${x.jumlah}</td>
                <td>${rupiah(x.harga)}</td>
                <td>${rupiah(value)}</td>
                <td>${total ? (value / total * 100).toFixed(1) : 0}%</td>
            </tr>
        `;
    }).join("") || '<tr><td colspan="5" class="empty">Belum ada data aset</td></tr>';

    const best = items.slice().sort((a, b) =>
        b.jumlah * b.harga - a.jumlah * a.harga
    )[0];

    document.getElementById("bestItem").textContent =
        best ? best.nama + " — " + rupiah(best.jumlah * best.harga) : "Belum ada data barang.";
}

function refresh() {
    document.getElementById("totalJenis").textContent = items.length;

    document.getElementById("totalStok").textContent =
        items.reduce((s, x) => s + x.jumlah, 0) +
        loans.filter(x => x.status === "Dipinjam").reduce((s, x) => s + x.jumlah, 0);

    document.getElementById("totalPinjam").textContent =
        loans.filter(x => x.status === "Dipinjam").length;

    document.getElementById("totalNilai").textContent =
        rupiah(items.reduce((s, x) => s + x.jumlah * x.harga, 0));

    renderItems();
    renderOptions();
    renderLoans();
    renderHistory();
    renderValue();
}

refresh();
