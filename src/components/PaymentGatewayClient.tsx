"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CreditCard,
  QrCode,
  Building2,
  Wallet,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: () => void;
          onPending?: () => void;
          onError?: () => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

const SIMULATOR_METHODS = [
  {
    id: "QRIS Simulator",
    label: "QRIS Instan (OVO / DANA / ShopeePay / BCA Mobile)",
    icon: QrCode,
  },
  {
    id: "BCA Virtual Account",
    label: "Virtual Account Bank (BCA / Mandiri / BNI)",
    icon: Building2,
  },
  {
    id: "GoPay / E-Wallet",
    label: "Dompet Digital (GoPay / LinkAja)",
    icon: Wallet,
  },
];

export default function PaymentGatewayClient({
  orderNumber,
  totalPrice,
  snapToken,
  midtransClientKey,
  midtransScriptUrl,
}: {
  orderNumber: string;
  totalPrice: number;
  snapToken: string | null;
  midtransClientKey: string | null;
  midtransScriptUrl: string;
}) {
  const router = useRouter();
  const [selectedMethod, setSelectedMethod] = useState(SIMULATOR_METHODS[0].id);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [snapReady, setSnapReady] = useState(false);

  useEffect(() => {
    if (!snapToken || !midtransClientKey) return;
    const existing = document.querySelector(`script[src="${midtransScriptUrl}"]`);
    if (existing) {
      Promise.resolve().then(() => setSnapReady(true));
      return;
    }
    const script = document.createElement("script");
    script.src = midtransScriptUrl;
    script.setAttribute("data-client-key", midtransClientKey);
    script.onload = () => setSnapReady(true);
    document.body.appendChild(script);
  }, [snapToken, midtransClientKey, midtransScriptUrl]);

  async function handleSimulatorPay() {
    setError("");
    setPaying(true);
    try {
      const res = await fetch(`/api/orders/${orderNumber}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod: selectedMethod }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Pembayaran gagal diproses.");
        setPaying(false);
        return;
      }
      router.push(`/my-tickets/${orderNumber}?paid=1`);
      router.refresh();
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
      setPaying(false);
    }
  }

  function handleMidtransSnap() {
    if (!window.snap || !snapToken) return;
    window.snap.pay(snapToken, {
      onSuccess: () => {
        router.push(`/my-tickets/${orderNumber}?paid=1`);
        router.refresh();
      },
      onPending: () => {
        router.push(`/my-tickets/${orderNumber}`);
      },
      onError: () => {
        setError("Pembayaran Midtrans gagal. Anda dapat mencoba Simulator di bawah.");
      },
    });
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {snapToken && midtransClientKey && (
        <div className="p-5 rounded-2xl border-2 border-indigo-200 bg-indigo-50/50 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-indigo-900">
              <CreditCard className="w-5 h-5 text-indigo-600" />
              Midtrans Snap Payment Gateway
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-600 text-white">
              Sandbox/Live Aktif
            </span>
          </div>
          <p className="text-xs text-indigo-800">
            Integrasi Midtrans aktif. Klik tombol di bawah untuk membuka popup
            pembayaran resmi Midtrans Snap.
          </p>
          <button
            type="button"
            disabled={!snapReady}
            onClick={handleMidtransSnap}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <ExternalLink className="w-4 h-4" />
            {snapReady ? "Bayar via Midtrans Snap" : "Memuat Midtrans Snap..."}
          </button>
        </div>
      )}

      {/* Built-in Payment Simulator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Pilih Metode Pembayaran
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mode Pembayaran Instan (Demo / Simulator Terintegrasi)
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Terverifikasi
          </span>
        </div>

        <div className="space-y-2.5">
          {SIMULATOR_METHODS.map((m) => {
            const Icon = m.icon;
            const active = selectedMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMethod(m.id)}
                className={`w-full flex items-center gap-3.5 p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div
                  className={`p-2.5 rounded-lg ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm text-slate-900">{m.id}</p>
                  <p className="text-xs text-slate-500">{m.label}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
          <span className="text-sm font-medium text-slate-600">
            Total Tagihan
          </span>
          <span className="text-xl font-extrabold text-indigo-600">
            Rp {totalPrice.toLocaleString("id-ID")}
          </span>
        </div>

        <button
          type="button"
          disabled={paying}
          onClick={handleSimulatorPay}
          className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
        >
          <CheckCircle2 className="w-5 h-5" />
          {paying
            ? "Memverifikasi Pembayaran..."
            : `Bayar Sekarang (${selectedMethod})`}
        </button>
      </div>
    </div>
  );
}
