from db import get_connection

def menu_warga(user):
    while True:
        print(f"\n=== MENU WARGA: {user['nama']} ===")
        print("1. Buat Laporan Kerusakan (Create)")
        print("2. Lihat Riwayat Laporan (Read)")
        print("3. Batalkan Laporan (Delete - Jika belum diproses)")
        print("0. Logout")

        pilih = input("Pilih: ")
        if pilih == "1": buat_laporan(user['id_warga'])
        elif pilih == "2": lihat_laporan(user['id_warga'])
        elif pilih == "3": hapus_laporan(user['id_warga'])
        elif pilih == "0": break

def buat_laporan(id_warga):
    db = get_connection(); cur = db.cursor(dictionary=True)
    cur.execute("SELECT id_kategori, nama_kategori FROM Kategori_Kerusakan")
    for k in cur.fetchall(): print(f"[{k['id_kategori']}] {k['nama_kategori']}")
    id_kat = input("Pilih ID Kategori: ")
    
    cur.execute("SELECT id_lokasi, nama_lokasi FROM Lokasi")
    for l in cur.fetchall(): print(f"[{l['id_lokasi']}] {l['nama_lokasi']}")
    id_lok = input("Pilih ID Lokasi: ")
    
    desc = input("Deskripsi Kerusakan: ")
    cur.execute("INSERT INTO Laporan_Kerusakan (id_warga, id_kategori, id_lokasi, tanggal_lapor, deskripsi, status) VALUES (%s, %s, %s, NOW(), %s, 'Menunggu Verifikasi')", (id_warga, id_kat, id_lok, desc))
    db.commit(); db.close()
    print("✅ Laporan berhasil dikirim.")

def lihat_laporan(id_warga):
    db = get_connection(); cur = db.cursor(dictionary=True)
    cur.execute("SELECT id_laporan, status, deskripsi FROM Laporan_Kerusakan WHERE id_warga=%s", (id_warga,))
    for r in cur.fetchall(): print(r)
    db.close()

def hapus_laporan(id_warga):
    id_l = input("ID Laporan yang dibatalkan: ")
    db = get_connection(); cur = db.cursor()
    cur.execute("DELETE FROM Laporan_Kerusakan WHERE id_laporan=%s AND id_warga=%s AND status='Menunggu Verifikasi'", (id_l, id_warga))
    if cur.rowcount > 0: print("✅ Laporan dibatalkan.")
    else: print("❌ Gagal: Laporan tidak ditemukan atau sudah diproses.")
    db.commit(); db.close()