import { NextRequest, NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSION_KEYS, requireApiAuth } from "@/lib/rbac";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { orderNumber } = await context.params;
  const order = await prisma.order.findUnique({ where: { orderNumber } });

  if (!order) {
    return NextResponse.json(
      { error: "Pesanan tidak ditemukan." },
      { status: 404 }
    );
  }

  const isOwner = order.userId === auth.user.id;
  const isOrderManager = hasPermission(auth.user, PERMISSION_KEYS.ORDERS_MANAGE);
  if (!isOwner && !isOrderManager) {
    return NextResponse.json(
      { error: "Akses ditolak." },
      { status: 403 }
    );
  }

  if (order.status !== OrderStatus.pending) {
    return NextResponse.json(
      { error: "Hanya pesanan berstatus pending yang dapat dibatalkan." },
      { status: 400 }
    );
  }

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: { status: OrderStatus.canceled },
  });

  return NextResponse.json({
    message: "Pesanan berhasil dibatalkan.",
    order: updated,
  });
}
