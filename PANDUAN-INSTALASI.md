# Panduan Instalasi - Ruang Aman Siswa (Backend GAS + Frontend GitHub Pages)

## A. Backend (Google Apps Script)
Data lama di Google Sheets tetap dipakai. Tidak perlu setup ulang.

1. Buka proyek Apps Script yang lama.
2. Hapus seluruh isi Code.gs, paste isi Code.gs yang baru, lalu Simpan.
3. File Index.html di proyek Apps Script sudah tidak dipakai. Boleh dihapus (tidak wajib).
4. Deploy > Kelola deployment > ikon pensil (Edit) > Versi: **Versi baru** > Deploy.
   Pastikan: Jalankan sebagai **Saya**, Yang memiliki akses **Siapa saja**.
5. Salin **URL Aplikasi Web** (berakhiran /exec).
6. Tes: buka URL /exec di browser. Harus muncul teks JSON: {"ok":true,"data":{"aplikasi":"Ruang Aman Siswa API","status":"aktif"}}

Script Properties (Setelan Proyek > Properti skrip): WA_TOKEN tetap. **APP_URL** isi nanti dengan alamat GitHub Pages (langkah C).

## B. Frontend
1. Ekstrak ZIP frontend. Hasilnya satu folder yang langsung berisi index.html, css, dan js.
2. Buka js/config.js dengan Notepad. Isi: const GAS_URL = 'URL /exec tadi';
3. Simpan.

## C. Deploy ke GitHub Pages
Folder yang di-`git init` adalah **folder hasil ekstrak itu sendiri** (yang berisi index.html).
Cek dengan perintah `dir`: index.html harus terlihat.

1. Buat repository Public di github.com (jangan centang README).
2. Di folder tadi: git init, git add ., git commit -m "Upload pertama", git branch -M main,
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git, git push -u origin main
   (password = Personal Access Token, centang scope repo).
3. Settings > Pages > Deploy from branch > main / (root) > Save. Centang Enforce HTTPS.
4. Alamat situs: https://USERNAME.github.io/NAMA-REPO/
5. Kembali ke Apps Script: isi Script Property APP_URL dengan alamat situs itu (agar tautan di pesan WhatsApp benar).

## D. Tes
1. Buka alamat situs. Beranda tampil dan tidak ada tulisan "Mode Pratinjau".
2. Login Admin. Buat pengaduan uji dari halaman publik. Cek muncul di dashboard dan Sheets.
3. F12 > Console: tidak boleh ada error merah.

## Update
Setiap mengubah file frontend: git add . lalu git commit -m "pesan" lalu git push. Tunggu 1-2 menit, Ctrl+Shift+R.
Setiap mengubah Code.gs: Deploy > Kelola deployment > Edit > Versi baru (URL /exec tidak berubah).
