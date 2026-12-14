import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabaseClient } from "@/lib/supabase";
import { isVendorAuthenticated } from "@/lib/vendorAuth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isVendorAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as { fulfillment_status?: string };

  if (
    body.fulfillment_status !== "new" &&
    body.fulfillment_status !== "delivered"
  ) {
    return NextResponse.json(
      { error: "Invalid fulfillment status." },
      { status: 400 }
    );
  }

  const supabase = getServiceSupabaseClient();
  const { data, error } = await supabase
    .from("orders")
    .update({ fulfillment_status: body.fulfillment_status })
    .eq("id", id)
    .eq("payment_status", "paid")
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: "Could not update order status." },
      { status: 500 }
    );
  }

  return NextResponse.json({ order: data });
}
