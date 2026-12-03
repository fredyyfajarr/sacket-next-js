import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function GET() {
  const auth = await requireApiPermission(PERMISSION_KEYS.EVENTS_MANAGE);
  if (auth.error) return auth.error;

  const events = await prisma.event.findMany({
    include: {
      ticketCategories: true,
      _count: { select: { orders: true } },
    },
    orderBy: { startDate: "asc" },
  });

  return NextResponse.json({ events });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission(PERMISSION_KEYS.EVENTS_MANAGE);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const location = String(body.location || "").trim();
    const startDate = new Date(body.startDate);
    const endDate = new Date(body.endDate);
    const image = String(body.image || "/images/event-1.jpg").trim();
    const isFeatured = Boolean(body.isFeatured);

    if (
      !name ||
      !description ||
      !location ||
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime())
    ) {
      return NextResponse.json(
        { error: "Semua field wajib event harus diisi dengan format valid." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(body.slug ? String(body.slug) : name) || `event-${Date.now()}`;
    const existingSlug = await prisma.event.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const event = await prisma.event.create({
      data: {
        name,
        slug,
        description,
        location,
        startDate,
        endDate,
        image,
        isFeatured,
      },
      include: { ticketCategories: true },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    console.error("Create event error:", err);
    return NextResponse.json(
      { error: "Gagal membuat event." },
      { status: 500 }
    );
  }
}
