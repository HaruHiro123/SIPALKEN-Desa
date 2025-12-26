const API = "http://localhost:5000";

// ==========================================
// 0. HELPER FUNCTIONS (TOAST & MODAL)
// ==========================================

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) { 
        const div = document.createElement('div'); 
        div.id = 'toast-container'; 
        document.body.appendChild(div); 
    }
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' 
        ? '<i class="fa-solid fa-circle-check" style="margin-right:8px"></i>' 
        : '<i class="fa-solid fa-circle-exclamation" style="margin-right:8px"></i>';
    
    toast.innerHTML = `<div>${icon} ${message}</div>`;
    document.getElementById('toast-container').appendChild(toast);
    
    setTimeout(() => { toast.remove(); }, 3500);
}

function showImage(src) {
    if (!src || src === 'null' || src === '') { 
        showToast("Tidak ada foto tersedia.", "error"); 
        return; 
    }
    const modal = document.getElementById('imageModal');
    const img = document.getElementById('imgInModal');
    img.src = src;
    modal.style.display = "flex";
}

function closeImageModal() {
    document.getElementById('imageModal').style.display = "none";
}

function tutupModal(idModal) {
    document.getElementById(idModal).style.display = 'none';
}

// ==========================================
// 1. OTENTIKASI & REGISTRASI
// ==========================================

function login() {
    const role = document.getElementById("role").value;
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    if (!username || !password) return showToast("Mohon isi semua field!", "error");

    fetch(API + "/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, username, password })
    })
    .then(res => res.ok ? res.json() : Promise.reject())
    .then(data => {
        localStorage.setItem("user", JSON.stringify(data.user));
        showToast("Login Berhasil! Mengalihkan...");
        setTimeout(() => {
            if (role === "admin") location.href = "admin.html";
            else if (role === "petugas") location.href = "petugas.html";
            else location.href = "warga.html";
        }, 1000);
    })
    .catch(() => showToast("Kredensial salah.", "error"));
}

function register() {
    const nama = document.getElementById("regNama").value;
    const password = document.getElementById("regPass").value;

    fetch(API + "/register_warga", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama, password })
    }).then(res => {
        if (res.ok) {
            showToast("Registrasi Berhasil! Silakan Login.");
            toggleReg();
        } else showToast("Nama sudah terdaftar.", "error");
    });
}

// ==========================================
// 2. FITUR WARGA
// ==========================================

function cekProfilWarga() {
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) return location.href = "index.html";
    document.getElementById("namaWarga").innerText = user.nama.toUpperCase();

    if (user.nik && user.nik.includes("REG")) {
        document.getElementById("formLapor").style.display = "none";
        document.getElementById("formProfil").style.display = "block";
    }
    loadRiwayatWarga();
}

function simpanProfil() {
    const user = JSON.parse(localStorage.getItem("user"));
    const data = {
        id_warga: user.id_warga,
        nik: document.getElementById("nikLengkap").value,
        no_telepon: document.getElementById("telpLengkap").value,
        alamat: document.getElementById("alamatLengkap").value
    };

    if (!data.nik || !data.no_telepon) return showToast("Data tidak lengkap!", "error");

    fetch(API + "/warga/update_profil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    }).then(res => {
        if (res.ok) {
            showToast("Profil diperbarui!");
            user.nik = data.nik;
            localStorage.setItem("user", JSON.stringify(user));
            setTimeout(() => location.reload(), 1000);
        }
    });
}

function handleKirimLaporan() {
    const fileInput = document.getElementById("fileFoto");
    if (fileInput.files.length > 0) {
        const reader = new FileReader();
        reader.readAsDataURL(fileInput.files[0]);
        reader.onload = function () {
            kirimLaporanWarga(reader.result);
        };
    } else {
        showToast("Wajib upload foto bukti!", "error");
    }
}

function kirimLaporanWarga(fotoBase64) {
    const user = JSON.parse(localStorage.getItem("user"));
    const data = {
        id_warga: user.id_warga,
        id_kategori: document.getElementById("kategori").value,
        id_lokasi: document.getElementById("id_lokasi").value,
        deskripsi: document.getElementById("deskripsi").value,
        foto_awal: fotoBase64
    };

    if (!data.deskripsi) return showToast("Deskripsi wajib diisi", "error");

    fetch(API + "/laporan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    }).then(res => {
        if (res.ok) {
            showToast("Laporan Terkirim!");
            setTimeout(() => location.reload(), 1500);
        } else showToast("Gagal kirim.", "error");
    });
}

function loadRiwayatWarga() {
    const user = JSON.parse(localStorage.getItem("user"));
    const area = document.getElementById("riwayatLaporan");
    if (!area) return;

    fetch(API + "/laporan").then(r => r.json()).then(data => {
        const myData = data.filter(l => l.warga === user.nama);
        if (myData.length === 0) { area.innerHTML = "<p style='text-align:center; color:#888;'>Belum ada laporan.</p>"; return; }
        
        area.innerHTML = myData.map(l => `
            <div style="border-bottom:1px solid #eee; padding:15px 0;">
                <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                    <b style="color:#374151"><i class="fa-solid fa-hashtag"></i> ${l.id_laporan}</b> 
                    <span class="badge" style="background:#f3f4f6; color:#4b5563">${l.status}</span>
                </div>
                <p style="color:#6b7280; margin:0;">${l.deskripsi}</p>
            </div>`).join("");
    });
}

// ==========================================
// 3. FITUR ADMIN (VERIFIKASI, DANA, TUGAS)
// ==========================================

// Di dalam file js/app.js

// 1. UPDATE fungsi loadAdmin()
function loadAdmin() {
    fetch(API + "/laporan").then(r => r.json()).then(data => {
        const list = document.getElementById("adminList");
        if (!list) return;

        // Cek apakah ada pesan masuk (untuk badge notifikasi)
        const adaPesan = data.some(l => l.catatan_penugasan && l.catatan_penugasan.includes("REQ BANTUAN"));
        if(document.getElementById('notifBadge')) {
            document.getElementById('notifBadge').style.display = adaPesan ? 'inline-block' : 'none';
        }

        // Simpan data global agar bisa dibaca modal pesan
        window.allLaporan = data; 

        list.innerHTML = data.map(l => {
            const color = l.status === 'Selesai' ? '#10b981' : (l.status === 'Terverifikasi' ? '#3b82f6' : '#f97316');
            
            // Cek apakah ada Foto Sesudah
            const btnFotoSesudah = l.foto_sesudah && l.foto_sesudah !== '' 
                ? `<button class="btn-success" onclick="showImage('${l.foto_sesudah}')" style="background:#059669;">
                     <i class="fa-solid fa-camera-retro"></i> Lihat Hasil
                   </button>` 
                : '';

            // Cek apakah ada Pesan Bantuan di kartu ini
            const alertPesan = l.catatan_penugasan && l.catatan_penugasan.includes("REQ BANTUAN")
                ? `<div style="background:#fff7ed; color:#c2410c; padding:10px; border-radius:6px; margin-top:10px; font-size:0.9rem; border:1px solid #ffedd5;">
                     <i class="fa-solid fa-bell"></i> <b>Pesan Petugas:</b> ${l.catatan_penugasan}
                   </div>`
                : '';

            return `
            <div class="card" style="border-left: 6px solid ${color};">
                <div style="display: flex; justify-content: space-between; margin-bottom: 15px;">
                    <div>
                        <b style="font-size:1.1rem; display:flex; align-items:center; gap:8px;">
                            <i class="fa-solid fa-user-circle" style="color:#64748b;"></i> ${l.warga}
                        </b>
                        <div style="font-size:0.85rem; color:#6b7280; margin-top:5px; margin-left:24px;">
                            <i class="fa-solid fa-location-dot"></i> Area ${l.id_lokasi == 1 ? 'Subak' : 'Non-Subak'}
                        </div>
                    </div>
                    <span class="badge" style="color:${color}; background:${color}15; height: fit-content; border: 1px solid ${color}30;">
                        ${l.status}
                    </span>
                </div>
                
                <p style="margin-bottom: 20px; color:#334155; background:#f8fafc; padding:15px; border-radius:8px;">${l.deskripsi}</p>
                
                ${alertPesan} ${l.status !== 'Menunggu Verifikasi' ? `
                <div style="background: #f1f5f9; padding: 15px; border-radius: 8px; margin: 20px 0; font-size:0.9rem; border: 1px solid #e2e8f0;">
                     <div style="font-weight:700; margin-bottom:10px; color:#475569; display:flex; justify-content:space-between;">
                        <span><i class="fa-solid fa-calculator"></i> Audit Anggaran</span>
                        ${l.status !== 'Selesai' ? 
                            `<button onclick="bukaModalDana(${l.id_laporan})" class="btn-secondary" style="padding:4px 10px; font-size:0.75rem;">
                                <i class="fa-solid fa-plus"></i> Tambah Dana
                            </button>` : ''}
                    </div>
                    <table style="width:100%">
                        <tr><td style="padding:4px 0; color:#64748b;">Estimasi</td><td align="right" style="font-family:monospace;">Rp ${Number(l.estimasi_biaya||0).toLocaleString()}</td></tr>
                        <tr><td style="padding:4px 0; color:#64748b;">Realisasi</td><td align="right" style="font-family:monospace;">Rp ${Number(l.realisasi_biaya||0).toLocaleString()}</td></tr>
                    </table>
                </div>` : ''}

                <div style="display: flex; gap: 12px; flex-wrap: wrap; margin-top: 20px; border-top: 1px solid #f1f5f9; padding-top: 20px;">
                    <button class="btn-secondary" onclick="showImage('${l.foto_awal}')">
                        <i class="fa-solid fa-image"></i> Foto Awal
                    </button>

                    ${btnFotoSesudah}
                    
                    ${l.status === 'Menunggu Verifikasi' ? `
                        <button onclick="bukaModalVerif(${l.id_laporan})">
                            <i class="fa-solid fa-check-circle"></i> Verifikasi
                        </button>` : ''}
                    
                    ${l.status === 'Terverifikasi' ? `
                        <button class="btn-success" onclick="bukaModalTugas(${l.id_laporan})">
                            <i class="fa-solid fa-hard-hat"></i> Tugaskan
                        </button>` : ''}
                </div>
            </div>`;
        }).join("");
    });
}

// 2. FUNGSI BARU: Buka Modal Pesan Masuk
function bukaModalPesan() {
    const modal = document.getElementById('modalPesan');
    const container = document.getElementById('listPesan');
    
    // Filter hanya laporan yang punya catatan 'REQ BANTUAN'
    const pesanList = window.allLaporan.filter(l => l.catatan_penugasan && l.catatan_penugasan.includes("REQ BANTUAN"));

    if (pesanList.length === 0) {
        container.innerHTML = "<p style='text-align:center; color:#94a3b8; padding:20px;'>Tidak ada pesan baru.</p>";
    } else {
        container.innerHTML = pesanList.map(p => `
            <div style="border-bottom:1px solid #e2e8f0; padding:15px 0;">
                <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                    <b style="color:#1e293b;">Tugas #${p.id_laporan}</b>
                    <span style="font-size:0.8rem; color:#64748b;">${p.warga}</span>
                </div>
                <div style="background:#fff7ed; padding:10px; border-radius:6px; color:#c2410c; border:1px solid #ffedd5;">
                    ${p.catatan_penugasan}
                </div>
                <div style="text-align:right; margin-top:8px;">
                    <button class="btn-secondary" style="padding:4px 10px; font-size:0.8rem;" onclick="tutupModal('modalPesan'); location.href='#adminList'">
                        Lihat Kartu
                    </button>
                </div>
            </div>
        `).join("");
    }
    
    modal.style.display = 'flex';
}

// --- LOGIKA MODAL VERIFIKASI ---
function bukaModalVerif(id) {
    document.getElementById('idLaporanVerif').value = id;
    document.getElementById('modalVerif').style.display = 'flex';
}

function submitVerifikasi() {
    const id = document.getElementById('idLaporanVerif').value;
    const tarif = document.getElementById('pilihanTarif').value;
    
    fetch(API + "/verifikasi_admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_laporan: id, id_tarif: tarif })
    }).then(res => {
        if (res.ok) {
            showToast("Laporan Terverifikasi!");
            setTimeout(() => location.reload(), 1000);
        } else {
            showToast("Gagal memverifikasi.", "error");
        }
    });
}

// --- LOGIKA MODAL TAMBAH DANA ---
function bukaModalDana(id) {
    document.getElementById('idLaporanDana').value = id;
    document.getElementById('inputDana').value = '';
    document.getElementById('modalDana').style.display = 'flex';
}

function submitDana() {
    const id = document.getElementById('idLaporanDana').value;
    const jumlah = document.getElementById('inputDana').value;

    if (!jumlah || jumlah <= 0) return showToast("Nominal tidak valid!", "error");

    fetch(API + "/admin/tambah_dana", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_laporan: id, jumlah: jumlah })
    }).then(res => {
        if (res.ok) {
            showToast("Dana Berhasil Ditambahkan!");
            setTimeout(() => location.reload(), 1000);
        } else {
            showToast("Gagal menambah dana.", "error");
        }
    });
}

// --- LOGIKA MODAL PENUGASAN ---
function bukaModalTugas(id) {
    document.getElementById('idLaporanTugas').value = id;
    document.getElementById('inputPetugas').value = ''; 
    document.getElementById('modalTugas').style.display = 'flex';
}

function submitPenugasan() {
    const id = document.getElementById('idLaporanTugas').value;
    const idPetugas = document.getElementById('inputPetugas').value;

    if (!idPetugas) return showToast("Masukkan ID Petugas!", "error");

    fetch(API + "/penugasan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_laporan: id, id_petugas: idPetugas })
    }).then(async res => {
        if (res.ok) {
            showToast("Petugas Ditugaskan!");
            setTimeout(() => location.reload(), 1000);
        } else {
            const d = await res.json();
            showToast(d.message || "Gagal menugaskan.", "error");
        }
    });
}

// ==========================================
// 4. FITUR PETUGAS
// ==========================================

function loadPetugas() {
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) return location.href = "index.html";
    document.getElementById("namaPetugas").innerText = user.nama.toUpperCase();

    fetch(API + "/laporan").then(r => r.json()).then(data => {
        const list = document.getElementById("petugasList");
        if (!list) return;
        
        const tasks = data.filter(l => l.status === 'Dalam Penanganan');
        if (tasks.length === 0) { 
            list.innerHTML = "<div class='card'><p style='text-align:center; color:#888;'>Tidak ada tugas aktif saat ini.</p></div>"; 
            return; 
        }

        list.innerHTML = tasks.map(l => `
            <div class="card" style="border-left: 6px solid #f59e0b;">
                <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
                    <div>
                        <b><i class="fa-solid fa-clipboard-list"></i> Tugas #${l.id_laporan}</b>
                        <div style="font-size:0.85rem; color:#6b7280; margin-top:5px;">
                            <i class="fa-solid fa-map-pin"></i> Lokasi: ${l.id_lokasi == 1 ? 'Area Subak' : 'Area Non-Subak'}
                        </div>
                    </div>
                </div>
                
                <p style="background:#fff7ed; padding:15px; border-radius:8px; color:#9a3412; border:1px solid #ffedd5;">
                    "${l.deskripsi}"
                </p>
                
                <div style="display:flex; gap:10px; margin-top:20px;">
                    <button class="btn-success" onclick="bukaModalSelesai(${l.id_laporan})">
                        <i class="fa-solid fa-check-double"></i> Selesaikan
                    </button>
                    <button class="btn-warning" onclick="bukaModalBantuan(${l.id_laporan})">
                        <i class="fa-solid fa-life-ring"></i> Minta Bantuan
                    </button>
                </div>
            </div>
        `).join("");
    });
}

// --- LOGIKA MODAL BANTUAN (DIPERBARUI) ---
function bukaModalBantuan(id) {
    document.getElementById('idLaporanBantuan').value = id;
    
    // Reset form saat dibuka
    document.getElementById('inputAlasan').value = ''; 
    const tipeSelect = document.getElementById('tipeBantuan');
    if(tipeSelect) tipeSelect.value = ""; // Reset dropdown jika ada

    document.getElementById('modalBantuan').style.display = 'flex';
}

function submitBantuan() {
    const id = document.getElementById('idLaporanBantuan').value;
    const detail = document.getElementById('inputAlasan').value;
    
    // --- TAMBAHAN BARU (Ambil tipe bantuan) ---
    const tipe = document.getElementById('tipeBantuan').value; 

    // Validasi Tipe
    if(!tipe || tipe === "") {
        showToast("Harap pilih jenis bantuan!", "error");
        return;
    }
    // ------------------------------------------

    if (!detail) {
        showToast("Detail kebutuhan wajib diisi!", "error");
        return;
    }

    // Debugging (Cek di Console Browser)
    console.log("Mengirim:", { id, tipe, detail });

    fetch(API + "/petugas/minta_bantuan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
            id_laporan: id, 
            tipe_bantuan: tipe,  // Kirim tipe ke backend
            detail: detail 
        })
    }).then(res => {
        if(res.ok) {
            showToast("Permintaan Terkirim ke Admin!");
            tutupModal('modalBantuan');
            setTimeout(() => location.reload(), 1500); 
        } else {
            showToast("Gagal mengirim.", "error");
        }
    });
}

// --- LOGIKA MODAL SELESAI ---
// --- LOGIKA MODAL SELESAI (UPDATE) ---

function bukaModalSelesai(id) {
    document.getElementById('idLaporanSelesai').value = id;
    document.getElementById('inputBiaya').value = '';
    document.getElementById('inputCatatan').value = '';
    
    // Reset File Input & Preview
    document.getElementById('fileBuktiSelesai').value = '';
    document.getElementById('previewSelesai').style.display = 'none';
    document.getElementById('previewSelesai').src = '';

    document.getElementById('modalSelesai').style.display = 'flex';
}

// Fungsi baru untuk preview gambar saat dipilih
function previewFileSelesai(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const img = document.getElementById('previewSelesai');
            img.src = e.target.result;
            img.style.display = 'block';
        }
        reader.readAsDataURL(input.files[0]);
    }
}

function submitSelesai() {
    const user = JSON.parse(localStorage.getItem("user"));
    const id = document.getElementById('idLaporanSelesai').value;
    const biaya = document.getElementById('inputBiaya').value;
    const catatan = document.getElementById('inputCatatan').value;
    const fileInput = document.getElementById('fileBuktiSelesai');

    if (!biaya || !catatan) return showToast("Lengkapi biaya dan catatan!", "error");
    
    // Validasi Foto Wajib Ada
    if (fileInput.files.length === 0) {
        return showToast("Wajib sertakan foto bukti perbaikan!", "error");
    }

    // Proses konversi file ke Base64 sebelum kirim
    const reader = new FileReader();
    reader.readAsDataURL(fileInput.files[0]);
    
    reader.onload = function () {
        const fotoBase64 = reader.result; // Hasil konversi gambar

        fetch(API + "/selesaikan_tugas", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                id_laporan: id, 
                id_petugas: user.id_petugas, 
                realisasi_biaya: biaya, 
                catatan_selesai: catatan,
                foto_sesudah: fotoBase64 // Kirim Foto
            })
        }).then(res => {
            if (res.ok) {
                showToast("Tugas Selesai & Laporan Terkirim!");
                setTimeout(() => location.reload(), 1500);
            } else {
                showToast("Gagal update data.", "error");
            }
        });
    };
    
    reader.onerror = function (error) {
        showToast("Gagal memproses gambar.", "error");
    };
}

// ==========================================
// 5. UTILITY
// ==========================================

function toggleReg() {
    const l = document.getElementById("loginSection");
    const r = document.getElementById("registerSection");
    const isHidden = l.style.display === "none";
    l.style.display = isHidden ? "block" : "none";
    r.style.display = isHidden ? "none" : "block";
}

function logout() {
    localStorage.clear();
    location.href = "index.html";
}

// ==========================================
// 6. FITUR EDIT & HAPUS (CRUD)
// ==========================================

// --- HAPUS LAPORAN ---
function hapusLaporan(id) {
    if(confirm("Apakah Anda yakin ingin menghapus data ini secara permanen?")) {
        fetch(API + "/laporan/hapus/" + id, {
            method: "DELETE"
        })
        .then(res => res.json())
        .then(data => {
            if(data.success) {
                showToast("Data berhasil dihapus!");
                // Refresh halaman sesuai role
                if(location.href.includes("admin.html")) loadAdmin();
                else loadRiwayatWarga(); // Jika dipakai di halaman warga
            } else {
                showToast("Gagal menghapus: " + data.message, "error");
            }
        });
    }
}

// --- EDIT LAPORAN ---
function bukaModalEdit(id, idKat, idLok, deskripsi) {
    document.getElementById("editIdLaporan").value = id;
    document.getElementById("editKategori").value = idKat;
    document.getElementById("editLokasi").value = idLok;
    document.getElementById("editDeskripsi").value = deskripsi;
    
    document.getElementById("modalEdit").style.display = "flex";
}

function submitEditLaporan() {
    const id = document.getElementById("editIdLaporan").value;
    const kategori = document.getElementById("editKategori").value;
    const lokasi = document.getElementById("editLokasi").value;
    const deskripsi = document.getElementById("editDeskripsi").value;

    fetch(API + "/laporan/update", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            id_laporan: id,
            id_kategori: kategori,
            id_lokasi: lokasi,
            deskripsi: deskripsi
        })
    })
    .then(res => res.json())
    .then(data => {
        if(data.success) {
            showToast("Data berhasil diperbarui!");
            tutupModal("modalEdit");
            if(location.href.includes("admin.html")) loadAdmin();
            else loadRiwayatWarga();
        } else {
            showToast("Gagal update: " + data.message, "error");
        }
    });
}

// ==========================================
// 8. LOGIKA PROFIL WARGA (UPDATE)
// ==========================================

function bukaEditProfilWarga() {
    const user = JSON.parse(localStorage.getItem("user"));
    
    // Isi form dengan data yang ada di LocalStorage
    document.getElementById("nikLengkap").value = user.nik || '';
    document.getElementById("telpLengkap").value = user.no_telepon || '';
    document.getElementById("alamatLengkap").value = user.alamat || '';
    
    // Tampilkan Form Profil (Sembunyikan Form Lapor sementara)
    document.getElementById("formLapor").style.display = "none";
    document.getElementById("formProfil").style.display = "block";
    
    // Scroll ke atas agar terlihat
    document.getElementById("formProfil").scrollIntoView({ behavior: 'smooth' });
    
    showToast("Silakan edit data Anda, lalu klik Simpan.", "success");
}


// ==========================================
// 9. LOGIKA MANAJEMEN PETUGAS (ADMIN) - FIXED
// ==========================================

// Switcher Menu (Perbaikan agar klik jalan)
function switchMenu(menu) {
    const viewLaporan = document.getElementById('viewLaporan');
    const viewPetugas = document.getElementById('viewPetugas');
    const menuLaporan = document.getElementById('menuLaporan');
    const menuPetugas = document.getElementById('menuPetugas');

    // Pastikan elemen ditemukan sebelum diubah style-nya
    if (!viewLaporan || !viewPetugas) return console.error("Elemen view tidak ditemukan!");

    if (menu === 'laporan') {
        viewLaporan.style.display = 'block';
        viewPetugas.style.display = 'none';
        menuLaporan.classList.add('active');
        menuPetugas.classList.remove('active');
        loadAdmin(); // Refresh data laporan
    } else if (menu === 'petugas') {
        viewLaporan.style.display = 'none';
        viewPetugas.style.display = 'block';
        menuLaporan.classList.remove('active');
        menuPetugas.classList.add('active');
        loadDataPetugas(); // Ambil data petugas
    }
}

// 1. READ: Ambil Data Petugas (Update Tampilan Tabel)
function loadDataPetugas() {
    fetch(API + "/admin/petugas")
        .then(res => res.json())
        .then(data => {
            const tbody = document.getElementById("listPetugasTable");
            tbody.innerHTML = "";
            
            data.forEach(p => {
                const tr = document.createElement("tr");
                tr.style.borderBottom = "1px solid #f1f5f9";
                tr.innerHTML = `
                    <td style="padding:15px; color:#64748b;">#${p.id_petugas}</td>
                    <td style="padding:15px;">
                        <div style="font-weight:600; color:#1e293b;">${p.nama}</div>
                        <div style="font-size:0.85rem; color:#64748b; background:#f1f5f9; display:inline-block; padding:2px 8px; border-radius:4px; margin-top:4px;">
                            ${p.jabatan || '-'}
                        </div>
                    </td>
                    <td style="padding:15px;">
                        <i class="fa-brands fa-whatsapp" style="color:#10b981;"></i> ${p.no_telepon || '-'}
                    </td>
                    <td style="padding:15px;">${p.username}</td>
                    <td style="padding:15px; text-align:center;">
                        <button onclick="editPetugas('${p.id_petugas}', '${p.nama}', '${p.username}', '${p.no_telepon || ''}', '${p.jabatan || ''}')" 
                                style="background:#eff6ff; color:#3b82f6; border:none; padding:8px; border-radius:6px; margin-right:5px; cursor:pointer;">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button onclick="hapusPetugas('${p.id_petugas}')" 
                                style="background:#fef2f2; color:#ef4444; border:none; padding:8px; border-radius:6px; cursor:pointer;">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        });
}

// 2. CREATE / UPDATE: Buka Modal & Simpan
function bukaModalPetugas() {
    // Reset Form untuk Mode Tambah
    document.getElementById("idPetugasEdit").value = "";
    document.getElementById("namaPetugasInput").value = "";
    document.getElementById("usernamePetugasInput").value = "";
    document.getElementById("passwordPetugasInput").value = "";
    
    // Reset Field Baru
    document.getElementById("telpPetugasInput").value = "";
    document.getElementById("jabatanPetugasInput").value = "Staff Lapangan"; // Default

    document.getElementById("judulModalPetugas").innerText = "Tambah Petugas Baru";
    document.getElementById("modalPetugas").style.display = "flex";
}

function editPetugas(id, nama, username, telp, jabatan) {
    // Isi Form untuk Mode Edit
    document.getElementById("idPetugasEdit").value = id;
    document.getElementById("namaPetugasInput").value = nama;
    document.getElementById("usernamePetugasInput").value = username;
    
    // Isi Field Baru
    document.getElementById("telpPetugasInput").value = telp;
    document.getElementById("jabatanPetugasInput").value = jabatan;
    
    document.getElementById("passwordPetugasInput").value = ""; // Password kosongkan
    document.getElementById("judulModalPetugas").innerText = "Edit Data Petugas";
    document.getElementById("modalPetugas").style.display = "flex";
}

function simpanPetugas() {
    const id = document.getElementById("idPetugasEdit").value;
    const nama = document.getElementById("namaPetugasInput").value;
    const username = document.getElementById("usernamePetugasInput").value;
    const password = document.getElementById("passwordPetugasInput").value;
    
    // Pastikan ID input ini benar-benar ada di HTML admin.html
    const telpEl = document.getElementById("telpPetugasInput");
    const jabEl = document.getElementById("jabatanPetugasInput");

    // Validasi elemen HTML ditemukan
    if (!telpEl || !jabEl) {
        alert("Error: Elemen input Telepon/Jabatan tidak ditemukan di HTML!");
        return;
    }

    const telp = telpEl.value;
    const jabatan = jabEl.value;

    if(!nama || !username) return showToast("Nama dan Username wajib diisi!", "error");

    // Jika mode TAMBAH (id kosong), password wajib diisi
    if(!id && !password) return showToast("Password wajib diisi untuk petugas baru!", "error");

    const method = id ? "PUT" : "POST";
    
    // Sesuaikan key JSON dengan yang diminta Python (no_telepon, jabatan)
    const bodyData = { 
        id_petugas: id, 
        nama: nama, 
        username: username, 
        password: password,
        no_telepon: telp, 
        jabatan: jabatan
    };

    console.log("Mengirim data:", bodyData); // Cek Console Browser (F12)

    fetch(API + "/admin/petugas", {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyData)
    })
    .then(res => {
        // Cek jika response bukan JSON (misal error HTML 500)
        if (!res.ok) {
            return res.text().then(text => { throw new Error(text) });
        }
        return res.json();
    })
    .then(data => {
        if(data.success) {
            showToast("Data Petugas Berhasil Disimpan!");
            tutupModal("modalPetugas");
            loadDataPetugas();
        } else {
            showToast(data.message || "Gagal menyimpan data", "error");
        }
    })
    .catch(err => {
        console.error("Fetch Error:", err);
        showToast("Terjadi kesalahan server: " + err.message, "error");
    });
}

// 3. DELETE: Hapus Petugas
function hapusPetugas(id) {
    if(confirm("Yakin ingin menghapus petugas ini?")) {
        fetch(API + "/admin/petugas/" + id, {
            method: "DELETE"
        })
        .then(res => res.json())
        .then(data => {
            if(data.success) {
                showToast("Petugas dihapus.");
                loadDataPetugas();
            } else {
                showToast("Gagal menghapus.", "error");
            }
        });
    }
}