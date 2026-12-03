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
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      active
        ? "bg-zinc-900 text-white"
        : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-7">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-md bg-orange-600 text-white flex items-center justify-center">
                <Ticket className="w-4 h-4" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-zinc-950">
                SACKET
              </span>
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
                <div className="text-right pr-3 border-r border-zinc-200">
                  <p className="text-sm font-semibold text-zinc-900 leading-tight">
                    {user.name}
                  </p>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
                    {user.role.label}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  {loggingOut ? "Keluar..." : "Logout"}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-sm font-medium text-zinc-700 hover:bg-zinc-100 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold bg-zinc-950 text-white hover:bg-zinc-800 transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  Daftar
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-md text-zinc-600 hover:bg-zinc-100"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-3 space-y-1">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-medium text-zinc-700 hover:bg-zinc-100"
          >
            Jelajah Event
          </Link>
          {user && (
            <Link
              href="/my-tickets"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-md text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Tiket Saya
            </Link>
          )}
          {canScan && (
            <Link
              href="/scanner"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-md text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Scanner QR
            </Link>
          )}
          {canAccessAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-md text-sm font-medium text-zinc-950 bg-zinc-100"
            >
              Admin Panel
            </Link>
          )}
          <div className="pt-2 border-t border-zinc-100">
            {user ? (
              <div className="flex items-center justify-between px-3 py-2">
                <div>
                  <p className="text-sm font-semibold text-zinc-900">{user.name}</p>
                  <p className="text-xs text-zinc-500">{user.role.label}</p>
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
                  className="flex-1 text-center py-2 rounded-md border border-zinc-300 text-sm font-medium"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-md bg-zinc-950 text-white text-sm font-semibold"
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
