import Link from "next/link";
import { redirect } from "next/navigation";
import { Calendar, MapPin, Ticket, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatDateID, formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 5;

const STATUS_BADGE: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  canceled: "bg-rose-50 text-rose-700 border-rose-200",
  expired: "bg-zinc-100 text-zinc-600 border-zinc-200",
};

export default async function MyTicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { page = "1" } = await searchParams;
  const currentPage = Math.max(1, Number(page) || 1);

  const [totalOrders, orders] = await Promise.all([
    prisma.order.count({ where: { userId: user.id } }),
    prisma.order.findMany({
      where: { userId: user.id },
      include: {
        event: true,
        items: { include: { ticketCategory: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalOrders / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-600">
            Riwayat Pemesanan
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 mt-0.5">
            Tiket Saya
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Lihat status pembayaran, QR Code E-Ticket, atau unduh PDF tiket Anda.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold transition-colors"
        >
          Beli Tiket Lainnya
        </Link>
      </div>

      {totalOrders === 0 ? (
        <div className="bg-white rounded-xl border border-zinc-200 p-12 text-center space-y-4">
          <Ticket className="w-10 h-10 text-zinc-300 mx-auto" />
          <div>
            <p className="font-semibold text-zinc-800">
              Anda belum memiliki pesanan tiket.
            </p>
            <p className="text-sm text-zinc-500 mt-1">
              Jelajahi berbagai konser menarik di halaman utama.
            </p>
          </div>
          <Link
            href="/"
            className="inline-block px-5 py-2.5 rounded-lg bg-orange-600 text-white text-sm font-semibold"
          >
            Jelajah Event
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-xl border border-zinc-200 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="flex items-start gap-4 min-w-0">
                <img
                  src={order.event.image || "/images/event-1.jpg"}
                  alt={order.event.name}
                  className="w-20 h-20 rounded-lg object-cover shrink-0 bg-zinc-100 border border-zinc-200"
                />
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-zinc-500">
                      {order.orderNumber}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded border uppercase ${
                        STATUS_BADGE[order.status] || STATUS_BADGE.pending
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-zinc-950 truncate">
                    {order.event.name}
                  </h2>
                  <div className="flex flex-wrap gap-3 text-xs text-zinc-500">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                      {formatDateID(order.event.startDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                      {order.event.location}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Ticket className="w-3.5 h-3.5 text-zinc-400" />
                      {order.items.length} Tiket
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-zinc-100 shrink-0">
                <p className="text-lg font-extrabold text-zinc-950 tabular-nums whitespace-nowrap">
                  {formatRupiah(order.totalPrice)}
                </p>
                {order.status === "pending" ? (
                  <Link
                    href={`/checkout/${order.orderNumber}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold transition-colors"
                  >
                    Bayar Sekarang
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <Link
                    href={`/my-tickets/${order.orderNumber}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors"
                  >
                    Lihat E-Ticket
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white rounded-xl border border-zinc-200 px-4 py-3 text-xs text-zinc-600">
              <span className="tabular-nums">
                Halaman <strong className="text-zinc-950">{safePage}</strong> dari{" "}
                <strong className="text-zinc-950">{totalPages}</strong> ({totalOrders} pesanan)
              </span>
              <div className="flex items-center gap-1.5">
                <Link
                  href={`/my-tickets?page=${Math.max(1, safePage - 1)}`}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-zinc-300 font-medium ${
                    safePage <= 1
                      ? "pointer-events-none opacity-40"
                      : "hover:bg-zinc-100 text-zinc-800"
                  }`}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </Link>
                <Link
                  href={`/my-tickets?page=${Math.min(totalPages, safePage + 1)}`}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-zinc-300 font-medium ${
                    safePage >= totalPages
                      ? "pointer-events-none opacity-40"
                      : "hover:bg-zinc-100 text-zinc-800"
                  }`}
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
