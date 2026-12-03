import Link from "next/link";
import { redirect } from "next/navigation";
import { Calendar, MapPin, Ticket, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatDateID, formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

const STATUS_BADGE: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  canceled: "bg-rose-50 text-rose-700 border-rose-200",
  expired: "bg-slate-100 text-slate-600 border-slate-200",
};

export default async function MyTicketsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: {
      event: true,
      items: { include: { ticketCategory: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Tiket Saya
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Lihat riwayat pemesanan, selesaikan pembayaran, atau unduh E-Ticket PDF.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors"
        >
          Beli Tiket Lainnya
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
          <Ticket className="w-12 h-12 text-slate-300 mx-auto" />
          <div>
            <p className="font-semibold text-slate-800">
              Anda belum memiliki pesanan tiket.
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Jelajahi berbagai konser menarik di halaman utama.
            </p>
          </div>
          <Link
            href="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
          >
            Jelajah Event
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="flex items-start gap-4">
                <img
                  src={order.event.image || "/images/event-1.jpg"}
                  alt={order.event.name}
                  className="w-20 h-20 rounded-xl object-cover shrink-0 bg-slate-100"
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">
                      {order.orderNumber}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border uppercase ${
                        STATUS_BADGE[order.status] || STATUS_BADGE.pending
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {order.event.name}
                  </h2>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                      {formatDateID(order.event.startDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" />
                      {order.event.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Ticket className="w-3.5 h-3.5 text-emerald-500" />
                      {order.items.length} Tiket
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                <p className="text-lg font-extrabold text-indigo-600">
                  {formatRupiah(order.totalPrice)}
                </p>
                {order.status === "pending" ? (
                  <Link
                    href={`/checkout/${order.orderNumber}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition-colors"
                  >
                    Bayar Sekarang
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <Link
                    href={`/my-tickets/${order.orderNumber}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                  >
                    Lihat E-Ticket
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
