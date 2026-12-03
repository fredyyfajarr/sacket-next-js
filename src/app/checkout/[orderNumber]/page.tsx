import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Calendar, MapPin, Ticket, ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatDateTimeID, formatRupiah } from "@/lib/format";
import { getMidtransScriptUrl } from "@/lib/midtrans";
import PaymentGatewayClient from "@/components/PaymentGatewayClient";

export const dynamic = "force-dynamic";

export default async function CheckoutOrderPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { orderNumber } = await params;
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      event: true,
      promoCode: true,
      items: { include: { ticketCategory: true } },
    },
  });

  if (!order) notFound();
  if (order.userId !== user.id && user.role.name !== "admin") {
    redirect("/my-tickets");
  }

  if (order.status === "paid") {
    redirect(`/my-tickets/${order.orderNumber}`);
  }

  const firstCategoryName =
    order.items[0]?.ticketCategory.name ?? "Kategori Tiket";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        href="/my-tickets"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-950"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Tiket Saya
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-orange-600">
              Ringkasan Pesanan
            </span>
            <h1 className="text-xl font-bold text-zinc-950 mt-1">
              {order.event.name}
            </h1>
            <p className="text-xs font-mono text-zinc-500 mt-1">
              {order.orderNumber}
            </p>
          </div>

          <div className="space-y-2 text-sm text-zinc-600 border-y border-zinc-100 py-4">
            <p className="flex items-center gap-2 tabular-nums">
              <Calendar className="w-4 h-4 text-zinc-400" />
              {formatDateTimeID(order.event.startDate)}
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-zinc-400" />
              {order.event.location}
            </p>
            <p className="flex items-center gap-2 tabular-nums">
              <Ticket className="w-4 h-4 text-zinc-400" />
              {firstCategoryName} × {order.items.length} tiket
            </p>
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Pemesan</span>
              <span className="font-medium text-zinc-950">
                {order.customerName}
              </span>
            </div>
            <div className="flex justify-between text-zinc-600 tabular-nums">
              <span>Subtotal</span>
              <span>{formatRupiah(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 tabular-nums">
                <span>Diskon ({order.promoCode?.code})</span>
                <span>- {formatRupiah(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base text-zinc-950 pt-2 border-t border-zinc-100 tabular-nums">
              <span>Total</span>
              <span className="text-orange-600">
                {formatRupiah(order.totalPrice)}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {order.status === "pending" ? (
            <PaymentGatewayClient
              orderNumber={order.orderNumber}
              totalPrice={order.totalPrice}
              snapToken={order.snapToken}
              midtransClientKey={
                process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || null
              }
              midtransScriptUrl={getMidtransScriptUrl()}
            />
          ) : (
            <div className="bg-white rounded-xl border border-zinc-200 p-8 text-center space-y-3">
              <p className="text-lg font-bold text-zinc-950">
                Pesanan berstatus: {order.status.toUpperCase()}
              </p>
              <Link
                href="/"
                className="inline-block px-5 py-2.5 rounded-lg bg-zinc-950 text-white text-sm font-semibold"
              >
                Cari Event Lain
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
