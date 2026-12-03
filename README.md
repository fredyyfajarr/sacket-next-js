# Sacket — Sistem Informasi Pemesanan Tiket Online (Next.js Fullstack)

Aplikasi **Sacket** (*Rancangan Aplikasi Sistem Informasi Pemesanan Tiket Online*) yang dibangun dengan **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **Prisma ORM**, dan **PostgreSQL (Neon)** — siap deploy gratis ke **Vercel**.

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

## Cara Setup Lokal & Deploy ke Vercel + Neon

1. Buat database gratis di **Neon** (`https://neon.tech`) dan salin Connection String PostgreSQL (`DATABASE_URL`).
2. Salin `.env.example` menjadi `.env` lalu isi `DATABASE_URL` dan `AUTH_SECRET`:
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@ep-xxx.aws.neon.tech/neondb?sslmode=require"
   AUTH_SECRET="rahasia-jwt-acak-minimal-32-karakter"
   ```
3. Push skema ke Neon & isi data awal:
   ```bash
   npx prisma db push
   npx prisma db seed
   ```
4. Jalankan lokal:
   ```bash
   npm run dev
   ```
5. **Cara Mengaktifkan Midtrans Snap (Opsional)**:
   Daftar/login ke [Midtrans Dashboard Sandbox](https://dashboard.sandbox.midtrans.com/), masuk ke menu **Settings → Access Keys**, lalu tambahkan di `.env` (dan Environment Variables Vercel):
   ```env
   MIDTRANS_MERCHANT_ID="Gxxxxxxxxx"
   MIDTRANS_SERVER_KEY="SB-Mid-server-xxxxxxxx"
   NEXT_PUBLIC_MIDTRANS_CLIENT_KEY="SB-Mid-client-xxxxxxxx"
   MIDTRANS_IS_PRODUCTION="false"
   ```
   Lalu atur **Notification URL** di Midtrans Dashboard ke:
   `https://<domain-vercel-anda>.vercel.app/api/midtrans/webhook`

6. **File SQL**:
   Skema lengkap & data seed tersedia di [`database/sacket.sql`](database/sacket.sql).
