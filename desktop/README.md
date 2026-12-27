# Sailora Desktop

Aplikasi desktop operasional penyewaan kapal, dibuat menggunakan JavaScript dan Electron.

## Fitur

- Melihat penyewaan berstatus **Sedang Disewa**, termasuk nama kapal, pelanggan, nomor HP, dan tanggal penyewaan/pengembalian.
- Mengubah status operasional kapal menjadi **Tidak Tersedia** atau **Perbaikan**.
- Menambahkan atau memperbarui catatan kerusakan dan maintenance kapal.
- Menggunakan REST API yang sama dengan aplikasi Web dan Mobile.

## Menjalankan aplikasi

1. Pastikan API Node.js aktif. Dari folder `server`, jalankan `npm install` (jika belum) lalu `npm start`.
2. Dari folder `desktop`, jalankan `npm install` (sekali saja).
3. Jalankan aplikasi dengan `npm start`.
4. Alamat API awal adalah `http://localhost:3000/api`. Ubah dari bagian **Koneksi REST API** jika server berjalan di alamat lain.

Perubahan status dan catatan disimpan melalui `PUT /api/kapal/:id`. Daftar penyewaan aktif dan armada dibaca dari `GET /api/penyewaan` dan `GET /api/kapal`.
