import Link from "next/link";
import { Ticket } from "lucide-react";
import type { CurrentUser } from "@/lib/auth";

export default function Footer({ user }: { user: CurrentUser | null }) {
  const perms = user?.permissions || [];
  const canScan = perms.includes("scanner.access");
  const canAccessAdmin = perms.some((p) =>
    [
      "dashboard.view",
      "events.manage",
      "categories.manage",
      "promos.manage",
      "orders.view_all",
      "users.manage",
      "rbac.manage",
    ].includes(p)
  );

  return (
    <footer className="bg-zinc-950 text-zinc-400 border-t border-zinc-800 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-white font-bold text-base tracking-tight">
              <Ticket className="w-5 h-5 text-orange-500" />
              Sacket — Sistem Informasi Pemesanan Tiket Online
            </div>
            <p className="text-sm text-zinc-400 mt-1">
              Platform pemesanan tiket konser dengan pembayaran cepat, E-Ticket QR Code, dan verifikasi gate hari-H.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-sm">
            <Link href="/" className="hover:text-white transition-colors">
              Event Konser
            </Link>
            {user && (
              <Link href="/my-tickets" className="hover:text-white transition-colors">
                Tiket Saya
              </Link>
            )}
            {canScan && (
              <Link href="/scanner" className="hover:text-white transition-colors">
                Scanner QR
              </Link>
            )}
            {canAccessAdmin && (
              <Link href="/admin" className="hover:text-white transition-colors">
                Admin Panel
              </Link>
            )}
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-zinc-800 text-xs text-zinc-500 flex flex-col sm:flex-row justify-between gap-2">
          <span>© 2026 Sacket. UAS Pemrograman Web 2 — Fredy Fajar Adi Putra (07TPLP005).</span>
          <span>Next.js Fullstack · PostgreSQL</span>
        </div>
      </div>
    </footer>
  );
}
