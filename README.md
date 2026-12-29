# AssetFlow — Aplikasi Manajemen Aset Inventaris Kantor

Aplikasi web & mobile-friendly untuk manajemen **Aset Inventaris Kantor**, dilengkapi QR Code Label, Scan QR via kamera, Preventive Maintenance (PM), Import/Export Excel & PDF satu halaman, Backup & Restore Database, serta siap dibungkus menjadi **Android APK** menggunakan Capacitor.

---

## Akun Demo Login

| Role | Email / Username | Password | Hak Akses |
|------|-----------------|----------|-----------|
| **Admin (GA/IT)** | `admin@kantor.id` / `admin` | `admin123` | Akses penuh (CRUD, PM, Import/Export, Cetak Label, Backup/Restore) |
| **User** | `user@kantor.id` / `user` | `user123` | Lihat daftar aset, Scan QR, Lapor Kerusakan, lihat riwayat |

---

## 1. Menjalankan di Mode Pengembangan (Dev)

```powershell
# Gunakan npm.cmd jika PowerShell memblokir npm.ps1
npm.cmd install
npm.cmd run dev
```

Akses melalui browser:
- PC Lokal: `http://localhost:5173`
- Perangkat LAN (HP / Laptop satu Wi-Fi): `http://192.168.4.7:5173`

---

## 2. Deploy Server Lokal (LAN Kantor: `http://192.168.4.7`)

Build versi produksi dan jalankan server static Node.js yang sudah dilengkapi **CORS untuk jaringan `192.168.4.x` dan aplikasi mobile Capacitor**:

```powershell
# 1. Build produksi (output di folder dist/)
npm.cmd run build

# 2. Jalankan server LAN (default port 80)
npm.cmd run start:lan
```

> Jika port `80` memerlukan hak Administrator atau sedang dipakai layanan lain, jalankan di port alternatif, misalnya `8080`:
> ```powershell
> $env:PORT=8080; npm.cmd run start:lan
> ```

Endpoint verifikasi server:
- Aplikasi: `http://192.168.4.7` (atau `http://192.168.4.7:8080`)
- Healthcheck: `http://192.168.4.7/api/health`

Pastikan Windows Firewall mengizinkan trafik masuk pada port `80` (atau port yang Anda pilih) untuk jaringan Private/Office.

---

## 3. Backup & Restore Database (Admin Only)

Masuk sebagai **Admin (GA/IT)** → menu **Backup & Restore**:
- **Download Backup (`.json`)**: Cadangan penuh untuk restore langsung di aplikasi.
- **Download Dump (`.sql`)**: File SQL `INSERT INTO` untuk arsip atau migrasi ke database PostgreSQL / MySQL / SQLite.
- **Restore Database**: Upload file `.json` hasil backup AssetFlow untuk memulihkan seluruh data aset, riwayat mutasi, dan checklist PM.

---

## 4. Build Android APK (Capacitor)

Konfigurasi Capacitor sudah disiapkan di `capacitor.config.ts` dan proyek Android di folder `android/`:
- Izin kamera (`android.permission.CAMERA`) sudah ditambahkan di `android/app/src/main/AndroidManifest.xml` untuk fitur **Scan QR Code**.
- `android:usesCleartextTraffic="true"` sudah aktif agar aplikasi Android dapat berkomunikasi dengan server HTTP lokal (`http://192.168.4.7`).

### Langkah Build APK

```powershell
# 1. Build web app terbaru dan sinkronkan ke proyek Android
npm.cmd run build
npx.cmd cap sync android

# 2a. Build melalui Android Studio (disarankan)
npx.cmd cap open android
# Di Android Studio: menu Build > Build Bundle(s) / APK(s) > Build APK(s)

# 2b. Atau build langsung via Gradle (jika Android SDK & JDK sudah terpasang)
cd android
.\gradlew.bat assembleDebug
```

File APK debug akan dihasilkan di:
`android\app\build\outputs\apk\debug\app-debug.apk`

> **Tips Live Server vs Offline Bundle:**
> Secara default APK memuat file hasil build (`dist/`) langsung dari dalam APK (cepat & bisa offline). Jika Anda ingin APK selalu memuat halaman live dari server kantor `http://192.168.4.7`, buka komentar baris `url: 'http://192.168.4.7'` di `capacitor.config.ts`, lalu jalankan ulang `npx.cmd cap sync android`.
