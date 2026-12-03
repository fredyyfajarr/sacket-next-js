import { NextRequest, NextResponse } from "next/server";
import { PromoType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(PERMISSION_KEYS.PROMOS_MANAGE);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const promoId = Number(id);
    const body = await request.json();

    const existing = await prisma.promoCode.findUnique({ where: { id: promoId } });
    if (!existing) {
      return NextResponse.json({ error: "Kode promo tidak ditemukan." }, { status: 404 });
    }

    const updated = await prisma.promoCode.update({
      where: { id: promoId },
      data: {
        code:
          body.code !== undefined
            ? String(body.code).trim().toUpperCase()
            : existing.code,
        type:
          body.type !== undefined
            ? body.type === "percentage"
              ? PromoType.percentage
              : PromoType.fixed
            : existing.type,
        value:
          body.value !== undefined ? Math.round(Number(body.value)) : existing.value,
        maxUses:
          body.maxUses !== undefined
            ? body.maxUses === "" || body.maxUses === null
              ? null
              : Number(body.maxUses)
            : existing.maxUses,
        expiresAt:
          body.expiresAt !== undefined
            ? body.expiresAt
              ? new Date(body.expiresAt)
              : null
            : existing.expiresAt,
        isActive:
          body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive,
      },
    });

    return NextResponse.json({ promo: updated });
  } catch (err) {
    console.error("Update promo error:", err);
    return NextResponse.json(
      { error: "Gagal mengubah kode promo." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(PERMISSION_KEYS.PROMOS_MANAGE);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    await prisma.promoCode.delete({ where: { id: Number(id) } });
    return NextResponse.json({ message: "Kode promo berhasil dihapus." });
  } catch (err) {
    console.error("Delete promo error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus kode promo." },
      { status: 500 }
    );
  }
}
