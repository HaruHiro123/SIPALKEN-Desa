from flask import Flask, request, jsonify
from flask_cors import CORS
from db import get_connection
from datetime import datetime

app = Flask(__name__)
CORS(app)

# ==========================================
# 1. OTENTIKASI & REGISTRASI
# ==========================================

@app.route("/login", methods=["POST"])
def login():
    data = request.json
    role = data.get("role")
    username = data.get("username")
    password = data.get("password")
    
    db = get_connection()
    cur = db.cursor(dictionary=True)

    if role == "warga":
        cur.execute("SELECT * FROM warga WHERE nama=%s AND password=%s", (username, password))
    else:
        cur.execute("SELECT * FROM petugas WHERE username=%s AND password=%s", (username, password))
    
    user = cur.fetchone()
    db.close()
    
    if not user: 
        return jsonify({"success": False, "message": "Kredensial salah"}), 401
    return jsonify({"success": True, "user": user})

@app.route("/register_warga", methods=["POST"])
def register_warga():
    data = request.json
    db = get_connection()
    cur = db.cursor()
    try:
        placeholder_nik = f"REG_{datetime.now().strftime('%H%M%S')}"
        cur.execute("INSERT INTO warga (nama, nik, password) VALUES (%s, %s, %s)", 
                    (data["nama"], placeholder_nik, data["password"]))
        db.commit()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 400
    finally: db.close()

# ==========================================
# 2. FITUR WARGA (PROFIL & LAPORAN)
# ==========================================

@app.route("/warga/update_profil", methods=["PUT"])
def update_profil():
    data = request.json
    db = get_connection()
    cur = db.cursor()
    try:
        cur.execute("UPDATE warga SET nik=%s, no_telepon=%s, alamat=%s WHERE id_warga=%s", 
                    (data['nik'], data['no_telepon'], data['alamat'], data['id_warga']))
        db.commit()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally: db.close()

@app.route("/laporan", methods=["GET", "POST"])
def manage_laporan():
    db = get_connection()
    cur = db.cursor(dictionary=True)
    
    if request.method == "GET":
        cur.execute("""
            SELECT l.*, w.nama AS warga, 
                   b.estimasi_biaya, b.realisasi_biaya, b.selisih,
                   d.foto_sesudah,
                   p.catatan_penugasan
            FROM laporan_kerusakan l
            JOIN warga w ON l.id_warga = w.id_warga
            LEFT JOIN biaya_penanganan b ON l.id_laporan = b.id_laporan
            LEFT JOIN dokumentasi_perbaikan d ON l.id_laporan = d.id_laporan
            LEFT JOIN penugasan p ON l.id_laporan = p.id_laporan
            ORDER BY l.id_laporan DESC
        """)
        res = cur.fetchall()
        db.close()
        return jsonify(res)

    if request.method == "POST":
        data = request.json
        try:
            cur.execute("""
                INSERT INTO laporan_kerusakan (id_warga, id_kategori, id_lokasi, tanggal_lapor, deskripsi, foto_awal, status)
                VALUES (%s, %s, %s, NOW(), %s, %s, 'Menunggu Verifikasi')
            """, (data["id_warga"], data["id_kategori"], data["id_lokasi"], data["deskripsi"], data.get("foto_awal", "")))
            db.commit()
            return jsonify({"success": True})
        except Exception as e:
            return jsonify({"success": False, "error": str(e)}), 500
        finally: db.close()

# ==========================================
# 3. FITUR ADMIN (VERIFIKASI, DANA, TUGAS)
# ==========================================

@app.route("/verifikasi_admin", methods=["POST"])
def verifikasi():
    data = request.json
    db = get_connection()
    cur = db.cursor()
    try:
        cur.execute("START TRANSACTION")
        cur.execute("UPDATE laporan_kerusakan SET status='Terverifikasi', tanggal_verifikasi=NOW() WHERE id_laporan=%s", (data["id_laporan"],))
        
        cur.execute("SELECT tarif_estimasi FROM tarif_kerusakan WHERE id_tarif=%s", (data["id_tarif"],))
        estimasi_row = cur.fetchone()
        estimasi = estimasi_row[0] if estimasi_row else 0
        
        cur.execute("INSERT INTO biaya_penanganan (id_laporan, id_tarif, estimasi_biaya) VALUES (%s, %s, %s)", 
                    (data["id_laporan"], data["id_tarif"], estimasi))
        db.commit()
        return jsonify({"success": True})
    except Exception as e:
        db.rollback()
        return jsonify({"success": False, "error": str(e)}), 500
    finally: db.close()

@app.route("/admin/tambah_dana", methods=["PUT"])
def tambah_dana():
    data = request.json
    db = get_connection()
    cur = db.cursor()
    try:
        cur.execute("START TRANSACTION")
        cur.execute("UPDATE biaya_penanganan SET estimasi_biaya = estimasi_biaya + %s WHERE id_laporan = %s", 
                    (data['jumlah'], data['id_laporan']))
        db.commit()
        return jsonify({"success": True})
    except Exception as e:
        db.rollback()
        return jsonify({"success": False, "error": str(e)}), 500
    finally: db.close()

@app.route("/penugasan", methods=["POST"])
def penugasan():
    data = request.json
    db = get_connection()
    cur = db.cursor()
    try:
        cur.execute("INSERT INTO penugasan (id_laporan, id_petugas, tanggal_mulai) VALUES (%s, %s, NOW())", 
                    (data["id_laporan"], data["id_petugas"]))
        db.commit()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 400
    finally: db.close()

# ==========================================
# 4. FITUR PETUGAS (BANTUAN & SELESAI)
# ==========================================

@app.route("/petugas/minta_bantuan", methods=["POST"])
def minta_bantuan():
    data = request.json
    db = get_connection()
    cur = db.cursor()
    try:
        id_laporan = data.get('id_laporan')
        tipe = data.get('tipe_bantuan')
        detail = data.get('detail')
        pesan_bantuan = f" | REQ BANTUAN [{tipe}]: {detail}"

        cur.execute("""
            UPDATE penugasan 
            SET catatan_penugasan = CONCAT(IFNULL(catatan_penugasan,''), %s) 
            WHERE id_laporan = %s
        """, (pesan_bantuan, id_laporan))
        
        db.commit()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally: db.close()

@app.route("/selesaikan_tugas", methods=["PUT"])
def selesaikan():
    data = request.json
    db = get_connection()
    cur = db.cursor()
    try:
        cur.execute("START TRANSACTION")
        cur.execute("UPDATE laporan_kerusakan SET status='Selesai' WHERE id_laporan=%s", (data["id_laporan"],))
        
        cur.execute("""
            INSERT INTO dokumentasi_perbaikan (id_laporan, id_petugas, tanggal_selesai, catatan_selesai, foto_sesudah) 
            VALUES (%s, %s, NOW(), %s, %s)
        """, (data["id_laporan"], data["id_petugas"], data["catatan_selesai"], data.get("foto_sesudah", "")))
        
        cur.execute("UPDATE biaya_penanganan SET realisasi_biaya=%s, tanggal_persetujuan=NOW() WHERE id_laporan=%s", 
                    (data["realisasi_biaya"], data["id_laporan"]))
        
        db.commit()
        return jsonify({"success": True})
    except Exception as e:
        db.rollback()
        return jsonify({"success": False, "error": str(e)}), 500
    finally: db.close()

# ==========================================
# 5. AUDIT & MONITORING
# ==========================================

@app.route("/admin/audit_biaya", methods=["GET"])
def audit():
    db = get_connection()
    cur = db.cursor(dictionary=True)
    cur.execute("""
        SELECT l.id_laporan, w.nama as pelapor, b.estimasi_biaya, b.realisasi_biaya, b.selisih,
        d.foto_sesudah, d.catatan_selesai,
        CASE 
            WHEN b.selisih < 0 THEN 'EFISIEN' 
            WHEN b.selisih > 0 THEN 'DEFISIT' 
            ELSE 'SESUAI ANGGARAN' 
        END as status_kinerja
        FROM laporan_kerusakan l
        JOIN warga w ON l.id_warga = w.id_warga
        JOIN biaya_penanganan b ON l.id_laporan = b.id_laporan
        LEFT JOIN dokumentasi_perbaikan d ON l.id_laporan = d.id_laporan
        WHERE l.status = 'Selesai'
    """)
    res = cur.fetchall()
    db.close()
    return jsonify(res)

# ==========================================
# TAMBAHAN: STATISTIK PERFORMA
# ==========================================

@app.route("/admin/statistik_waktu", methods=["GET"])
def statistik_waktu():
    db = get_connection()
    cur = db.cursor(dictionary=True)
    try:
        # Query: Menghitung selisih jam antara Lapor s/d Selesai
        query = """
            SELECT 
                k.nama_kategori,
                COUNT(l.id_laporan) as jumlah_laporan,
                CAST(AVG(TIMESTAMPDIFF(HOUR, l.tanggal_lapor, d.tanggal_selesai)) AS DECIMAL(10,1)) as rata_rata_jam
            FROM laporan_kerusakan l
            JOIN kategori_kerusakan k ON l.id_kategori = k.id_kategori
            JOIN dokumentasi_perbaikan d ON l.id_laporan = d.id_laporan
            WHERE l.status = 'Selesai'
            GROUP BY k.id_kategori, k.nama_kategori
        """
        cur.execute(query)
        res = cur.fetchall()
        return jsonify(res)
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        db.close()

# ==========================================
# 6. FITUR CRUD LAPORAN
# ==========================================

@app.route("/laporan/hapus/<int:id_laporan>", methods=["DELETE"])
def hapus_laporan(id_laporan):
    db = get_connection()
    cur = db.cursor()
    try:
        cur.execute("DELETE FROM biaya_penanganan WHERE id_laporan=%s", (id_laporan,))
        cur.execute("DELETE FROM penugasan WHERE id_laporan=%s", (id_laporan,))
        cur.execute("DELETE FROM dokumentasi_perbaikan WHERE id_laporan=%s", (id_laporan,))
        cur.execute("DELETE FROM laporan_kerusakan WHERE id_laporan=%s", (id_laporan,))
        db.commit()
        return jsonify({"success": True})
    except Exception as e:
        db.rollback()
        return jsonify({"success": False, "message": str(e)}), 500
    finally: db.close()

@app.route("/laporan/update", methods=["PUT"])
def update_laporan():
    data = request.json
    db = get_connection()
    cur = db.cursor()
    try:
        cur.execute("""
            UPDATE laporan_kerusakan 
            SET deskripsi=%s, id_kategori=%s, id_lokasi=%s 
            WHERE id_laporan=%s
        """, (data['deskripsi'], data['id_kategori'], data['id_lokasi'], data['id_laporan']))
        db.commit()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally: db.close()

# ==========================================
# 7. MANAJEMEN PETUGAS (CRUD ADMIN)
# ==========================================

@app.route("/admin/petugas", methods=["GET", "POST", "PUT"])
def kelola_petugas():
    db = get_connection()
    cur = db.cursor(dictionary=True)
    
    try:
        # 1. GET: Ambil Semua Data
        if request.method == "GET":
            cur.execute("SELECT * FROM petugas ORDER BY id_petugas DESC")
            res = cur.fetchall()
            return jsonify(res)

        # 2. POST: Tambah Petugas Baru
        elif request.method == "POST":
            data = request.json
            print("DATA MASUK:", data) # Debugging

            cur.execute("SELECT * FROM petugas WHERE username = %s", (data.get('username'),))
            if cur.fetchone():
                return jsonify({"success": False, "message": "Username sudah dipakai!"}), 400
            
            # INSERT dengan kolom ROLE (Wajib)
            cur.execute("""
                INSERT INTO petugas (nama, no_telepon, jabatan, username, password, role) 
                VALUES (%s, %s, %s, %s, %s, 'Petugas Lapangan')
            """, (
                data.get('nama'), 
                data.get('no_telepon'), 
                data.get('jabatan'), 
                data.get('username'), 
                data.get('password')
            ))
            
            db.commit()
            return jsonify({"success": True})

        # 3. PUT: Edit Data Petugas
        elif request.method == "PUT":
            data = request.json
            if not data.get('password'):
                cur.execute("""
                    UPDATE petugas 
                    SET nama=%s, no_telepon=%s, jabatan=%s, username=%s 
                    WHERE id_petugas=%s
                """, (
                    data.get('nama'), 
                    data.get('no_telepon'), 
                    data.get('jabatan'), 
                    data.get('username'), 
                    data.get('id_petugas')
                ))
            else:
                cur.execute("""
                    UPDATE petugas 
                    SET nama=%s, no_telepon=%s, jabatan=%s, username=%s, password=%s 
                    WHERE id_petugas=%s
                """, (
                    data.get('nama'), 
                    data.get('no_telepon'), 
                    data.get('jabatan'), 
                    data.get('username'), 
                    data.get('password'), 
                    data.get('id_petugas')
                ))
            
            db.commit()
            return jsonify({"success": True})

    except Exception as e:
        print("ERROR:", str(e))
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        db.close()

@app.route("/admin/petugas/<int:id>", methods=["DELETE"])
def hapus_petugas(id):
    db = get_connection()
    cur = db.cursor()
    try:
        cur.execute("DELETE FROM penugasan WHERE id_petugas=%s", (id,))
        cur.execute("DELETE FROM dokumentasi_perbaikan WHERE id_petugas=%s", (id,))
        cur.execute("DELETE FROM petugas WHERE id_petugas=%s", (id,))
        db.commit()
        return jsonify({"success": True})
    except Exception as e:
        db.rollback()
        return jsonify({"success": False, "message": str(e)}), 500
    finally: db.close()

# ==========================================
# 8. START SERVER (WAJIB DI PALING BAWAH)
# ==========================================
if __name__ == "__main__":
    app.run(port=5000, debug=True)