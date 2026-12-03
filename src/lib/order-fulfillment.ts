import crypto from "crypto";
import { OrderStatus } from "@prisma/client";
import { prisma } from "./prisma";

/**
 * Atomically marks a pending order as paid, decrements ticket category stock,
 * increments promo usage (if applicable), and ensures OrderItem E-Tickets exist.
 * Idempotent: safe to call from Payment Simulator, Midtrans Webhook, or Admin confirmation.
 */
export async function fulfillOrderPayment(params: {
  orderNumber: string;
  paymentMethod: string;
  fallbackCategoryId?: number;
  fallbackQuantity?: number;
}) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { orderNumber: params.orderNumber },
      include: { items: true },
    });

    if (!order) {
      throw new Error("ORDER_NOT_FOUND");
    }

    if (order.status === OrderStatus.paid) {
      return tx.order.findUniqueOrThrow({
        where: { id: order.id },
        include: {
          event: true,
          promoCode: true,
          items: { include: { ticketCategory: true } },
        },
      });
    }

    if (order.status === OrderStatus.canceled || order.status === OrderStatus.expired) {
      throw new Error("ORDER_INVALID_STATUS");
    }

    // Group items by ticketCategoryId to decrement stock accurately
    const categoryCounts = new Map<number, number>();
    if (order.items.length > 0) {
      for (const item of order.items) {
        categoryCounts.set(
          item.ticketCategoryId,
          (categoryCounts.get(item.ticketCategoryId) ?? 0) + item.quantity
        );
      }
    } else if (params.fallbackCategoryId && params.fallbackQuantity) {
      categoryCounts.set(params.fallbackCategoryId, params.fallbackQuantity);
    }

    for (const [categoryId, qty] of categoryCounts.entries()) {
      const category = await tx.ticketCategory.findUnique({
        where: { id: categoryId },
      });

      if (!category) {
        throw new Error("CATEGORY_NOT_FOUND");
      }
      if (category.stock < qty) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      await tx.ticketCategory.update({
        where: { id: categoryId },
        data: { stock: { decrement: qty } },
      });

      if (order.items.length === 0) {
        const itemsToCreate = Array.from({ length: qty }).map((_, idx) => ({
          orderId: order.id,
          ticketCategoryId: categoryId,
          quantity: 1,
          price: category.price,
          uniqueCode: `TCK-${order.id}-${idx + 1}-${crypto
            .randomBytes(4)
            .toString("hex")
            .toUpperCase()}`,
        }));
        await tx.orderItem.createMany({ data: itemsToCreate });
      }
    }

    if (order.promoCodeId) {
      await tx.promoCode.update({
        where: { id: order.promoCodeId },
        data: { uses: { increment: 1 } },
      });
    }

    return tx.order.update({
      where: { id: order.id },
      data: {
        status: OrderStatus.paid,
        paymentMethod: params.paymentMethod,
        paidAt: new Date(),
      },
      include: {
        event: true,
        promoCode: true,
        items: { include: { ticketCategory: true } },
      },
    });
  });
}
