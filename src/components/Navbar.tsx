"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Ticket,
  QrCode,
  ShieldCheck,
  LogOut,
  LogIn,
  UserPlus,
  Menu,
  X,
  Calendar,
} from "lucide-react";
import type { CurrentUser } from "@/lib/auth";

export default function Navbar({ user }: { user: CurrentUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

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

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
    setLoggingOut(false);
  }

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      active
        ? "bg-indigo-50 text-indigo-700"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm group-hover:shadow transition-shadow">
                <Ticket className="w-5 h-5" />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  Sacket
                </span>
                <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">
                  E-Ticketing
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <Link href="/" className={navLinkClass(pathname === "/")}>
                <Calendar className="w-4 h-4" />
                Jelajah Event
              </Link>
              {user && (
                <Link
                  href="/my-tickets"
                  className={navLinkClass(pathname.startsWith("/my-tickets"))}
                >
                  <Ticket className="w-4 h-4" />
                  Tiket Saya
                </Link>
              )}
              {canScan && (
                <Link
                  href="/scanner"
                  className={navLinkClass(pathname.startsWith("/scanner"))}
                >
                  <QrCode className="w-4 h-4" />
                  Scanner QR
                </Link>
              )}
              {canAccessAdmin && (
                <Link
                  href="/admin"
                  className={navLinkClass(pathname.startsWith("/admin"))}
                >
                  <ShieldCheck className="w-4 h-4" />
                  Admin Panel
                </Link>
              )}
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <div className="text-right pr-2 border-r border-slate-200">
                  <p className="text-sm font-semibold text-slate-800 leading-tight">
                    {user.name}
                  </p>
                  <p className="text-xs text-indigo-600 font-medium">
                    Role: {user.role.label}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  {loggingOut ? "Keluar..." : "Logout"}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  Daftar
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Jelajah Event
          </Link>
          {user && (
            <Link
              href="/my-tickets"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Tiket Saya
            </Link>
          )}
          {canScan && (
            <Link
              href="/scanner"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Scanner QR
            </Link>
          )}
          {canAccessAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-indigo-700 bg-indigo-50"
            >
              Admin Panel
            </Link>
          )}
          <div className="pt-2 border-t border-slate-100">
            {user ? (
              <div className="flex items-center justify-between px-3 py-2">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{user.name}</p>
                  <p className="text-xs text-indigo-600">{user.role.label}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="text-sm font-medium text-rose-600"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg border border-slate-300 text-sm font-medium"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold"
                >
                  Daftar
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
