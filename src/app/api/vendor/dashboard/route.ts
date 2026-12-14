import { NextResponse } from "next/server";
import { getServiceSupabaseClient } from "@/lib/supabase";
import { isVendorAuthenticated } from "@/lib/vendorAuth";

export async function GET() {
  const authed = await isVendorAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getServiceSupabaseClient();

  const [ordersRes, menuRes, settingsRes] = await Promise.all([
    supabase
      .from("orders")
      .select("*")
      .eq("payment_status", "paid")
      .order("created_at", { ascending: false }),
    supabase
      .from("menu_items")
      .select("*")
      .order("created_at", { ascending: true }),
    supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  if (ordersRes.error || menuRes.error || settingsRes.error) {
    return NextResponse.json(
      { error: "Failed to load vendor dashboard data." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    orders: ordersRes.data ?? [],
    menuItems: menuRes.data ?? [],
    storeSettings: settingsRes.data,
  });
}
