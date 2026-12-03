import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { PromoType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PERMISSION_KEYS, requireApiAuth, requireApiPermission } from "@/lib/rbac";
import {
  createMidtransSnapTransaction,
  isMidtransConfigured,
} from "@/lib/midtrans";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const orders = await prisma.order.findMany({
    where: { userId: auth.user.id },
    include: {
      event: true,
      promoCode: true,
      items: {
        include: { ticketCategory: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission(PERMISSION_KEYS.TICKETS_PURCHASE);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const eventId = Number(body.eventId);
    const ticketCategoryId = Number(body.ticketCategoryId);
    const quantity = Number(body.quantity);
    const customerName = String(body.customerName || auth.user.name).trim();
    const customerEmail = String(body.customerEmail || auth.user.email).trim();
    const promoCodeInput = String(body.promoCode || "")
      .trim()
      .toUpperCase();

    if (
      !eventId ||
      !ticketCategoryId ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10 ||
      !customerName ||
      !customerEmail
    ) {
      return NextResponse.json(
        { error: "Data pemesanan tidak valid (jumlah tiket 1-10)." },
        { status: 400 }
      );
    }

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      return NextResponse.json(
        { error: "Event tidak ditemukan." },
        { status: 404 }
      );
    }

    const category = await prisma.ticketCategory.findFirst({
      where: { id: ticketCategoryId, eventId: event.id },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Kategori tiket tidak valid untuk event ini." },
        { status: 404 }
      );
    }

    if (category.stock < quantity) {
      return NextResponse.json(
        { error: `Stok tiket tidak mencukupi. Tersisa ${category.stock} tiket.` },
        { status: 400 }
      );
    }

    const subtotal = category.price * quantity;
    let discountAmount = 0;
    let promoId: number | null = null;
    let appliedPromoCode: string | null = null;

    if (promoCodeInput) {
      const promo = await prisma.promoCode.findUnique({
        where: { code: promoCodeInput },
      });

      if (
        promo &&
        promo.isActive &&
        (!promo.expiresAt || promo.expiresAt.getTime() >= Date.now()) &&
        (promo.maxUses === null || promo.uses < promo.maxUses)
      ) {
        if (promo.type === PromoType.percentage) {
          discountAmount = Math.round((subtotal * promo.value) / 100);
        } else {
          discountAmount = promo.value;
        }
        discountAmount = Math.min(discountAmount, subtotal);
        promoId = promo.id;
        appliedPromoCode = promo.code;
      } else {
        return NextResponse.json(
          { error: "Kode promo tidak valid, kadaluarsa, atau kuota habis." },
          { status: 400 }
        );
      }
    }

    const totalPrice = Math.max(0, subtotal - discountAmount);
    const orderNumber = `ORD-${Date.now()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const order = await prisma.$transaction(async (tx) => {
      const createdOrder = await tx.order.create({
        data: {
          userId: auth.user.id,
          eventId: event.id,
          promoCodeId: promoId,
          orderNumber,
          customerName,
          customerEmail,
          subtotal,
          discountAmount,
          totalPrice,
          status: "pending",
        },
      });

      const itemsData = Array.from({ length: quantity }).map((_, idx) => ({
        orderId: createdOrder.id,
        ticketCategoryId: category.id,
        quantity: 1,
        price: category.price,
        uniqueCode: `TCK-${createdOrder.id}-${idx + 1}-${crypto
          .randomBytes(4)
          .toString("hex")
          .toUpperCase()}`,
      }));

      await tx.orderItem.createMany({ data: itemsData });

      return createdOrder;
    }, { maxWait: 15000, timeout: 30000 });

    // Optional Midtrans Snap Token creation when env keys are configured
    let snapToken: string | null = null;
    let snapRedirectUrl: string | null = null;

    if (isMidtransConfigured() && totalPrice > 0) {
      try {
        const baseUrl =
          process.env.NEXT_PUBLIC_APP_URL ||
          request.nextUrl.origin ||
          "http://localhost:3000";

        const itemDetails: Array<{
          id: string;
          price: number;
          quantity: number;
          name: string;
        }> = [
          {
            id: `CAT-${category.id}`,
            price: category.price,
            quantity,
            name: `${category.name} - ${event.name}`.slice(0, 50),
          },
        ];

        if (discountAmount > 0 && appliedPromoCode) {
          itemDetails.push({
            id: `PROMO-${appliedPromoCode}`,
            price: -discountAmount,
            quantity: 1,
            name: `Diskon ${appliedPromoCode}`.slice(0, 50),
          });
        }

        const snap = await createMidtransSnapTransaction({
          orderNumber: order.orderNumber,
          grossAmount: totalPrice,
          customerName,
          customerEmail,
          itemDetails,
          finishUrl: `${baseUrl}/my-tickets/${order.orderNumber}`,
        });

        snapToken = snap.token;
        snapRedirectUrl = snap.redirect_url;

        await prisma.order.update({
          where: { id: order.id },
          data: { snapToken },
        });
      } catch (midtransErr) {
        console.warn("Midtrans Snap fallback to built-in simulator:", midtransErr);
      }
    }

    return NextResponse.json(
      {
        order: {
          ...order,
          snapToken,
          snapRedirectUrl,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json(
      { error: "Gagal membuat pesanan." },
      { status: 500 }
    );
  }
}
