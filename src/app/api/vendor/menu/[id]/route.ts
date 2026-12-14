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
  const body = (await req.json()) as { is_available?: unknown };

  if (typeof body.is_available !== "boolean") {
    return NextResponse.json(
      { error: "is_available must be a boolean." },
      { status: 400 }
    );
  }

  const supabase = getServiceSupabaseClient();
  const { data, error } = await supabase
    .from("menu_items")
    .update({ is_available: body.is_available })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: "Could not update dish availability." },
      { status: 500 }
    );
  }

  return NextResponse.json({ item: data });
}
