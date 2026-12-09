# Panduan Setup Aplikasi Kasir Mini — IN TANI

## 1. Menghubungkan Database Google Sheets (Multi-Device & .xlsx)
1. Buka [Google Sheets](https://sheets.google.com) dan buat spreadsheet baru, beri nama misalnya **`Database Kasir IN TANI`**.
2. Klik menu **Ekstensi (Extensions) → Apps Script**.
3. Hapus semua kode bawaan, lalu salin seluruh isi file `google-apps-script/Code.gs` dan tempel ke editor Apps Script.
4. Klik **Simpan** (ikon disket / `Ctrl+S`).
5. Klik **Terapkan (Deploy) → Deployment baru (New deployment)**.
6. Klik ikon roda gigi di samping *Pilih jenis* → pilih **Aplikasi web (Web app)**.
   - **Jalankan sebagai:** `Saya (Me)`
   - **Yang memiliki akses:** `Siapa saja (Anyone)`
7. Klik **Terapkan (Deploy)** → izinkan akses akun Google Anda → salin **URL Aplikasi Web** (akhiran `/exec`).
8. Buka aplikasi Kasir **IN TANI** → tab **Atur (Pengaturan)** → tempel URL tersebut di kolom **URL Web App Google Apps Script** → klik **Simpan Pengaturan**.
9. Selesai! 4 tab (`Produk`, `Transaksi`, `Detail_Transaksi`, `Pengaturan_Toko`) akan dibuat otomatis dan bisa diunduh kapan saja sebagai **Excel (`.xlsx`)** melalui menu *File → Download → Microsoft Excel (.xlsx)* atau langsung dari tombol **Unduh Database (.xlsx)** di dalam aplikasi.

---

## 2. Cara Cetak Struk Thermal 58mm via Bluetooth
- **HP Android:**
  1. Hubungkan HP ke printer thermal 58mm melalui Bluetooth.
  2. Install aplikasi jembatan cetak seperti **RawBT Print Service** (gratis di Play Store) dan aktifkan *Print Service*-nya di pengaturan HP.
  3. Di aplikasi kasir **IN TANI**, setelah transaksi selesai klik **Cetak 58mm** → pilih printer **RawBT** → cetak.
- **iPhone / iPad:**
  1. Pastikan printer thermal 58mm mendukung AirPrint atau aplikasi cetak Bluetooth pendamping (misal *Thermer* / *Bluetooth Print*).
  2. Klik **Cetak 58mm** dari aplikasi untuk membuka dialog cetak iOS dengan layout pas 58mm.

---

## 3. Deploy Online Gratis (Agar Bisa Dibuka Banyak HP)
- Push folder project ini ke GitHub, lalu hubungkan ke **Vercel** atau **Netlify** (Build command: `npm run build`, Output directory: `dist`).
- Opsional: tambahkan Environment Variable `VITE_GAS_API_URL` berisi URL Web App Google Apps Script agar setiap HP penjaga toko yang membuka link langsung terhubung ke Google Sheets tanpa perlu menempel URL manual.
