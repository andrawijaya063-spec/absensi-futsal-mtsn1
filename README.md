# Website Absensi Seleksi Futsal MTsN 1 Murung Raya

## Isi paket
- `index.html`: website frontend responsif.
- `supabase/extra-security-and-recap.sql`: fungsi rekap agregat.
- `supabase/functions/admin-create-user/index.ts`: fungsi server untuk admin membuat akun peserta/pelatih dengan aman.
- `netlify.toml`: konfigurasi deploy Netlify.

## Penting sebelum dipakai
Ini adalah versi awal integrasi. Jangan mengumumkan website untuk penggunaan resmi sebelum seluruh langkah setup, pengujian akun, kebijakan keamanan, dan kamera QR selesai diuji.

## 1. Jalankan SQL rekap
Di Supabase > SQL Editor > New query, tempel dan jalankan isi `supabase/extra-security-and-recap.sql`.

## 2. Pasang Edge Function
Di Supabase Dashboard buka Edge Functions > Deploy a new function, buat nama `admin-create-user`, lalu isi kode dari `supabase/functions/admin-create-user/index.ts`.
Pastikan fungsi berjalan dengan JWT verification aktif. Jangan pernah menaruh service role key di frontend. Supabase menyediakan `SUPABASE_URL`, `SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY` sebagai environment secrets untuk Edge Functions.

## 3. Deploy ke Netlify
- Upload seluruh isi folder project ini ke repository GitHub.
- Di Netlify pilih Add new site > Import an existing project > GitHub.
- Pilih repository ini. Build command kosong; Publish directory `.`.
- Setelah deploy, buka URL Netlify. Website akan meminta Project URL dan Publishable Key Supabase saat pertama dibuka.

## 4. Login
- Admin: gunakan email dan password akun admin yang dibuat di Supabase Auth.
- Peserta: login memakai ID 8 digit dan password. ID dibuat otomatis saat admin membuat akun peserta.
- Pelatih: login memakai email dan password yang dibuat admin.

## 5. Batasan awal
- Frontend memakai Supabase JS dari CDN dan QR scanner dari CDN, sehingga koneksi internet dibutuhkan.
- Kamera biasanya memerlukan HTTPS; Netlify menyediakan HTTPS.
- Profil peserta hanya bisa dibaca oleh peserta itu sendiri, sedangkan pelatih/admin dapat membaca profil untuk pemindaian.
- Kehadiran hanya dapat dicatat oleh admin/pelatih.
- Uji RLS, pemindaian, login, dan rekap sebelum dipakai dalam seleksi sebenarnya.
