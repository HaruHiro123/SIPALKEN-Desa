from db import get_connection

def menu_petugas(user):
    while True:
        print(f"\n=== MENU PETUGAS: {user['nama']} ===")
        print("1. Lihat Tugas Aktif")
        print("2. Update Progress & Selesaikan Tugas (Update)")
        print("0. Logout")

        pilih = input("Pilih: ")
        if pilih == "1": lihat_tugas(user['id_petugas'])
        elif pilih == "2": selesaikan_tugas(user['id_petugas'])
        elif pilih == "0": break

def lihat_tugas(id_p):
    db = get_connection(); cur = db.cursor(dictionary=True)
    cur.execute("""
        SELECT p.id_laporan, l.deskripsi, l.status 
        FROM Penugasan p JOIN Laporan_Kerusakan l ON p.id_laporan = l.id_laporan 
        WHERE p.id_petugas=%s AND l.status='Dalam Penanganan'
    """, (id_p,))
    for r in cur.fetchall(): print(r)
    db.close()

def selesaikan_tugas(id_p):
    id_l = input("ID Laporan yang Selesai: ")
    biaya_real = input("Masukkan Realisasi Biaya Akhir: ")
    catatan = input("Catatan Selesai: ")
    
    db = get_connection(); cur = db.cursor()
    try:
        cur.execute("START TRANSACTION")
        cur.execute("UPDATE Laporan_Kerusakan SET status='Selesai' WHERE id_laporan=%s", (id_l,))
        cur.execute("INSERT INTO Dokumentasi_Perbaikan (id_laporan, id_petugas, tanggal_selesai, catatan_selesai) VALUES (%s, %s, NOW(), %s)", (id_l, id_p, catatan))
        cur.execute("UPDATE Biaya_Penanganan SET realisasi_biaya=%s, tanggal_persetujuan=NOW() WHERE id_laporan=%s", (biaya_real, id_l))
        db.commit()
        print("✅ Tugas selesai. Efisiensi biaya dihitung otomatis.")
    except Exception as e:
        db.rollback(); print(f"❌ Gagal: {e}")
    db.close()