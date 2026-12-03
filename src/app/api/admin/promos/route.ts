import { NextRequest, NextResponse } from "next/server";
import { PromoType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function GET() {
  const auth = await requireApiPermission(PERMISSION_KEYS.PROMOS_MANAGE);
  if (auth.error) return auth.error;

  const promos = await prisma.promoCode.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ promos });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission(PERMISSION_KEYS.PROMOS_MANAGE);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const code = String(body.code || "").trim().toUpperCase();
    const type = body.type === "percentage" ? PromoType.percentage : PromoType.fixed;
    const value = Math.round(Number(body.value));
    const maxUses =
      body.maxUses !== undefined && body.maxUses !== "" && body.maxUses !== null
        ? Number(body.maxUses)
        : null;
    const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;

    if (!code || !Number.isFinite(value) || value <= 0) {
      return NextResponse.json(
        { error: "Kode promo dan nilai diskon wajib valid." },
        { status: 400 }
      );
    }

    if (type === PromoType.percentage && value > 100) {
      return NextResponse.json(
        { error: "Diskon persentase maksimal 100%." },
        { status: 400 }
      );
    }

    const exists = await prisma.promoCode.findUnique({ where: { code } });
    if (exists) {
      return NextResponse.json(
        { error: "Kode promo sudah terdaftar." },
        { status: 409 }
      );
    }

    const promo = await prisma.promoCode.create({
      data: { code, type, value, maxUses, expiresAt, isActive },
    });

    return NextResponse.json({ promo }, { status: 201 });
  } catch (err) {
    console.error("Create promo error:", err);
    return NextResponse.json(
      { error: "Gagal membuat kode promo." },
      { status: 500 }
    );
  }
}
