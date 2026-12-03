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

export default function AdminDashboardClient() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/stats")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Akses ditolak");
        setData(json);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-6 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        Memuat statistik dashboard...
      </div>
    );
  }

  const cards = [
    {
      label: "Total Pendapatan",
      value: `Rp ${data.stats.totalRevenue.toLocaleString("id-ID")}`,
      icon: Banknote,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Tiket Terjual",
      value: data.stats.ticketsSold.toLocaleString("id-ID"),
      icon: Ticket,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Event Aktif",
      value: String(data.stats.activeEventsCount),
      icon: CalendarDays,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Tiket Check-in",
      value: String(data.stats.checkedInCount),
      icon: QrCode,
      color: "bg-violet-50 text-violet-600",
    },
    {
      label: "Total Pengguna",
      value: String(data.stats.totalUsersCount),
      icon: Users,
      color: "bg-sky-50 text-sky-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Dashboard Statistik Sacket
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Ringkasan pendapatan, penjualan tiket, dan transaksi terbaru.
        </p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{c.label}</p>
                <p className="text-xl font-extrabold text-slate-900 mt-1">
                  {c.value}
                </p>
              </div>
              <div className={`p-2.5 rounded-xl ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 mb-4">
          Grafik Penjualan & Pendapatan Harian
        </h2>
        <div className="h-72 w-full">
          {data.chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              Belum ada data transaksi lunas untuk ditampilkan.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.chartData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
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
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 mb-4">
          Transaksi Terbaru
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                <th className="py-2.5 pr-4">Order ID</th>
                <th className="py-2.5 pr-4">Pembeli</th>
                <th className="py-2.5 pr-4">Event</th>
                <th className="py-2.5 pr-4">Total</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                    {o.orderNumber}
                  </td>
                  <td className="py-3 pr-4 font-medium text-slate-900">
                    {o.customerName}
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{o.event.name}</td>
                  <td className="py-3 pr-4 font-semibold text-slate-900">
                    Rp {o.totalPrice.toLocaleString("id-ID")}
                  </td>
                  <td className="py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold uppercase ${
                        o.status === "paid"
                          ? "bg-emerald-50 text-emerald-700"
                          : o.status === "pending"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-rose-50 text-rose-700"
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
      </div>
    </div>
  );
}
