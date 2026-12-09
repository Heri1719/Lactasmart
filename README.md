# LactaSmart AI Android + PostgreSQL

LactaSmart AI adalah prototipe aplikasi Android untuk ibu bekerja yang sedang menyusui. Aplikasi ini dibuat dari PRD dan mockup pada folder `stitch_lactasmart_ai_development_project`.

## Fitur

- Sistem akun server dengan daftar akun baru, masuk, JWT, dan keluar akun.
- Masuk/daftar dengan email-password atau akun Google.
- Akun, profil, serta aktivitas disimpan di PostgreSQL.
- Beranda harian dengan target sesi, jadwal berikutnya, dan saran untuk ibu.
- Catatan aktivitas untuk menyusui langsung, pumping, atau sesi yang terlewat.
- Catatan kendala seperti lupa, tidak ada ruang, pekerjaan, kelelahan, ASI terasa berkurang, dan nyeri.
- Edukasi menyusui singkat dengan bahasa praktis.
- Penilaian rasa percaya diri skala 1-4.
- Saran otomatis berbasis aturan sederhana dari target harian, kendala, dan rasa percaya diri.
- Pengingat lokal memakai `AlarmManager` dan notifikasi Android.

## Versi Web (lactasmart-ai.cloud)

Selain APK Android, LactaSmart AI kini punya versi web di folder `public/`. Server Express yang sama menyajikan halaman web di `/` dan API di `/api`, jadi akun dan catatan dari web dan Android tersimpan di database PostgreSQL yang sama.

Isi versi web:

- Halaman sambutan, daftar akun, dan masuk (email-password; tombol Google muncul otomatis bila `GOOGLE_WEB_CLIENT_ID` diisi).
- Beranda: target sesi hari ini, sesi berikutnya, saran untuk ibu, catat cepat, dan daftar catatan hari ini.
- Jadwal harian dengan tombol pasang pengingat di Google Calendar.
- Catat aktivitas: menyusui, pumping (dengan jumlah ASI), atau sesi terlewat beserta kendala dan rasa percaya diri 1-4.
- Edukasi menyusui dengan pencarian dan bacaan yang disarankan sesuai catatan.
- Profil, hapus catatan hari ini, dan keluar akun.

Menjalankan versi web di komputer:

```bash
npm install
DATABASE_URL=postgresql://localhost:55432/lactasmart JWT_SECRET=isi-rahasia-minimal-32-karakter-di-sini npm start
```

Lalu buka `http://localhost:3000`. Tabel database dibuat otomatis saat server menyala (matikan dengan `AUTO_MIGRATE=false`).

### Deploy ke Hostinger

1. Di hPanel, buka website `lactasmart-ai.cloud` > **Node.js** (atau **Deployments**), lalu sambungkan ke repo GitHub `Heri1719/Lactasmart`, branch `main`.
2. Build command: `npm install`. Start command: `npm start` (entry file `backend/src/server.js`). Node.js 20 atau lebih baru.
3. Isi environment variables:

```text
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
JWT_SECRET=rahasia-acak-minimal-32-karakter
GOOGLE_WEB_CLIENT_ID=opsional, Client ID Web dari Google Cloud
APP_TIMEZONE=Asia/Jakarta
```

4. Pakai database PostgreSQL khusus LactaSmart (misalnya Neon yang sama dengan API Vercel), jangan database MaternalCare AI.
5. Deploy ulang, lalu cek `https://lactasmart-ai.cloud/api/health`. Respons yang benar berisi `"status":"ok"`.
6. Bila memakai login Google, tambahkan `https://lactasmart-ai.cloud` ke **Authorized JavaScript origins** pada OAuth Client ID di Google Cloud Console.

## Aturan Pengguna Baru

1. Pengguna baru memilih **Buat Akun Baru** atau **Daftar dengan Google**.
2. Pengguna mengisi nama ibu, email, password, nama bayi, usia bayi, target sesi harian, dan status kerja.
3. Jika memakai Google, pengguna memilih akun Google lalu melengkapi data ibu dan bayi saat pertama kali masuk.
4. Email harus berformat benar dan belum pernah terdaftar.
5. Password minimal 6 karakter dan harus diketik ulang dengan benar jika memilih daftar manual.
6. Setelah daftar berhasil, aplikasi langsung masuk ke beranda dengan data awal kosong.
7. Untuk kunjungan berikutnya, pengguna masuk memakai email-password atau tombol **Masuk dengan Google**.
8. Akun dan catatan disimpan di PostgreSQL melalui backend REST API.

## Mengaktifkan Login Google

Login Google membutuhkan OAuth Client ID dari Google Cloud/Firebase.

1. Buat OAuth Client ID tipe **Web application** di Google Cloud Console.
2. Isi Client ID yang sama di dua tempat:

```properties
# /Users/herinurcahyanto/Documents/Lactasmart-AI/local.properties
googleWebClientId=CLIENT_ID_ANDA.apps.googleusercontent.com
```

```bash
# /Users/herinurcahyanto/Documents/Lactasmart-AI/backend/.env
GOOGLE_WEB_CLIENT_ID=CLIENT_ID_ANDA.apps.googleusercontent.com
```

3. Jalankan ulang migrasi dan backend:

```bash
cd /Users/herinurcahyanto/Documents/Lactasmart-AI/backend
npm run migrate
npm start
```

4. Build ulang APK setelah `googleWebClientId` diisi.

## Menjalankan Backend PostgreSQL

Backend berada di folder `backend/` dan memakai port API `3100`. PostgreSQL lokal untuk proyek ini memakai port `55432`.

```bash
cd /Users/herinurcahyanto/Documents/Lactasmart-AI
/opt/homebrew/opt/postgresql@18/bin/pg_ctl -D .postgres-data -l /tmp/lactasmart-postgres.log -o "-p 55432" start

cd backend
npm install
npm run migrate
npm start
```

Tes API:

```bash
curl http://127.0.0.1:3100/api/health
```

Respons yang benar:

```json
{"status":"ok","database":"postgresql"}
```

Untuk menghentikan PostgreSQL:

```bash
/opt/homebrew/opt/postgresql@18/bin/pg_ctl -D /Users/herinurcahyanto/Documents/Lactasmart-AI/.postgres-data stop
```

## Konfigurasi Server Android

Alamat backend tidak ditampilkan di layar aplikasi. Atur alamatnya di Android Studio melalui file:

```text
/Users/herinurcahyanto/Documents/Lactasmart-AI/local.properties
```

Tambahkan salah satu nilai berikut:

```properties
# Untuk emulator Android
apiBaseUrl=http://10.0.2.2:3100/api
```

```properties
# Untuk HP fisik
apiBaseUrl=http://IP_MAC:3100/api
```

Mac dan HP harus menggunakan Wi-Fi yang sama. Cari IP Mac dengan:

```bash
ipconfig getifaddr en0
```

## Hosting Gratis Backend

Untuk dipakai di smartphone lain tanpa harus satu Wi-Fi dengan Mac, backend perlu online. Rekomendasi:

- Database PostgreSQL: Neon free.
- Backend Node.js tanpa kartu: Vercel Hobby.
- Alternatif backend: Render free web service, tetapi beberapa akun diminta kartu untuk verifikasi.

### 1. Buat Database PostgreSQL di Neon

1. Buka `https://neon.com`.
2. Sign up atau login.
3. Buat project baru, misalnya `lactasmart`.
4. Pilih region terdekat.
5. Salin connection string PostgreSQL.

Formatnya biasanya seperti:

```text
postgresql://USER:PASSWORD@HOST.neon.tech/DBNAME?sslmode=require
```

### 2. Upload Project ke GitHub

Vercel paling mudah deploy dari GitHub. Upload folder project ini ke repository GitHub.

### 3. Deploy Backend di Vercel

1. Buka `https://vercel.com`.
2. Sign up atau login.
3. Pilih `Add New > Project`.
4. Hubungkan repository GitHub project ini.
5. Pada `Root Directory`, pilih:

```text
backend
```

6. Framework preset boleh `Other`.
7. Isi environment variable:

```text
DATABASE_URL=connection string dari Neon
GOOGLE_WEB_CLIENT_ID=Client ID Web dari Google Cloud
JWT_SECRET=rahasia-panjang-minimal-32-karakter
JWT_EXPIRES_IN=30d
```

8. Deploy.

### 4. Jalankan Migrasi Database Online

Setelah deploy berhasil, jalankan migrasi dari Mac dengan connection string Neon:

```bash
cd /Users/herinurcahyanto/Documents/Lactasmart-AI/backend
DATABASE_URL="postgresql://USER:PASSWORD@HOST.neon.tech/DBNAME?sslmode=require" npm run migrate
```

### 5. Pakai URL Vercel di Android

Setelah deploy, Vercel memberi URL seperti:

```text
https://lactasmart-ai-api.vercel.app
```

Buka `local.properties`, lalu ubah:

```properties
apiBaseUrl=https://lactasmart-ai-api.vercel.app/api
```

Build ulang APK:

```bash
cd /Users/herinurcahyanto/Documents/Lactasmart-AI
./gradlew assembleDebug --no-daemon
cp app/build/outputs/apk/debug/app-debug.apk LactaSmart-AI-install.apk
```

Install APK baru itu ke smartphone lain.

### Opsi Render Jika Bersedia Verifikasi Kartu

Jika memakai Render, deploy bisa memakai file `render.yaml` di root project. Setelah deploy, Render memberi URL seperti:

```text
https://lactasmart-api.onrender.com
```

Lalu ubah Android:

```properties
apiBaseUrl=https://lactasmart-api.onrender.com/api
```

## Menjalankan

1. Buka folder ini di Android Studio.
2. Biarkan Android Studio melakukan Gradle sync.
3. Jalankan target `app` di emulator atau perangkat Android.

Jika Gradle wrapper belum dibuat oleh Android Studio, pilih `File > Sync Project with Gradle Files`, atau jalankan build dari Android Studio setelah SDK Android tersedia.
