"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Search, Trash2, XCircle } from "lucide-react";
import Pagination from "@/components/Pagination";

interface OrderRow {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalPrice: number;
  status: "pending" | "paid" | "expired" | "canceled";
  paymentMethod: string | null;
  createdAt: string;
  event: { name: string };
  promoCode: { code: string } | null;
  items: Array<{ id: number; uniqueCode: string; ticketCategory: { name: string } }>;
}

const PAGE_SIZE = 8;

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function reloadOrders() {
    const res = await fetch("/api/admin/orders");
    const data = await res.json();
    if (res.ok) setOrders(data.orders || []);
    else setError(data.error || "Gagal memuat transaksi.");
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/orders")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (ok) setOrders(data.orders || []);
        else setError(data.error || "Gagal memuat transaksi.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleUpdateStatus(id: number, status: string) {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Gagal mengubah status.");
      return;
    }
    reloadOrders();
  }

  async function handleDelete(id: number, orderNumber: string) {
    if (!confirm(`Hapus transaksi ${orderNumber}?`)) return;
    const res = await fetch(`/api/admin/orders/${id}`, { method: "DELETE" });
    if (res.ok) reloadOrders();
  }

  const filtered = orders.filter((o) => {
    const matchesStatus = !filterStatus || o.status === filterStatus;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerEmail.toLowerCase().includes(q) ||
      o.event.name.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <p className="text-xs font-bold uppercase tracking-widest text-orange-600">
          Manajemen Penjualan
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 mt-0.5">
          Transaksi Order
        </h1>
        <p className="text-sm text-zinc-500">
          Pantau pemesanan tiket, konfirmasi pembayaran manual, atau batalkan pesanan.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-zinc-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari Order ID, pembeli, atau event..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {["", "paid", "pending", "canceled"].map((st) => (
            <button
              key={st || "all"}
              onClick={() => {
                setFilterStatus(st);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold uppercase cursor-pointer transition-colors ${
                filterStatus === st
                  ? "bg-zinc-950 text-white"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              {st || "Semua"}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-zinc-500">
            Memuat data transaksi...
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Pembeli</th>
                    <th className="py-3 px-4">Event & Tiket</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {paged.map((o) => (
                    <tr key={o.id} className="hover:bg-zinc-50/70">
                      <td className="py-3 px-4 font-mono text-xs text-zinc-600 whitespace-nowrap">
                        <div>{o.orderNumber}</div>
                        <div className="text-[11px] text-zinc-400 tabular-nums">
                          {new Date(o.createdAt).toLocaleDateString("id-ID")}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-zinc-950">
                          {o.customerName}
                        </p>
                        <p className="text-xs text-zinc-500">{o.customerEmail}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-zinc-800">{o.event.name}</p>
                        <p className="text-xs text-zinc-500 tabular-nums">
                          {o.items.length} tiket
                          {o.promoCode ? ` • Promo ${o.promoCode.code}` : ""}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-bold text-zinc-950 tabular-nums whitespace-nowrap">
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
                      <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                        {o.status === "pending" && (
                          <>
                            <button
                              onClick={() => handleUpdateStatus(o.id, "paid")}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Set Lunas
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(o.id, "canceled")}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-amber-700 hover:bg-amber-50 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Batal
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDelete(o.id, o.orderNumber)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={page}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
