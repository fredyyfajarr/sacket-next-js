import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const code = String(body.code || "").trim().toUpperCase();

    if (!code) {
      return NextResponse.json(
        { valid: false, message: "Masukkan kode promo terlebih dahulu." },
        { status: 400 }
      );
    }

    const promo = await prisma.promoCode.findUnique({ where: { code } });

    if (!promo || !promo.isActive) {
      return NextResponse.json({
        valid: false,
        message: "Kode promo tidak ditemukan atau tidak aktif.",
      });
    }

    if (promo.expiresAt && promo.expiresAt.getTime() < Date.now()) {
      return NextResponse.json({
        valid: false,
        message: "Kode promo sudah kadaluarsa.",
      });
    }

    if (promo.maxUses !== null && promo.uses >= promo.maxUses) {
      return NextResponse.json({
        valid: false,
        message: "Kuota penggunaan kode promo sudah habis.",
      });
    }

    return NextResponse.json({
      valid: true,
      message: "Kode promo berhasil diterapkan!",
      promo: {
        id: promo.id,
        code: promo.code,
        type: promo.type,
        value: promo.value,
      },
    });
  } catch (err) {
    console.error("Promo validate error:", err);
    return NextResponse.json(
      { valid: false, message: "Gagal memvalidasi kode promo." },
      { status: 500 }
    );
  }
}
