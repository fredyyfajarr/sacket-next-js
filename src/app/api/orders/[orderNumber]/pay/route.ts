import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fulfillOrderPayment } from "@/lib/order-fulfillment";
import { hasPermission, PERMISSION_KEYS, requireApiAuth } from "@/lib/rbac";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  try {
    const { orderNumber } = await context.params;
    const body = await request.json().catch(() => ({}));
    const paymentMethod = String(body.paymentMethod || "QRIS Simulator").trim();

    const existing = await prisma.order.findUnique({
      where: { orderNumber },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const isOwner = existing.userId === auth.user.id;
    const isOrderManager = hasPermission(auth.user, PERMISSION_KEYS.ORDERS_MANAGE);
    if (!isOwner && !isOrderManager) {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin membayar pesanan ini." },
        { status: 403 }
      );
    }

    const updatedOrder = await fulfillOrderPayment({
      orderNumber,
      paymentMethod,
    });

    return NextResponse.json({
      message: "Pembayaran berhasil dikonfirmasi!",
      order: updatedOrder,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "INSUFFICIENT_STOCK") {
      return NextResponse.json(
        { error: "Maaf, stok kategori tiket tidak lagi mencukupi." },
        { status: 409 }
      );
    }
    if (msg === "ORDER_INVALID_STATUS") {
      return NextResponse.json(
        { error: "Pesanan sudah dibatalkan atau kadaluarsa." },
        { status: 400 }
      );
    }
    console.error("Pay order error:", err);
    return NextResponse.json(
      { error: "Gagal memproses pembayaran." },
      { status: 500 }
    );
  }
}
