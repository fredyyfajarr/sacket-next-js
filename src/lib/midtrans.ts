import crypto from "crypto";

export function isMidtransConfigured(): boolean {
  return Boolean(
    process.env.MIDTRANS_SERVER_KEY &&
      process.env.MIDTRANS_SERVER_KEY.trim().length > 0 &&
      process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY &&
      process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY.trim().length > 0
  );
}

export function getMidtransSnapBaseUrl(): string {
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return isProd
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
}

export function getMidtransScriptUrl(): string {
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return isProd
    ? "https://app.midtrans.com/snap/snap.js"
    : "https://app.sandbox.midtrans.com/snap/snap.js";
}

export interface CreateMidtransTransactionInput {
  orderNumber: string;
  grossAmount: number;
  customerName: string;
  customerEmail: string;
  itemDetails: Array<{
    id: string;
    price: number;
    quantity: number;
    name: string;
  }>;
  finishUrl: string;
}

export async function createMidtransSnapTransaction(
  input: CreateMidtransTransactionInput
): Promise<{ token: string; redirect_url: string }> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    throw new Error("MIDTRANS_SERVER_KEY belum dikonfigurasi");
  }

  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");
  const response = await fetch(getMidtransSnapBaseUrl(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${authHeader}`,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: input.orderNumber,
        gross_amount: input.grossAmount,
      },
      customer_details: {
        first_name: input.customerName,
        email: input.customerEmail,
      },
      item_details: input.itemDetails,
      callbacks: {
        finish: input.finishUrl,
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Midtrans API error (${response.status}): ${errBody}`);
  }

  return response.json();
}

export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) return false;

  const expected = crypto
    .createHash("sha512")
    .update(`${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected),
      Buffer.from(params.signatureKey)
    );
  } catch {
    return false;
  }
}
