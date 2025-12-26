from db import get_connection

def menu_admin():
    while True:
        print("\n=== PANEL ADMIN UTAMA ===")
        print("1. Kelola Kategori Kerusakan (CRUD)")
        print("2. Kelola Tarif Kerusakan (CRUD)")
        print("3. Verifikasi Laporan & Input Anggaran")
        print("4. Buat Penugasan Petugas (Trigger Aktif)")
        print("0. Logout")

        pilih = input("Pilih: ")
        if pilih == "1": kelola_kategori()
        elif pilih == "2": kelola_tarif()
        elif pilih == "3": verifikasi_laporan()
        elif pilih == "4": buat_penugasan()
        elif pilih == "0": break

def verifikasi_laporan():
    db = get_connection()
    cur = db.cursor(dictionary=True)
    cur.execute("SELECT id_laporan, deskripsi FROM Laporan_Kerusakan WHERE status='Menunggu Verifikasi'")
    pending = cur.fetchall()
    
    if not pending:
        print("Tidak ada laporan baru."); return

    for p in pending: print(f"ID: {p['id_laporan']} | Deskripsi: {p['deskripsi']}")
    
    id_lap = input("ID Laporan yang diverifikasi: ")
    cur.execute("SELECT id_tarif, tingkat_kerusakan, tarif_estimasi FROM Tarif_Kerusakan")
    for t in cur.fetchall(): print(f"ID {t['id_tarif']}: {t['tingkat_kerusakan']} (Rp {t['tarif_estimasi']})")
    
    id_tarif = input("Pilih ID Tarif: ")
    catatan = input("Catatan Verifikasi: ")

    try:
        cur.execute("START TRANSACTION") # Eksplorasi Transaksi [cite: 395]
        cur.execute("UPDATE Laporan_Kerusakan SET status='Terverifikasi', tanggal_verifikasi=NOW(), catatan_verifikasi=%s WHERE id_laporan=%s", (catatan, id_lap))
        cur.execute("SELECT tarif_estimasi FROM Tarif_Kerusakan WHERE id_tarif=%s", (id_tarif,))
        tarif = cur.fetchone()['tarif_estimasi']
        cur.execute("INSERT INTO Biaya_Penanganan (id_laporan, id_tarif, estimasi_biaya) VALUES (%s, %s, %s)", (id_lap, id_tarif, tarif))
        db.commit()
        print("✅ Sukses: Laporan diverifikasi & anggaran dicatat.")
    except Exception as e:
        db.rollback()
        print(f"❌ Gagal: {e}")
    db.close()

def buat_penugasan():
    id_lap = input("ID Laporan (Harus 'Terverifikasi'): ")
    id_pet = input("ID Petugas Lapangan: ")
    db = get_connection()
    cur = db.cursor()
    try:
        # INSERT ini memicu TRIGGER before_penugasan_insert [cite: 419-422]
        cur.execute("INSERT INTO Penugasan (id_laporan, id_petugas, tanggal_mulai) VALUES (%s, %s, NOW())", (id_lap, id_pet))
        db.commit()
        print("✅ Penugasan Dibuat. Status Laporan otomatis 'Dalam Penanganan'.")
    except Exception as e:
        print(f"❌ Gagal: {e}")
    db.close()

def kelola_kategori():
    print("\n1. Tambah | 2. Lihat | 3. Hapus")
    opsi = input("Pilih: ")
    db = get_connection(); cur = db.cursor(dictionary=True)
    if opsi == "1":
        nama = input("Nama Kategori: ")
        desc = input("Deskripsi: ")
        cur.execute("INSERT INTO Kategori_Kerusakan (nama_kategori, deskripsi) VALUES (%s, %s)", (nama, desc))
    elif opsi == "2":
        cur.execute("SELECT * FROM Kategori_Kerusakan")
        for r in cur.fetchall(): print(r)
    elif opsi == "3":
        id_k = input("ID Kategori yang dihapus: ")
        cur.execute("DELETE FROM Kategori_Kerusakan WHERE id_kategori=%s", (id_k,))
    db.commit(); db.close()