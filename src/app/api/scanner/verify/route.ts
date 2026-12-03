import { NextRequest, NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatDateID } from "@/lib/format";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

function toJakartaYMD(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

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
    take: 50,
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

    // Validasi hari pelaksanaan event (Asia/Jakarta): tiket hanya bisa di-scan saat hari-H event
    const todayWIB = toJakartaYMD(new Date());
    const startWIB = toJakartaYMD(ticket.order.event.startDate);
    const endWIB = toJakartaYMD(ticket.order.event.endDate);

    if (todayWIB < startWIB) {
      return NextResponse.json(
        {
          status: "error",
          message: `Tiket belum dapat di-scan. Check-in hanya dibuka pada hari pelaksanaan event (${formatDateID(
            ticket.order.event.startDate
          )}).`,
          ticket,
        },
        { status: 422 }
      );
    }

    if (todayWIB > endWIB) {
      return NextResponse.json(
        {
          status: "error",
          message: `Event telah berakhir pada ${formatDateID(
            ticket.order.event.endDate
          )}. Tiket tidak dapat digunakan lagi.`,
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
