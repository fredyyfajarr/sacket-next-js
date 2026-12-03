import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission, PERMISSION_KEYS } from "@/lib/rbac";
import TicketScannerClient from "@/components/TicketScannerClient";

export const dynamic = "force-dynamic";

export default async function ScannerPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Least disclosure: return 404 when user lacks scanner.access permission
  if (!hasPermission(user, PERMISSION_KEYS.SCANNER_ACCESS)) {
    notFound();
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <p className="text-xs font-bold uppercase tracking-widest text-orange-600">
          Race Gate Check-In
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 mt-1">
          QR Ticket Scanner
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Verifikasi E-Ticket peserta. Pemindaian hanya diizinkan pada hari berlangsungnya event.
        </p>
      </div>

      <TicketScannerClient />
    </div>
  );
}
