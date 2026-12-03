"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Trash2, XCircle } from "lucide-react";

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

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [filterStatus, setFilterStatus] = useState("");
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

  const filtered = filterStatus
    ? orders.filter((o) => o.status === filterStatus)
    : orders;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Manajemen Transaksi Order
        </h1>
        <p className="text-sm text-slate-500">
          Pantau seluruh pemesanan tiket, konfirmasi pembayaran manual, atau batalkan pesanan.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap gap-2">
        {["", "paid", "pending", "canceled"].map((st) => (
          <button
            key={st || "all"}
            onClick={() => setFilterStatus(st)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold uppercase cursor-pointer transition-colors ${
              filterStatus === st
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {st || "Semua"}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Memuat data transaksi...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Pembeli</th>
                  <th className="py-3 px-4">Event & Tiket</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">
                      <div>{o.orderNumber}</div>
                      <div className="text-[11px] text-slate-400">
                        {new Date(o.createdAt).toLocaleDateString("id-ID")}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">
                        {o.customerName}
                      </p>
                      <p className="text-xs text-slate-500">{o.customerEmail}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">{o.event.name}</p>
                      <p className="text-xs text-slate-500">
                        {o.items.length} tiket
                        {o.promoCode ? ` • Promo ${o.promoCode.code}` : ""}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      Rp {o.totalPrice.toLocaleString("id-ID")}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase ${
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
                    <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                      {o.status === "pending" && (
                        <>
                          <button
                            onClick={() => handleUpdateStatus(o.id, "paid")}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Set Lunas
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(o.id, "canceled")}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-amber-700 hover:bg-amber-50 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Batal
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => handleDelete(o.id, o.orderNumber)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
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
        )}
      </div>
    </div>
  );
}
