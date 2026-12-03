import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(PERMISSION_KEYS.CATEGORIES_MANAGE);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const categoryId = Number(id);
    const body = await request.json();

    const existing = await prisma.ticketCategory.findUnique({
      where: { id: categoryId },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Kategori tiket tidak ditemukan." },
        { status: 404 }
      );
    }

    const updated = await prisma.ticketCategory.update({
      where: { id: categoryId },
      data: {
        eventId: body.eventId !== undefined ? Number(body.eventId) : existing.eventId,
        name: body.name !== undefined ? String(body.name).trim() : existing.name,
        price:
          body.price !== undefined ? Math.round(Number(body.price)) : existing.price,
        stock: body.stock !== undefined ? Number(body.stock) : existing.stock,
        saleStartDate:
          body.saleStartDate !== undefined
            ? body.saleStartDate
              ? new Date(body.saleStartDate)
              : null
            : existing.saleStartDate,
        saleEndDate:
          body.saleEndDate !== undefined
            ? body.saleEndDate
              ? new Date(body.saleEndDate)
              : null
            : existing.saleEndDate,
      },
      include: { event: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ category: updated });
  } catch (err) {
    console.error("Update category error:", err);
    return NextResponse.json(
      { error: "Gagal mengubah kategori tiket." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(PERMISSION_KEYS.CATEGORIES_MANAGE);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const categoryId = Number(id);

    const usedCount = await prisma.orderItem.count({
      where: { ticketCategoryId: categoryId },
    });
    if (usedCount > 0) {
      return NextResponse.json(
        {
          error:
            "Kategori ini sudah memiliki transaksi tiket terkait sehingga tidak dapat dihapus.",
        },
        { status: 409 }
      );
    }

    await prisma.ticketCategory.delete({ where: { id: categoryId } });
    return NextResponse.json({ message: "Kategori tiket berhasil dihapus." });
  } catch (err) {
    console.error("Delete category error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus kategori tiket." },
      { status: 500 }
    );
  }
}
