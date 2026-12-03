import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasPermission, PERMISSION_KEYS, requireApiAuth } from "@/lib/rbac";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { orderNumber } = await context.params;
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

  if (!order) {
    return NextResponse.json(
      { error: "Pesanan tidak ditemukan." },
      { status: 404 }
    );
  }

  const isOwner = order.userId === auth.user.id;
  const isAdminViewer = hasPermission(auth.user, PERMISSION_KEYS.ORDERS_VIEW_ALL);
  if (!isOwner && !isAdminViewer) {
    return NextResponse.json(
      { error: "Anda tidak berhak mengakses pesanan ini." },
      { status: 403 }
    );
  }

  return NextResponse.json({ order });
}
