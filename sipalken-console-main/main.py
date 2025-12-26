from auth import login_warga, login_petugas
from warga_menu import menu_warga
from admin_menu import menu_admin
from petugas_menu import menu_petugas

def main():
    while True:
        print("\nSIPALKEN DESA - KEARIFAN LOKAL THK")
        print("1. Login Warga (NIK)")
        print("2. Login Petugas/Admin (Username)")
        print("0. Keluar")

        pilih = input("Pilih: ")
        if pilih == "1":
            user = login_warga()
            if user: menu_warga(user)
            else: print("Login Gagal.")
        elif pilih == "2":
            user = login_petugas()
            if user:
                if user['role'] == 'Admin Utama': menu_admin()
                else: menu_petugas(user)
            else: print("Login Gagal.")
        elif pilih == "0": break

if __name__ == "__main__":
    main()