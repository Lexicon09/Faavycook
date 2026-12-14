import { Suspense } from "react";
import { connection } from "next/server";
import { AlertCircle, Truck, UtensilsCrossed } from "lucide-react";
import { StorefrontClient } from "@/components/StorefrontClient";
import { getPublicSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import type { MenuItem, StoreSettings } from "@/lib/types";

function StaticShellHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-[#2B140E]/10 bg-[#FFFFFF]/95 backdrop-blur">
      <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2B140E] text-[#FAF7F2]">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold leading-none tracking-tight">
              Favycook&apos;s
            </h1>
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#2B140E]/70">
              <Truck className="h-3.5 w-3.5 text-[#C85A17]" />
              Delivery Only
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}

async function LiveStorefront() {
  await connection();

  if (!isSupabaseConfigured()) {
    return (
      <div className="min-h-dvh bg-[#FFFFFF] text-[#2B140E]">
        <StaticShellHeader />
        <main className="mx-auto w-full max-w-md px-4 py-8">
          <div className="rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-[#C85A17]">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <h2 className="text-lg font-bold">Connect Supabase to Preview</h2>
            </div>
            <p className="text-sm leading-relaxed text-[#2B140E]/80">
              Add your Supabase credentials to{" "}
              <code className="rounded bg-[#2B140E]/10 px-1.5 py-0.5 text-xs">
                .env.local
              </code>{" "}
              and run the SQL files in{" "}
              <code className="rounded bg-[#2B140E]/10 px-1.5 py-0.5 text-xs">
                supabase/
              </code>{" "}
              to load live dishes here.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const supabase = getPublicSupabaseClient();

  const [menuResult, settingsResult] = await Promise.all([
    supabase
      .from("menu_items")
      .select("*")
      .order("is_available", { ascending: false })
      .order("created_at", { ascending: true }),
    supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  const error = menuResult.error || settingsResult.error;

  if (error) {
    return (
      <div className="min-h-dvh bg-[#FFFFFF] text-[#2B140E]">
        <StaticShellHeader />
        <main className="mx-auto w-full max-w-md px-4 py-6">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            <p className="font-semibold">Could not load menu from Supabase</p>
            <p className="mt-1 text-xs text-red-800">{error.message}</p>
          </div>
        </main>
      </div>
    );
  }

  const menuItems = (menuResult.data ?? []) as MenuItem[];
  const storeSettings = settingsResult.data as StoreSettings | null;

  return (
    <StorefrontClient menuItems={menuItems} storeSettings={storeSettings} />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#FFFFFF] text-[#2B140E]">
          <StaticShellHeader />
          <main className="mx-auto w-full max-w-md space-y-3 px-4 py-5">
            <div className="h-12 animate-pulse rounded-xl bg-[#FAF7F2]" />
            <div className="h-36 animate-pulse rounded-2xl bg-[#FAF7F2]" />
            <div className="h-36 animate-pulse rounded-2xl bg-[#FAF7F2]" />
          </main>
        </div>
      }
    >
      <LiveStorefront />
    </Suspense>
  );
}
