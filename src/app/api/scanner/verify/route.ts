import { NextRequest, NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function GET() {
  const auth = await requireApiPermission(PERMISSION_KEYS.SCANNER_ACCESS);
  if (auth.error) return auth.error;

  const recentCheckIns = await prisma.orderItem.findMany({
    where: { checkedInAt: { not: null } },
    include: {
      order: { include: { event: true } },
      ticketCategory: true,
      checkedInBy: { select: { id: true, name: true } },
    },
    orderBy: { checkedInAt: "desc" },
    take: 15,
  });

  return NextResponse.json({ recentCheckIns });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission(PERMISSION_KEYS.SCANNER_ACCESS);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const uniqueCode = String(body.uniqueCode || "").trim();

    if (!uniqueCode) {
      return NextResponse.json(
        { status: "error", message: "Kode tiket wajib diisi." },
        { status: 400 }
      );
    }

    const ticket = await prisma.orderItem.findUnique({
      where: { uniqueCode },
      include: {
        order: { include: { event: true } },
        ticketCategory: true,
      },
    });

    if (!ticket) {
      return NextResponse.json(
        { status: "error", message: "Tiket Tidak Ditemukan!" },
        { status: 404 }
      );
    }

    if (ticket.order.status !== OrderStatus.paid) {
      return NextResponse.json(
        {
          status: "error",
          message: `Tiket Belum Lunas! (Status: ${ticket.order.status})`,
          ticket,
        },
        { status: 422 }
      );
    }

    if (ticket.checkedInAt) {
      return NextResponse.json(
        {
          status: "error",
          message: "Tiket Sudah Digunakan!",
          checkedInAt: ticket.checkedInAt,
          ticket,
        },
        { status: 409 }
      );
    }

    const updated = await prisma.orderItem.update({
      where: { id: ticket.id },
      data: {
        checkedInAt: new Date(),
        checkedInById: auth.user.id,
      },
      include: {
        order: { include: { event: true } },
        ticketCategory: true,
      },
    });

    return NextResponse.json({
      status: "success",
      message: "Check-in Berhasil!",
      checkedInAt: updated.checkedInAt,
      ticket: updated,
    });
  } catch (err) {
    console.error("Verify ticket error:", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan saat verifikasi tiket." },
      { status: 500 }
    );
  }
}
