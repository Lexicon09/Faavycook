import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabaseClient } from "@/lib/supabase";
import { isVendorAuthenticated } from "@/lib/vendorAuth";

export async function PATCH(req: NextRequest) {
  const authed = await isVendorAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as { is_store_open?: unknown };
  if (typeof body.is_store_open !== "boolean") {
    return NextResponse.json(
      { error: "is_store_open must be a boolean." },
      { status: 400 }
    );
  }

  const supabase = getServiceSupabaseClient();
  const { data, error } = await supabase
    .from("store_settings")
    .update({ is_store_open: body.is_store_open })
    .eq("id", 1)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: "Could not update store status." },
      { status: 500 }
    );
  }

  return NextResponse.json({ storeSettings: data });
}
