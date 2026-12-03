"use client";

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Banknote,
  Ticket,
  CalendarDays,
  QrCode,
  Users,
} from "lucide-react";
import Pagination from "./Pagination";

interface DashboardPayload {
  stats: {
    totalRevenue: number;
    ticketsSold: number;
    activeEventsCount: number;
    totalUsersCount: number;
    checkedInCount: number;
  };
  chartData: Array<{ date: string; revenue: number; tickets: number }>;
  recentOrders: Array<{
    id: number;
    orderNumber: string;
    customerName: string;
    totalPrice: number;
    status: string;
    createdAt: string;
    event: { name: string };
  }>;
}

const ORDERS_PAGE_SIZE = 5;

export default function AdminDashboardClient() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/stats")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Akses ditolak");
        return json;
      })
      .then((json) => {
        if (active) setData(json);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-rose-200 p-6 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-white rounded-xl border border-zinc-200 p-10 text-center text-sm text-zinc-500">
        Memuat statistik dashboard...
      </div>
    );
  }

  const cards = [
    {
      label: "Total Pendapatan",
      value: `Rp ${data.stats.totalRevenue.toLocaleString("id-ID")}`,
      icon: Banknote,
    },
    {
      label: "Tiket Terjual",
      value: data.stats.ticketsSold.toLocaleString("id-ID"),
      icon: Ticket,
    },
    {
      label: "Event Aktif",
      value: String(data.stats.activeEventsCount),
      icon: CalendarDays,
    },
    {
      label: "Tiket Check-in",
      value: String(data.stats.checkedInCount),
      icon: QrCode,
    },
    {
      label: "Total Pengguna",
      value: String(data.stats.totalUsersCount),
      icon: Users,
    },
  ];

  const pagedOrders = data.recentOrders.slice(
    (page - 1) * ORDERS_PAGE_SIZE,
    page * ORDERS_PAGE_SIZE
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <p className="text-xs font-bold uppercase tracking-widest text-orange-600">
          Ringkasan Sistem
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 mt-0.5">
          Dashboard Statistik Sacket
        </h1>
      </div>

      {/* Metric Cards — 3 columns max so Rp figures never wrap or collide with icons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-xl border border-zinc-200 p-5 flex items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 truncate">
                  {c.label}
                </p>
                <p className="text-xl font-extrabold text-zinc-950 mt-1.5 tabular-nums whitespace-nowrap">
                  {c.value}
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-700 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Chart */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <h2 className="text-base font-bold text-zinc-950 mb-4">
          Grafik Penjualan & Pendapatan Harian
        </h2>
        <div className="h-72 w-full">
          {data.chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-zinc-400">
              Belum ada data transaksi lunas untuk ditampilkan.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.chartData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ea580c" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#ea580c" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value) => [
                    `Rp ${Number(value ?? 0).toLocaleString("id-ID")}`,
                    "Pendapatan",
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#ea580c"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent Orders Table with Pagination */}
      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        <div className="p-5 border-b border-zinc-100">
          <h2 className="text-base font-bold text-zinc-950">
            Transaksi Terbaru
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 text-xs uppercase">
              <tr>
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Pembeli</th>
                <th className="py-3 px-4">Event</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {pagedOrders.map((o) => (
                <tr key={o.id} className="hover:bg-zinc-50/70">
                  <td className="py-3 px-4 font-mono text-xs text-zinc-600 whitespace-nowrap">
                    {o.orderNumber}
                  </td>
                  <td className="py-3 px-4 font-medium text-zinc-950">
                    {o.customerName}
                  </td>
                  <td className="py-3 px-4 text-zinc-600">{o.event.name}</td>
                  <td className="py-3 px-4 font-semibold text-zinc-950 tabular-nums whitespace-nowrap">
                    Rp {o.totalPrice.toLocaleString("id-ID")}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase border ${
                        o.status === "paid"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : o.status === "pending"
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}
                    >
                      {o.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={page}
          totalItems={data.recentOrders.length}
          pageSize={ORDERS_PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
