import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function GET() {
  const auth = await requireApiPermission(PERMISSION_KEYS.CATEGORIES_MANAGE);
  if (auth.error) return auth.error;

  const [categories, events] = await Promise.all([
    prisma.ticketCategory.findMany({
      include: { event: { select: { id: true, name: true } } },
      orderBy: [{ eventId: "asc" }, { price: "asc" }],
    }),
    prisma.event.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return NextResponse.json({ categories, events });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission(PERMISSION_KEYS.CATEGORIES_MANAGE);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const eventId = Number(body.eventId);
    const name = String(body.name || "").trim();
    const price = Number(body.price);
    const stock = Number(body.stock);

    if (
      !eventId ||
      !name ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      return NextResponse.json(
        { error: "Data kategori tiket tidak valid." },
        { status: 400 }
      );
    }

    const category = await prisma.ticketCategory.create({
      data: {
        eventId,
        name,
        price: Math.round(price),
        stock,
        saleStartDate: body.saleStartDate ? new Date(body.saleStartDate) : null,
        saleEndDate: body.saleEndDate ? new Date(body.saleEndDate) : null,
      },
      include: { event: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error("Create category error:", err);
    return NextResponse.json(
      { error: "Gagal membuat kategori tiket." },
      { status: 500 }
    );
  }
}
