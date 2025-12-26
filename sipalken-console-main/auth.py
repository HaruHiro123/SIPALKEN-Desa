from db import get_connection

def login_warga():
    print("\n--- LOGIN WARGA ---")
    nik = input("Masukkan NIK: ")
    password = input("Masukkan Password (demo: warga123): ")

    db = get_connection()
    cur = db.cursor(dictionary=True)
    # Mencari data warga berdasarkan NIK dan password [cite: 233, 238]
    cur.execute("SELECT * FROM Warga WHERE nik=%s AND password=%s", (nik, password))
    user = cur.fetchone()
    db.close()
    return user

def login_petugas():
    print("\n--- LOGIN PETUGAS / ADMIN ---")
    username = input("Masukkan Username: ")
    password = input("Masukkan Password: ")

    db = get_connection()
    cur = db.cursor(dictionary=True)
    # Mencari data petugas berdasarkan username, password, dan role [cite: 279-280, 283]
    cur.execute("SELECT * FROM Petugas WHERE username=%s AND password=%s", (username, password))
    user = cur.fetchone()
    db.close()
    return user