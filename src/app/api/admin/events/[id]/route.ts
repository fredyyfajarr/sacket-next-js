import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(PERMISSION_KEYS.EVENTS_MANAGE);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const eventId = Number(id);
    const body = await request.json();

    const existing = await prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) {
      return NextResponse.json({ error: "Event tidak ditemukan." }, { status: 404 });
    }

    const name = body.name !== undefined ? String(body.name).trim() : existing.name;
    let slug = existing.slug;
    if (body.slug !== undefined && String(body.slug).trim() !== existing.slug) {
      const candidate = slugify(String(body.slug));
      const conflict = await prisma.event.findFirst({
        where: { slug: candidate, NOT: { id: eventId } },
      });
      slug = conflict ? `${candidate}-${eventId}` : candidate;
    }

    const updated = await prisma.event.update({
      where: { id: eventId },
      data: {
        name,
        slug,
        description:
          body.description !== undefined
            ? String(body.description).trim()
            : existing.description,
        location:
          body.location !== undefined
            ? String(body.location).trim()
            : existing.location,
        startDate: body.startDate ? new Date(body.startDate) : existing.startDate,
        endDate: body.endDate ? new Date(body.endDate) : existing.endDate,
        image: body.image !== undefined ? String(body.image).trim() : existing.image,
        isFeatured:
          body.isFeatured !== undefined
            ? Boolean(body.isFeatured)
            : existing.isFeatured,
      },
      include: { ticketCategories: true },
    });

    return NextResponse.json({ event: updated });
  } catch (err) {
    console.error("Update event error:", err);
    return NextResponse.json({ error: "Gagal mengubah event." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(PERMISSION_KEYS.EVENTS_MANAGE);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    await prisma.event.delete({ where: { id: Number(id) } });
    return NextResponse.json({ message: "Event berhasil dihapus." });
  } catch (err) {
    console.error("Delete event error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus event (pastikan tidak ada relasi orderItem yang terkunci)." },
      { status: 400 }
    );
  }
}
