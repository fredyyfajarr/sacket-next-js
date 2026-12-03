import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  CreditCard,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatDateTimeID, formatRupiah } from "@/lib/format";
import TicketQrPdfCard from "@/components/TicketQrPdfCard";
import CancelOrderButton from "@/components/CancelOrderButton";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ paid?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { orderNumber } = await params;
  const { paid } = await searchParams;

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      event: true,
      promoCode: true,
      items: {
        include: { ticketCategory: true },
        orderBy: { id: "asc" },
      },
    },
  });

  if (!order) notFound();
  if (order.userId !== user.id && user.role.name !== "admin") {
    redirect("/my-tickets");
  }

  const isPaid = order.status === "paid";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        href="/my-tickets"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-950"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Tiket Saya
      </Link>

      {paid === "1" && isPaid && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-900">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="font-bold text-sm">Pembayaran Berhasil</p>
            <p className="text-xs">
              E-Ticket QR Code Anda telah aktif dan siap diunduh sebagai PDF.
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-4">
          <div>
            <p className="text-xs font-mono text-zinc-500">
              {order.orderNumber}
            </p>
            <h1 className="text-2xl font-extrabold text-zinc-950 mt-0.5">
              {order.event.name}
            </h1>
          </div>
          <span
            className={`px-3 py-1 rounded-md text-xs font-bold uppercase w-fit border ${
              isPaid
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : order.status === "pending"
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            {order.status}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-zinc-600">
          <div className="flex items-center gap-2 tabular-nums">
            <Calendar className="w-4 h-4 text-zinc-400" />
            <span>{formatDateTimeID(order.event.startDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-zinc-400" />
            <span>{order.event.location}</span>
          </div>
          <div className="flex items-center gap-2 tabular-nums">
            <CreditCard className="w-4 h-4 text-zinc-400" />
            <span>
              {order.paymentMethod || "Belum dibayar"} —{" "}
              <strong className="text-zinc-950">
                {formatRupiah(order.totalPrice)}
              </strong>
            </span>
          </div>
        </div>

        {order.status === "pending" && (
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href={`/checkout/${order.orderNumber}`}
              className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold"
            >
              Lanjutkan Pembayaran
            </Link>
            <CancelOrderButton orderNumber={order.orderNumber} />
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-zinc-950">
          Daftar E-Ticket ({order.items.length} Tiket)
        </h2>
        {order.items.map((item) => (
          <TicketQrPdfCard
            key={item.id}
            uniqueCode={item.uniqueCode}
            categoryName={item.ticketCategory.name}
            price={item.price}
            checkedInAt={item.checkedInAt ? item.checkedInAt.toISOString() : null}
            eventName={order.event.name}
            eventDate={formatDateTimeID(order.event.startDate)}
            eventLocation={order.event.location}
            customerName={order.customerName}
            orderNumber={order.orderNumber}
            isPaid={isPaid}
          />
        ))}
      </div>
    </div>
  );
}
