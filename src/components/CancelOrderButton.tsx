"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { XCircle } from "lucide-react";

export default function CancelOrderButton({
  orderNumber,
}: {
  orderNumber: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleCancel() {
    if (!confirm("Batalkan pesanan ini?")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderNumber}/cancel`, {
        method: "POST",
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCancel}
      disabled={loading}
      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
    >
      <XCircle className="w-4 h-4" />
      {loading ? "Membatalkan..." : "Batalkan Pesanan"}
    </button>
  );
}
