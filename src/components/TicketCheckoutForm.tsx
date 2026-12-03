"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Tag, Ticket, CheckCircle2, AlertCircle, Minus, Plus } from "lucide-react";

interface TicketCategoryDTO {
  id: number;
  name: string;
  price: number;
  stock: number;
}

interface AppliedPromo {
  id: number;
  code: string;
  type: "fixed" | "percentage";
  value: number;
}

export default function TicketCheckoutForm({
  eventId,
  categories,
  user,
}: {
  eventId: number;
  categories: TicketCategoryDTO[];
  user: { name: string; email: string } | null;
}) {
  const router = useRouter();
  const availableCategories = categories.filter((c) => c.stock > 0);
  const [selectedCatId, setSelectedCatId] = useState<number>(
    availableCategories[0]?.id ?? categories[0]?.id ?? 0
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerEmail, setCustomerEmail] = useState(user?.email || "");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const selectedCat = categories.find((c) => c.id === selectedCatId);
  const subtotal = (selectedCat?.price ?? 0) * quantity;

  let discount = 0;
  if (appliedPromo) {
    discount =
      appliedPromo.type === "percentage"
        ? Math.round((subtotal * appliedPromo.value) / 100)
        : appliedPromo.value;
    discount = Math.min(discount, subtotal);
  }
  const total = Math.max(0, subtotal - discount);

  async function handleValidatePromo() {
    if (!promoInput.trim()) return;
    setCheckingPromo(true);
    setPromoMsg(null);
    try {
      const res = await fetch("/api/promo/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoInput.trim() }),
      });
      const data = await res.json();
      if (data.valid) {
        setAppliedPromo(data.promo);
        setPromoMsg({ ok: true, text: data.message });
      } else {
        setAppliedPromo(null);
        setPromoMsg({ ok: false, text: data.message });
      }
    } catch {
      setPromoMsg({ ok: false, text: "Gagal memeriksa kode promo." });
    } finally {
      setCheckingPromo(false);
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (!selectedCat || selectedCat.stock < quantity) {
      setError("Stok kategori tiket tidak mencukupi.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          ticketCategoryId: selectedCatId,
          quantity,
          customerName,
          customerEmail,
          promoCode: appliedPromo ? appliedPromo.code : "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memproses pesanan.");
        setSubmitting(false);
        return;
      }
      router.push(`/checkout/${data.order.orderNumber}`);
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
      setSubmitting(false);
    }
  }

  if (categories.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-slate-500">
        Kategori tiket belum tersedia untuk event ini.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleCheckout}
      className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5 sticky top-24"
    >
      <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
        <Ticket className="w-5 h-5 text-indigo-600" />
        <h2 className="text-lg font-bold text-slate-900">Pesan Tiket</h2>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Kategori Tiket */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-slate-700">
          Pilih Kategori Tiket
        </label>
        <div className="space-y-2">
          {categories.map((cat) => {
            const active = cat.id === selectedCatId;
            const outOfStock = cat.stock <= 0;
            return (
              <button
                key={cat.id}
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  setSelectedCatId(cat.id);
                  setQuantity(1);
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  active
                    ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900">
                    {cat.name}
                  </span>
                  <span className="font-bold text-sm text-indigo-600">
                    Rp {cat.price.toLocaleString("id-ID")}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {outOfStock ? "Habis terjual" : `Tersisa ${cat.stock} tiket`}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Jumlah Tiket */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-700">Jumlah Tiket</span>
        <div className="inline-flex items-center border border-slate-300 rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="p-2 hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="px-4 text-sm font-bold text-slate-900">{quantity}</span>
          <button
            type="button"
            onClick={() =>
              setQuantity((q) =>
                Math.min(10, selectedCat?.stock || 10, q + 1)
              )
            }
            className="p-2 hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Data Pemesan */}
      {user ? (
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nama Pemegang Tiket
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Email Pengiriman E-Ticket
            </label>
            <input
              type="email"
              required
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      ) : null}

      {/* Kode Promo */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <label className="block text-xs font-semibold text-slate-600">
          Kode Promo (Coba: <code className="text-indigo-600">HEMAT20</code> atau{" "}
          <code className="text-indigo-600">DISKON50K</code>)
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
              placeholder="Masukkan kode..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={handleValidatePromo}
            disabled={checkingPromo}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            {checkingPromo ? "..." : "Pakai"}
          </button>
        </div>
        {promoMsg && (
          <p
            className={`text-xs flex items-center gap-1.5 ${
              promoMsg.ok ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {promoMsg.ok ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5" />
            )}
            {promoMsg.text}
          </p>
        )}
      </div>

      {/* Ringkasan Harga */}
      <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm">
        <div className="flex justify-between text-slate-600">
          <span>Subtotal ({quantity} tiket)</span>
          <span>Rp {subtotal.toLocaleString("id-ID")}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-emerald-600 font-medium">
            <span>Diskon ({appliedPromo?.code})</span>
            <span>- Rp {discount.toLocaleString("id-ID")}</span>
          </div>
        )}
        <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
          <span>Total Bayar</span>
          <span className="text-indigo-600">
            Rp {total.toLocaleString("id-ID")}
          </span>
        </div>
      </div>

      {user ? (
        <button
          type="submit"
          disabled={submitting || !selectedCat || selectedCat.stock < 1}
          className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
        >
          {submitting ? "Membuat Pesanan..." : "Lanjut ke Pembayaran"}
        </button>
      ) : (
        <Link
          href="/login"
          className="block w-full text-center py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition-colors"
        >
          Masuk untuk Memesan Tiket
        </Link>
      )}
    </form>
  );
}
