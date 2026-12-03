import { NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function GET() {
  const auth = await requireApiPermission(PERMISSION_KEYS.DASHBOARD_VIEW);
  if (auth.error) return auth.error;

  const [paidOrders, activeEventsCount, totalUsersCount, checkedInCount, recentOrders] =
    await Promise.all([
      prisma.order.findMany({
        where: { status: OrderStatus.paid },
        include: { items: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.event.count({
        where: { endDate: { gte: new Date() } },
      }),
      prisma.user.count(),
      prisma.orderItem.count({
        where: { checkedInAt: { not: null } },
      }),
      prisma.order.findMany({
        include: { event: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
    ]);

  const totalRevenue = paidOrders.reduce((acc, o) => acc + o.totalPrice, 0);
  const ticketsSold = paidOrders.reduce(
    (acc, o) => acc + o.items.reduce((sum, item) => sum + item.quantity, 0),
    0
  );

  // Aggregate sales by date (YYYY-MM-DD) for Recharts
  const dailyMap = new Map<string, { date: string; revenue: number; tickets: number }>();
  for (const order of paidOrders) {
    const dayKey = order.createdAt.toISOString().slice(0, 10);
    const existing = dailyMap.get(dayKey) || { date: dayKey, revenue: 0, tickets: 0 };
    existing.revenue += order.totalPrice;
    existing.tickets += order.items.reduce((s, i) => s + i.quantity, 0);
    dailyMap.set(dayKey, existing);
  }

  return NextResponse.json({
    stats: {
      totalRevenue,
      ticketsSold,
      activeEventsCount,
      totalUsersCount,
      checkedInCount,
    },
    chartData: Array.from(dailyMap.values()),
    recentOrders,
  });
}
