import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabaseClient } from "@/lib/supabase";

interface PaystackWebhookEvent {
  event?: string;
  data?: {
    reference?: string;
    amount?: number;
    status?: string;
  };
}

export async function POST(req: NextRequest) {
  const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
  if (!paystackSecret) {
    return NextResponse.json(
      { error: "Paystack secret missing" },
      { status: 500 }
    );
  }

  const signature = req.headers.get("x-paystack-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 401 });
  }

  const rawBody = await req.text();
  const expectedHash = crypto
    .createHmac("sha512", paystackSecret)
    .update(rawBody)
    .digest("hex");

  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedHash, "utf8");
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: PaystackWebhookEvent;
  try {
    event = JSON.parse(rawBody) as PaystackWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (event.event === "charge.success" && event.data?.reference) {
    const reference = event.data.reference;
    const paidAmount = Number(event.data.amount ?? 0);
    const supabase = getServiceSupabaseClient();

    const { data: order, error: fetchError } = await supabase
      .from("orders")
      .select("id, payment_status, total_amount")
      .eq("paystack_reference", reference)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json(
        { error: "Database lookup failed" },
        { status: 500 }
      );
    }

    if (!order) {
      return NextResponse.json({ received: true });
    }

    // Idempotent: ignore duplicate webhook once already marked paid
    if (order.payment_status === "paid") {
      return NextResponse.json({ received: true, alreadyPaid: true });
    }

    if (paidAmount < order.total_amount) {
      return NextResponse.json(
        { error: "Paid amount mismatch" },
        { status: 400 }
      );
    }

    const { error: updateError } = await supabase
      .from("orders")
      .update({ payment_status: "paid" })
      .eq("id", order.id)
      .eq("payment_status", "pending");

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to update order" },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ received: true });
}
