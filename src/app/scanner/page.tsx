import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission, PERMISSION_KEYS } from "@/lib/rbac";
import TicketScannerClient from "@/components/TicketScannerClient";

export const dynamic = "force-dynamic";

export default async function ScannerPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (!hasPermission(user, PERMISSION_KEYS.SCANNER_ACCESS)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-4 shadow-sm">
          <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900">
            403 — Akses Ditolak (RBAC)
          </h1>
          <p className="text-sm text-slate-600">
            Role Anda (<strong>{user.role.label}</strong>) tidak memiliki izin{" "}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded">
              scanner.access
            </code>
            . Hubungi Administrator untuk mengatur hak akses melalui menu RBAC.
          </p>
          <Link
            href="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
          Gate Check-in System
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
          QR Ticket Scanner
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Pindai E-Ticket peserta atau masukkan kode unik untuk verifikasi pintu masuk.
        </p>
      </div>

      <TicketScannerClient />
    </div>
  );
}
