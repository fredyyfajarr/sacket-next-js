import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function GET() {
  const auth = await requireApiPermission(PERMISSION_KEYS.ORDERS_VIEW_ALL);
  if (auth.error) return auth.error;

  const orders = await prisma.order.findMany({
    include: {
      event: { select: { id: true, name: true, slug: true } },
      promoCode: { select: { code: true } },
      user: { select: { id: true, name: true, email: true } },
      items: {
        include: { ticketCategory: { select: { name: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders });
}
