import { NextRequest, NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { fulfillOrderPayment } from "@/lib/order-fulfillment";
import { verifyMidtransSignature } from "@/lib/midtrans";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();

    const orderId = String(payload.order_id || "");
    const transactionStatus = String(payload.transaction_status || "");
    const statusCode = String(payload.status_code || "");
    const grossAmount = String(payload.gross_amount || "");
    const signatureKey = String(payload.signature_key || "");
    const paymentType = String(payload.payment_type || "midtrans");
    const fraudStatus = String(payload.fraud_status || "");

    // Handle Midtrans Dashboard "Test notification URL" ping
    if (orderId.startsWith("payment_notif_test")) {
      return NextResponse.json({ message: "OK", test: true });
    }

    if (!orderId || !transactionStatus || !statusCode || !grossAmount || !signatureKey) {
      return NextResponse.json({ message: "Bad Request" }, { status: 400 });
    }

    if (process.env.MIDTRANS_SERVER_KEY) {
      const validSig = verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount,
        signatureKey,
      });

      if (!validSig) {
        return NextResponse.json({ message: "Invalid signature" }, { status: 403 });
      }
    }

    if (
      transactionStatus === "settlement" ||
      (transactionStatus === "capture" &&
        !(paymentType === "credit_card" && fraudStatus === "challenge"))
    ) {
      try {
        await fulfillOrderPayment({
          orderNumber: orderId,
          paymentMethod: `Midtrans (${paymentType})`,
        });
      } catch (err) {
        if (err instanceof Error && err.message === "ORDER_NOT_FOUND") {
          return NextResponse.json({ message: "Order not found", order_id: orderId }, { status: 200 });
        }
        throw err;
      }
    } else if (
      ["cancel", "expire", "deny", "failure"].includes(transactionStatus)
    ) {
      await prisma.order.updateMany({
        where: { orderNumber: orderId, status: OrderStatus.pending },
        data: {
          status:
            transactionStatus === "expire"
              ? OrderStatus.expired
              : OrderStatus.canceled,
        },
      });
    }

    return NextResponse.json({ message: "OK", order_id: orderId });
  } catch (err) {
    console.error("Midtrans webhook error:", err);
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
