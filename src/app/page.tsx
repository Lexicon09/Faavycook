import { Suspense } from "react";
import { connection } from "next/server";
import { UtensilsCrossed, Truck, CheckCircle2, AlertCircle } from "lucide-react";
import { formatNairaFromKobo } from "@/lib/format";
import { getPublicSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import type { MenuItem, StoreSettings } from "@/lib/types";

async function LiveMenuSection() {
  await connection();

  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-6 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-[#C85A17]">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <h2 className="text-lg font-bold">Connect Supabase to Preview</h2>
        </div>
        <p className="text-sm text-[#2B140E]/80 leading-relaxed">
          Your Next.js app and database schema are ready. Add your Supabase
          credentials to{" "}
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
  const menuItems = (menuResult.data ?? []) as MenuItem[];
  const storeSettings = settingsResult.data as StoreSettings | null;

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
        <p className="font-semibold">Could not load menu from Supabase</p>
        <p className="mt-1 text-xs text-red-800">{error.message}</p>
      </div>
    );
  }

  return (
    <>
      {storeSettings && (
        <div className="mb-5 flex items-center justify-between rounded-xl border border-[#2B140E]/10 bg-[#FAF7F2] px-4 py-3 text-sm">
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                storeSettings.is_store_open ? "bg-[#15803D]" : "bg-[#2B140E]/50"
              }`}
            />
            <span className="font-semibold text-[#2B140E]">
              {storeSettings.is_store_open ? "Open for Orders" : "Store Closed"}
            </span>
          </div>
          <div className="text-right">
            <span className="text-xs text-[#2B140E]/70">Flat Delivery: </span>
            <span className="font-bold tabular-nums text-[#2B140E]">
              {formatNairaFromKobo(storeSettings.flat_delivery_fee)}
            </span>
          </div>
        </div>
      )}

      <section aria-label="Today's Menu" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight">
            Today&apos;s Menu
          </h2>
          <span className="text-xs font-medium text-[#2B140E]/60">
            {menuItems.length} {menuItems.length === 1 ? "dish" : "dishes"}
          </span>
        </div>

        {menuItems.length === 0 ? (
          <div className="rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-6 text-center text-sm text-[#2B140E]/70">
            No dishes found yet. Run{" "}
            <code className="rounded bg-[#2B140E]/10 px-1 py-0.5 text-xs">
              supabase/seed.sql
            </code>{" "}
            in Supabase to add sample dishes.
          </div>
        ) : (
          <ul className="space-y-3.5">
            {menuItems.map((item) => (
              <li
                key={item.id}
                className={`rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-4 transition-opacity ${
                  item.is_available ? "" : "opacity-65"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold leading-snug">
                      {item.name}
                    </h3>
                    {item.description && (
                      <p className="mt-1 text-sm text-[#2B140E]/75 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-base font-extrabold tabular-nums text-[#2B140E]">
                      {formatNairaFromKobo(item.price)}
                    </p>
                    {item.is_available ? (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#15803D]/10 px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                        <CheckCircle2 className="h-3 w-3" />
                        Available
                      </span>
                    ) : (
                      <span className="mt-1 inline-block rounded-full bg-[#2B140E]/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#2B140E]">
                        Sold Out
                      </span>
                    )}
                  </div>
                </div>

                {Array.isArray(item.addons) && item.addons.length > 0 && (
                  <div className="mt-3 border-t border-[#2B140E]/10 pt-2.5">
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[#2B140E]/60">
                      Optional Extras
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.addons.map((addon) => (
                        <span
                          key={addon.id}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#2B140E]/10 bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#2B140E]/85"
                        >
                          <span>{addon.name}</span>
                          <span className="font-bold tabular-nums text-[#C85A17]">
                            +{formatNairaFromKobo(addon.price)}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-[#FFFFFF] text-[#2B140E]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#2B140E]/10 bg-[#FFFFFF]/95 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2B140E] text-[#FAF7F2]">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight leading-none">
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

      <main className="mx-auto w-full max-w-md px-4 py-5">
        <Suspense
          fallback={
            <div className="space-y-3">
              <div className="h-12 animate-pulse rounded-xl bg-[#FAF7F2]" />
              <div className="h-28 animate-pulse rounded-2xl bg-[#FAF7F2]" />
              <div className="h-28 animate-pulse rounded-2xl bg-[#FAF7F2]" />
            </div>
          }
        >
          <LiveMenuSection />
        </Suspense>
      </main>
    </div>
  );
}
