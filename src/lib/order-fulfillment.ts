import crypto from "crypto";
import { OrderStatus } from "@prisma/client";
import { prisma } from "./prisma";

/**
 * Atomically marks a pending order as paid, decrements ticket category stock,
 * increments promo usage (if applicable), and ensures OrderItem E-Tickets exist.
 * Idempotent and tuned for remote cloud PostgreSQL (avoiding P2028 timeouts).
 */
export async function fulfillOrderPayment(params: {
  orderNumber: string;
  paymentMethod: string;
  fallbackCategoryId?: number;
  fallbackQuantity?: number;
}) {
  const existing = await prisma.order.findUnique({
    where: { orderNumber: params.orderNumber },
    include: {
      event: true,
      promoCode: true,
      items: { include: { ticketCategory: true } },
    },
  });

  if (!existing) {
    throw new Error("ORDER_NOT_FOUND");
  }

  if (existing.status === OrderStatus.paid) {
    return existing;
  }

  if (
    existing.status === OrderStatus.canceled ||
    existing.status === OrderStatus.expired
  ) {
    throw new Error("ORDER_INVALID_STATUS");
  }

  const categoryCounts = new Map<number, number>();
  if (existing.items.length > 0) {
    for (const item of existing.items) {
      categoryCounts.set(
        item.ticketCategoryId,
        (categoryCounts.get(item.ticketCategoryId) ?? 0) + item.quantity
      );
    }
  } else if (params.fallbackCategoryId && params.fallbackQuantity) {
    categoryCounts.set(params.fallbackCategoryId, params.fallbackQuantity);
  }

  await prisma.$transaction(
    async (tx) => {
      const claim = await tx.order.updateMany({
        where: { id: existing.id, status: OrderStatus.pending },
        data: {
          status: OrderStatus.paid,
          paymentMethod: params.paymentMethod,
          paidAt: new Date(),
        },
      });

      // Another concurrent webhook/request already claimed this order
      if (claim.count === 0) {
        return;
      }

      for (const [categoryId, qty] of categoryCounts.entries()) {
        const stockUpdate = await tx.ticketCategory.updateMany({
          where: { id: categoryId, stock: { gte: qty } },
          data: { stock: { decrement: qty } },
        });

        if (stockUpdate.count === 0) {
          throw new Error("INSUFFICIENT_STOCK");
        }

        if (existing.items.length === 0) {
          const category = await tx.ticketCategory.findUnique({
            where: { id: categoryId },
          });
          if (!category) throw new Error("CATEGORY_NOT_FOUND");

          const itemsToCreate = Array.from({ length: qty }).map((_, idx) => ({
            orderId: existing.id,
            ticketCategoryId: categoryId,
            quantity: 1,
            price: category.price,
            uniqueCode: `TCK-${existing.id}-${idx + 1}-${crypto
              .randomBytes(4)
              .toString("hex")
              .toUpperCase()}`,
          }));
          await tx.orderItem.createMany({ data: itemsToCreate });
        }
      }

      if (existing.promoCodeId) {
        await tx.promoCode.update({
          where: { id: existing.promoCodeId },
          data: { uses: { increment: 1 } },
        });
      }
    },
    { maxWait: 15000, timeout: 30000 }
  );

  return prisma.order.findUniqueOrThrow({
    where: { id: existing.id },
    include: {
      event: true,
      promoCode: true,
      items: { include: { ticketCategory: true } },
    },
  });
}
