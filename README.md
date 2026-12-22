# Sacket — Sistem Informasi Pemesanan Tiket Online (Next.js Fullstack)

Aplikasi **Sacket** (*Rancangan Aplikasi Sistem Informasi Pemesanan Tiket Online*) yang dibangun dengan **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **Prisma ORM**, dan **PostgreSQL (Neon)** — siap deploy gratis ke **Vercel**.

- **URL Demo Live**: https://sacket-next-js.vercel.app
- **File SQL Database**: [`database/sacket.sql`](database/sacket.sql)

## Fitur Utama & Ketentuan UAS

1. **Minimal 3 Role & Pengelolaan RBAC Dinamis (`/admin/rbac` & `/admin/users`)**:
   - `admin` (Administrator)
   - `scanner` (Petugas Gate QR Scanner)
   - `user` (Pembeli / Customer)
   - Mendukung pembuatan Role kustom baru dan pengaturan matriks 10 Permission secara real-time.
2. **Minimal 3 CRUD pada 3+ Fitur**:
   - **CRUD Event Konser** (`/admin/events`)
   - **CRUD Kategori Tiket & Stok** (`/admin/categories`)
   - **CRUD Kode Promo** (`/admin/promos`)
   - **CRUD Pengguna & Assignment Role** (`/admin/users`)
   - **CRUD Role & Permission Matrix RBAC** (`/admin/rbac`)
   - **Manajemen Transaksi & Pembatalan Order** (`/admin/orders`, `/my-tickets`)
3. **E-Ticket QR Code & PDF + Scanner Gate**:
   - Pembeli dapat mengunduh E-Ticket PDF dengan QR Code unik (`qrcode` + `jspdf`).
   - Petugas `scanner` & `admin` memverifikasi tiket via kamera QR (`html5-qrcode`) atau input kode unik di `/scanner`.
4. **Dual-Mode Payment Gateway (Built-in Simulator + Midtrans Snap)**:
   - Tersedia **Built-in Payment Simulator** (QRIS / Virtual Account / E-Wallet) secara default agar demo berjalan 100% lancar.
   - Mendukung integrasi **Midtrans Snap** & Webhook (`/api/midtrans/webhook`).

## Akun Demo

| Role | Email | Password |
| :--- | :--- | :--- |
| Administrator (`admin`) | `admin@sacket.test` | `password123` |
| Petugas Scanner (`scanner`) | `scanner@sacket.test` | `password123` |
| Pembeli (`user`) | `user@sacket.test` | `password123` |

## Cara Setup & Instalasi Lokal

### Prasyarat
- **Node.js** versi `20+` (disarankan LTS) & `npm`
- **PostgreSQL** versi `15+` (lokal) **atau** database cloud PostgreSQL gratis di **Neon** (`https://neon.tech`)

### Langkah Instalasi
1. Ekstrak file source code proyek, lalu install dependensi (sekaligus menjalankan `prisma generate` via `postinstall`):
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
   *(Di Windows PowerShell dapat menggunakan `Copy-Item .env.example .env`)*
3. Sesuaikan isi `.env`:
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/sacket?schema=public"
   AUTH_SECRET="rahasia-jwt-acak-minimal-32-karakter"
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   ```
   - Jika menggunakan **Neon**, gunakan connection string dengan `?sslmode=require`.
   - Variabel `MIDTRANS_*` bersifat **opsional** — jika dibiarkan kosong (`""`), aplikasi otomatis menggunakan **Built-in Payment Simulator**.
4. Inisialisasi tabel & data awal (pilih salah satu opsi):
   - **Opsi A — via Prisma CLI (Direkomendasikan)**:
     ```bash
     npx prisma db push
     npx prisma db seed
     ```
   - **Opsi B — Import SQL Manual (`database/sacket.sql`)**:
     Import file [`database/sacket.sql`](database/sacket.sql) ke database PostgreSQL tujuan melalui **pgAdmin / DBeaver** atau terminal:
     ```bash
     psql -U postgres -d sacket -f database/sacket.sql
     ```
5. Jalankan aplikasi:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser (atau gunakan `npm run build && npm start` untuk mode produksi).

## Cara Mengaktifkan Midtrans Snap (Opsional)

Daftar/login ke [Midtrans Dashboard Sandbox](https://dashboard.sandbox.midtrans.com/), masuk ke menu **Settings → Access Keys**, lalu tambahkan variabel berikut di `.env` (atau Environment Variables Vercel):
```env
MIDTRANS_MERCHANT_ID="Gxxxxxxxxx"
MIDTRANS_SERVER_KEY="SB-Mid-server-xxxxxxxx"
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY="SB-Mid-client-xxxxxxxx"
MIDTRANS_IS_PRODUCTION="false"
```
Lalu atur **Notification URL** di Midtrans Dashboard ke:
`https://<domain-vercel-anda>.vercel.app/api/midtrans/webhook`
