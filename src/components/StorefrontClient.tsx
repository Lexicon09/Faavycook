"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  X,
} from "lucide-react";
import {
  buildCartKey,
  CART_STORAGE_KEY,
  type CartItem,
  getCartCount,
  getCartSubtotal,
} from "@/lib/cart";
import { formatNairaFromKobo } from "@/lib/format";
import type { MenuAddon, MenuItem, StoreSettings } from "@/lib/types";
import { AddonSelectorModal } from "./AddonSelectorModal";
import { CartDrawer } from "./CartDrawer";
import { DishCard } from "./DishCard";

interface StorefrontClientProps {
  menuItems: MenuItem[];
  storeSettings: StoreSettings | null;
}

const DEFAULT_CATEGORY = "Meals";
const CATEGORY_ORDER = [
  "Combo Deals",
  "Meals",
  "Grills & Proteins",
  "Soups & Sides",
  "Drinks",
];

function normalizeCategory(raw?: string | null): string {
  const trimmed = raw?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_CATEGORY;
}

export function StorefrontClient({
  menuItems,
  storeSettings,
}: StorefrontClientProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [addonModalState, setAddonModalState] = useState<{
    item: MenuItem;
    initialQuantity: number;
  } | null>(null);

  const storeOpen = storeSettings?.is_store_open ?? false;
  const flatDeliveryFee = storeSettings?.flat_delivery_fee ?? 0;

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      try {
        const saved = window.localStorage.getItem(CART_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as CartItem[];
          if (Array.isArray(parsed)) {
            setCart(parsed);
          }
        }
      } catch {
        // Ignore malformed storage
      } finally {
        setCartLoaded(true);
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    if (!cartLoaded) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart, cartLoaded]);

  const categories = useMemo(() => {
    const present = new Set<string>();
    for (const item of menuItems) {
      present.add(normalizeCategory(item.category));
    }
    const ordered = CATEGORY_ORDER.filter((cat) => present.has(cat));
    const extras = Array.from(present).filter(
      (cat) => !CATEGORY_ORDER.includes(cat)
    );
    const allCats = [...ordered, ...extras];
    return ["All", ...(allCats.length > 0 ? allCats : [DEFAULT_CATEGORY])];
  }, [menuItems]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const cat = normalizeCategory(item.category);
      if (activeCategory !== "All" && cat !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = `${item.name} ${item.description ?? ""} ${cat}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [menuItems, activeCategory, normalizedQuery]);

  const groupedSections = useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    for (const item of filteredItems) {
      const cat = normalizeCategory(item.category);
      const list = map.get(cat);
      if (list) {
        list.push(item);
      } else {
        map.set(cat, [item]);
      }
    }

    const entries = Array.from(map.entries());
    entries.sort(([a], [b]) => {
      const idxA = CATEGORY_ORDER.indexOf(a);
      const idxB = CATEGORY_ORDER.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b);
    });
    return entries;
  }, [filteredItems]);

  function handleAddToCart(
    item: MenuItem,
    selectedAddons: MenuAddon[],
    quantity = 1
  ) {
    const safeQty = Math.max(1, quantity);
    const cartKey = buildCartKey(item.id, selectedAddons);
    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === cartKey);
      if (existing) {
        return prev.map((c) =>
          c.cartKey === cartKey ? { ...c, quantity: c.quantity + safeQty } : c
        );
      }
      return [
        ...prev,
        {
          cartKey,
          menuItemId: item.id,
          name: item.name,
          unitPrice: item.price,
          addons: selectedAddons,
          quantity: safeQty,
        },
      ];
    });
  }

  function handleUpdateQuantity(cartKey: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) =>
          c.cartKey === cartKey ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  }

  function handleRemoveItem(cartKey: string) {
    setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
  }

  const totalCount = getCartCount(cart);
  const subtotal = getCartSubtotal(cart);

  function getItemQuantityInCart(menuItemId: string): number {
    return cart
      .filter((c) => c.menuItemId === menuItemId)
      .reduce((sum, c) => sum + c.quantity, 0);
  }

  const isGroupedMode = activeCategory === "All" && !normalizedQuery;

  const lcpItemId = useMemo(() => {
    const orderedItems = isGroupedMode
      ? groupedSections.flatMap(([, items]) => items)
      : filteredItems;
    return orderedItems.find((item) => Boolean(item.image_url))?.id ?? null;
  }, [isGroupedMode, groupedSections, filteredItems]);

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFFFFF] text-[#2B140E]">
      {/* 1. Sticky Top Navbar */}
      <header className="sticky top-0 z-30 h-16 border-b border-[#2B140E]/10 bg-[#FFFFFF]/95 backdrop-blur">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo.webp"
              alt="Favycook's"
              className="h-10 w-auto object-contain sm:h-11"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            aria-label={`Open cart with ${totalCount} items`}
            className="inline-flex items-center gap-2 rounded-full bg-[#2B140E] px-3.5 py-2 text-xs font-bold text-[#FFFFFF] shadow-xs transition hover:bg-[#3d1e15] active:scale-[0.98] sm:px-4 sm:text-sm"
          >
            <ShoppingBag className="h-4 w-4 text-[#FAF7F2]" />
            <span>Cart</span>
            <span className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-[#C85A17] px-1.5 text-[11px] font-extrabold tabular-nums text-[#FFFFFF]">
              {totalCount}
            </span>
          </button>
        </div>
      </header>

      {/* 2. Compact Store Info Strip */}
      <div className="border-b border-[#2B140E]/10 bg-[#FAF7F2]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2.5 text-xs font-medium text-[#2B140E]/80 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#2B140E]">
              <span
                className={`h-2 w-2 rounded-full ${
                  storeOpen ? "bg-[#15803D]" : "bg-[#2B140E]/45"
                }`}
              />
              {storeOpen ? "Open for Orders" : "Currently Closed"}
            </span>

            {storeSettings && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Truck className="h-3.5 w-3.5 text-[#C85A17]" />
                Flat Delivery:{" "}
                <strong className="font-bold text-[#2B140E]">
                  {formatNairaFromKobo(flatDeliveryFee)}
                </strong>
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 text-[#2B140E]/70">
            <ShieldCheck className="h-3.5 w-3.5 text-[#C85A17]" />
            No cancellations once paid
          </span>
        </div>
      </div>

      {/* 3. Opposite Row: Category Filter Pills (Left) & Search Bar (Right) */}
      <div className="sticky top-16 z-20 border-b border-[#2B140E]/10 bg-[#FFFFFF]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          {/* Horizontally Scrollable Category Pills (Left on Desktop, Below Search on Mobile) */}
          <nav
            aria-label="Menu categories"
            className="order-2 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-2 md:order-1"
          >
            {categories.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition sm:text-sm ${
                    isActive
                      ? "bg-[#C85A17] text-[#FFFFFF] shadow-xs"
                      : "border border-[#2B140E]/15 bg-[#FFFFFF] text-[#2B140E] hover:border-[#2B140E]/30 hover:bg-[#FAF7F2]"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </nav>

          {/* Live Search Input (Right on Desktop, Full-Width Top on Mobile) */}
          <div className="order-1 relative w-full shrink-0 md:order-2 md:w-72 lg:w-80">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2B140E]/45"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes, grills..."
              aria-label="Search menu dishes"
              className="w-full rounded-full border border-[#2B140E]/15 bg-[#FAF7F2]/70 py-2 pl-10 pr-9 text-sm text-[#2B140E] placeholder:text-[#2B140E]/45 focus:border-[#C85A17] focus:bg-[#FFFFFF] focus:outline-none"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#2B140E]/60 hover:bg-[#2B140E]/10 hover:text-[#2B140E]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-28 sm:px-6 sm:pb-12 lg:px-8">
        {/* Store Closed Notice */}
        {storeSettings && !storeOpen && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#2B140E]/15 bg-[#FAF7F2] p-4">
            <Store className="mt-0.5 h-5 w-5 shrink-0 text-[#C85A17]" />
            <div>
              <p className="text-sm font-bold text-[#2B140E]">
                Store is currently closed
              </p>
              <p className="mt-0.5 text-xs text-[#2B140E]/75">
                Favycook&apos;s is not taking new orders right now. Please check
                back soon!
              </p>
            </div>
          </div>
        )}

        {/* 4. Categorized / Filtered Product Card Grid */}
        {menuItems.length === 0 ? (
          <div className="rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-8 text-center text-sm text-[#2B140E]/70">
            No dishes on the menu yet. Check back soon!
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-8 text-center">
            <p className="text-base font-bold text-[#2B140E]">
              No matching dishes found
            </p>
            <p className="mt-1 text-xs text-[#2B140E]/70">
              Try a different keyword or switch back to all categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("All");
              }}
              className="mt-4 rounded-full bg-[#C85A17] px-5 py-2 text-xs font-bold text-[#FFFFFF] shadow-xs transition hover:bg-[#b24e12]"
            >
              Clear filters
            </button>
          </div>
        ) : isGroupedMode ? (
          <div className="space-y-10">
            {groupedSections.map(([categoryName, items]) => (
              <section
                key={categoryName}
                aria-labelledby={`category-${categoryName}`}
                className="space-y-4"
              >
                <div className="flex items-baseline justify-between border-b border-[#2B140E]/10 pb-2.5">
                  <h1
                    id={`category-${categoryName}`}
                    className="text-lg font-extrabold tracking-tight text-[#2B140E] sm:text-xl"
                  >
                    {categoryName}
                  </h1>
                  <span className="text-xs font-semibold text-[#2B140E]/55">
                    {items.length} {items.length === 1 ? "dish" : "dishes"}
                  </span>
                </div>

                <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {items.map((item) => (
                    <DishCard
                      key={item.id}
                      item={item}
                      storeOpen={storeOpen}
                      quantityInCart={getItemQuantityInCart(item.id)}
                      isLcpCandidate={item.id === lcpItemId}
                      onAddToCart={handleAddToCart}
                      onOpenAddons={(selectedItem, initialQuantity) =>
                        setAddonModalState({
                          item: selectedItem,
                          initialQuantity,
                        })
                      }
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <section aria-label="Filtered Menu" className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-[#2B140E]/10 pb-2.5">
              <h1 className="text-lg font-extrabold tracking-tight text-[#2B140E] sm:text-xl">
                {normalizedQuery
                  ? activeCategory === "All"
                    ? `Results for "${searchQuery.trim()}"`
                    : `${activeCategory} — "${searchQuery.trim()}"`
                  : activeCategory}
              </h1>
              <span className="text-xs font-semibold text-[#2B140E]/55">
                {filteredItems.length}{" "}
                {filteredItems.length === 1 ? "dish" : "dishes"}
              </span>
            </div>

            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredItems.map((item) => (
                <DishCard
                  key={item.id}
                  item={item}
                  storeOpen={storeOpen}
                  quantityInCart={getItemQuantityInCart(item.id)}
                  isLcpCandidate={item.id === lcpItemId}
                  onAddToCart={handleAddToCart}
                  onOpenAddons={(selectedItem, initialQuantity) =>
                    setAddonModalState({
                      item: selectedItem,
                      initialQuantity,
                    })
                  }
                />
              ))}
            </ul>
          </section>
        )}
      </main>

      {/* 6. Minimal Espresso Footer */}
      <footer className="bg-[#2B140E] text-[#FAF7F2]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#FAF7F2] px-3 py-1.5 shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo.webp"
                alt="Favycook's"
                loading="lazy"
                className="h-9 w-auto object-contain"
              />
            </div>
            <p className="text-xs text-[#FAF7F2]/80">
              Freshly cooked meals, delivered straight to your door.
            </p>
          </div>

          <div className="text-xs text-[#FAF7F2]/70 sm:text-right">
            <p>Delivery Only • Online Payment via Paystack</p>
            <p className="mt-1">
              &copy; {new Date().getFullYear()} Favycook&apos;s. All rights
              reserved.
            </p>
          </div>
        </div>
      </footer>

      {/* Sticky Mobile Bottom Cart Bar */}
      {totalCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#2B140E]/10 bg-[#FFFFFF]/95 px-4 py-3 backdrop-blur sm:hidden">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="flex w-full items-center justify-between rounded-full bg-[#2B140E] px-4 py-3 text-[#FFFFFF] shadow-lg transition-transform active:scale-[0.99]"
          >
            <span className="flex items-center gap-2.5">
              <span className="flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-[#C85A17] px-2 text-xs font-extrabold tabular-nums">
                {totalCount}
              </span>
              <span className="text-sm font-bold">
                View Cart ({totalCount} {totalCount === 1 ? "item" : "items"})
              </span>
            </span>
            <span className="text-sm font-extrabold tabular-nums">
              {formatNairaFromKobo(subtotal)}
            </span>
          </button>
        </div>
      )}

      {/* Optional Add-ons Selector Sheet */}
      <AddonSelectorModal
        key={
          addonModalState
            ? `${addonModalState.item.id}-${addonModalState.initialQuantity}`
            : "closed"
        }
        item={addonModalState?.item ?? null}
        initialQuantity={addonModalState?.initialQuantity ?? 1}
        storeOpen={storeOpen}
        onClose={() => setAddonModalState(null)}
        onConfirm={(selectedItem, selectedAddons, quantity) =>
          handleAddToCart(selectedItem, selectedAddons, quantity)
        }
      />

      {/* 5. Slide-Over Cart & 3-Field Checkout Drawer */}
      <CartDrawer
        isOpen={isDrawerOpen}
        items={cart}
        flatDeliveryFee={flatDeliveryFee}
        storeOpen={storeOpen}
        onClose={() => setIsDrawerOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
      />
    </div>
  );
}
