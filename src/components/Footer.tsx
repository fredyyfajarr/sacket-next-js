import Link from "next/link";
import { Ticket } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-white font-bold text-lg">
              <Ticket className="w-5 h-5 text-indigo-400" />
              Sacket — Sistem Informasi Pemesanan Tiket Online
            </div>
            <p className="text-sm text-slate-400 mt-1">
              Dibangun dengan Next.js Fullstack, Prisma ORM, PostgreSQL (Neon),
              E-Ticket QR Code & Dynamic RBAC.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/" className="hover:text-white transition-colors">
              Event Konser
            </Link>
            <Link href="/my-tickets" className="hover:text-white transition-colors">
              Tiket Saya
            </Link>
            <Link href="/scanner" className="hover:text-white transition-colors">
              Scanner Gate
            </Link>
            <Link href="/admin" className="hover:text-white transition-colors">
              Admin RBAC
            </Link>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-slate-800 text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2">
          <span>© 2026 Sacket Ticketing. UAS Pemrograman Web 2 — Fredy Fajar Adi Putra (07TPLP005).</span>
          <span>Powered by Next.js + Vercel + Neon PostgreSQL</span>
        </div>
      </div>
    </footer>
  );
}
