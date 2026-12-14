import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabaseClient } from "@/lib/supabase";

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
    .select(
      "order_number, customer_name, delivery_address, items, subtotal, delivery_fee, transaction_fee, total_amount, paystack_reference, payment_status, created_at"
    )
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

  return NextResponse.json({
    order,
    vendorWhatsapp: process.env.VENDOR_WHATSAPP_NUMBER ?? "",
  });
}
