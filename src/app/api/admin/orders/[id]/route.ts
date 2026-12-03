import { NextRequest, NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { fulfillOrderPayment } from "@/lib/order-fulfillment";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(PERMISSION_KEYS.ORDERS_MANAGE);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const orderId = Number(id);
    const body = await request.json();
    const targetStatus = body.status as OrderStatus;

    const existing = await prisma.order.findUnique({ where: { id: orderId } });
    if (!existing) {
      return NextResponse.json(
        { error: "Transaksi tidak ditemukan." },
        { status: 404 }
      );
    }

    if (targetStatus === OrderStatus.paid && existing.status === OrderStatus.pending) {
      const fulfilled = await fulfillOrderPayment({
        orderNumber: existing.orderNumber,
        paymentMethod: body.paymentMethod || "Konfirmasi Admin",
      });
      return NextResponse.json({ order: fulfilled });
    }

    if (!Object.values(OrderStatus).includes(targetStatus)) {
      return NextResponse.json({ error: "Status tidak valid." }, { status: 400 });
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { status: targetStatus },
      include: {
        event: { select: { id: true, name: true, slug: true } },
        items: { include: { ticketCategory: { select: { name: true } } } },
      },
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("Update order error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui status transaksi." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(PERMISSION_KEYS.ORDERS_MANAGE);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    await prisma.order.delete({ where: { id: Number(id) } });
    return NextResponse.json({ message: "Transaksi berhasil dihapus." });
  } catch (err) {
    console.error("Delete order error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus transaksi." },
      { status: 500 }
    );
  }
}
