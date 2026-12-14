import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabaseClient } from "@/lib/supabase";

const ORDER_SELECT_FIELDS =
  "order_number, customer_name, delivery_address, items, subtotal, delivery_fee, transaction_fee, total_amount, paystack_reference, payment_status, created_at";

interface PaystackVerifyResponse {
  status?: boolean;
  data?: {
    status?: string;
    amount?: number;
  };
}

export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref")?.trim();
  if (!ref) {
    return NextResponse.json(
      { error: "Missing payment reference." },
      { status: 400 }
    );
  }

  const supabase = getServiceSupabaseClient();
  const { data: order, error } = await supabase
    .from("orders")
    .select(ORDER_SELECT_FIELDS)
    .eq("paystack_reference", ref)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Could not check order status." },
      { status: 500 }
    );
  }

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  let resolvedOrder = order;

  // Direct server-side Paystack verification when order is still pending
  // (ensures immediate confirmation on localhost without webhooks and in production)
  const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;
  if (resolvedOrder.payment_status === "pending" && paystackSecretKey) {
    try {
      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(ref)}`,
        {
          headers: {
            Authorization: `Bearer ${paystackSecretKey}`,
          },
          cache: "no-store",
        }
      );

      if (verifyRes.ok) {
        const verifyData = (await verifyRes.json()) as PaystackVerifyResponse;
        if (
          verifyData.status === true &&
          verifyData.data?.status === "success" &&
          typeof verifyData.data.amount === "number" &&
          verifyData.data.amount >= resolvedOrder.total_amount
        ) {
          const { data: updatedOrder } = await supabase
            .from("orders")
            .update({ payment_status: "paid" })
            .eq("paystack_reference", ref)
            .eq("payment_status", "pending")
            .select(ORDER_SELECT_FIELDS)
            .maybeSingle();

          if (updatedOrder) {
            resolvedOrder = updatedOrder;
          } else {
            // Re-fetch in case a concurrent webhook already marked it paid
            const { data: latestOrder } = await supabase
              .from("orders")
              .select(ORDER_SELECT_FIELDS)
              .eq("paystack_reference", ref)
              .maybeSingle();
            if (latestOrder) {
              resolvedOrder = latestOrder;
            }
          }
        }
      }
    } catch {
      // Fall through and return current order state so client can retry/poll
    }
  }

  return NextResponse.json({
    order: resolvedOrder,
    vendorWhatsapp: process.env.VENDOR_WHATSAPP_NUMBER ?? "",
  });
}
