"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  Ticket,
  Percent,
  ShoppingCart,
  Users,
  ShieldCheck,
  QrCode,
} from "lucide-react";

const MENU_ITEMS = [
  {
    href: "/admin",
    label: "Dashboard",
    icon: LayoutDashboard,
    perm: "dashboard.view",
    exact: true,
  },
  {
    href: "/admin/events",
    label: "Manajemen Event",
    icon: CalendarDays,
    perm: "events.manage",
  },
  {
    href: "/admin/categories",
    label: "Kategori Tiket",
    icon: Ticket,
    perm: "categories.manage",
  },
  {
    href: "/admin/promos",
    label: "Kode Promo",
    icon: Percent,
    perm: "promos.manage",
  },
  {
    href: "/admin/orders",
    label: "Transaksi Order",
    icon: ShoppingCart,
    perm: "orders.view_all",
  },
  {
    href: "/admin/users",
    label: "Manajemen User",
    icon: Users,
    perm: "users.manage",
  },
  {
    href: "/admin/rbac",
    label: "Role & RBAC",
    icon: ShieldCheck,
    perm: "rbac.manage",
  },
  {
    href: "/scanner",
    label: "Scanner QR",
    icon: QrCode,
    perm: "scanner.access",
  },
];

export default function AdminSidebar({
  permissions,
  roleLabel,
}: {
  permissions: string[];
  roleLabel: string;
}) {
  const pathname = usePathname();

  const visibleItems = MENU_ITEMS.filter((item) =>
    permissions.includes(item.perm)
  );

  return (
    <aside className="w-full lg:w-64 shrink-0 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm h-fit lg:sticky lg:top-24">
      <div className="px-3 pb-3 mb-3 border-b border-slate-100">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Admin Workspace
        </p>
        <p className="text-sm font-bold text-indigo-600 mt-0.5">{roleLabel}</p>
      </div>
      <nav className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
