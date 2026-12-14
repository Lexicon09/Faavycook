import { Suspense } from "react";
import { connection } from "next/server";
import { VendorOrdersClient } from "@/components/VendorOrdersClient";
import { getServiceSupabaseClient } from "@/lib/supabase";
import type { MenuItem, Order, StoreSettings } from "@/lib/types";
import { isVendorAuthenticated } from "@/lib/vendorAuth";

async function VendorOrdersContent() {
  await connection();

  const authenticated = await isVendorAuthenticated();
  if (!authenticated) {
    return (
      <VendorOrdersClient
        initialAuthenticated={false}
        initialOrders={[]}
        initialMenuItems={[]}
        initialStoreSettings={null}
      />
    );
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

  return (
    <VendorOrdersClient
      initialAuthenticated={true}
      initialOrders={(ordersRes.data ?? []) as Order[]}
      initialMenuItems={(menuRes.data ?? []) as MenuItem[]}
      initialStoreSettings={(settingsRes.data as StoreSettings | null) ?? null}
    />
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#FFFFFF] px-4 text-sm font-medium text-[#2B140E]/70">
          Loading vendor orders...
        </div>
      }
    >
      <VendorOrdersContent />
    </Suspense>
  );
}
