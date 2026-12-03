import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import AdminSidebar from "@/components/AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (!canAccessAdminPanel(user)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-4 shadow-sm">
          <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900">
            403 — Akses Admin Ditolak (RBAC)
          </h1>
          <p className="text-sm text-slate-600">
            Akun Anda dengan role <strong>{user.role.label}</strong> tidak
            memiliki izin administratif untuk membuka Panel Admin.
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <AdminSidebar
          permissions={user.permissions}
          roleLabel={user.role.label}
        />
        <div className="flex-1 min-w-0 w-full">{children}</div>
      </div>
    </div>
  );
}
