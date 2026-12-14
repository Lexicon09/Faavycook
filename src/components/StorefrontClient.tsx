"use client";

import { useEffect, useState } from "react";
import { ShoppingBag, Store, Truck, UtensilsCrossed } from "lucide-react";
import {
  buildCartKey,
  CART_STORAGE_KEY,
  type CartItem,
  getCartCount,
  getCartSubtotal,
} from "@/lib/cart";
import { formatNairaFromKobo } from "@/lib/format";
import type { MenuAddon, MenuItem, StoreSettings } from "@/lib/types";
import { CartDrawer } from "./CartDrawer";
import { DishCard } from "./DishCard";

interface StorefrontClientProps {
  menuItems: MenuItem[];
  storeSettings: StoreSettings | null;
}

export function StorefrontClient({
  menuItems,
  storeSettings,
}: StorefrontClientProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const storeOpen = storeSettings?.is_store_open ?? false;
  const flatDeliveryFee = storeSettings?.flat_delivery_fee ?? 0;

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    if (!cartLoaded) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart, cartLoaded]);

  function handleAddToCart(item: MenuItem, selectedAddons: MenuAddon[]) {
    const cartKey = buildCartKey(item.id, selectedAddons);
    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === cartKey);
      if (existing) {
        return prev.map((c) =>
          c.cartKey === cartKey ? { ...c, quantity: c.quantity + 1 } : c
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
          quantity: 1,
        },
      ];
    });
  }

  function handleDecrementSimple(menuItemId: string) {
    const simpleKey = buildCartKey(menuItemId, []);
    handleUpdateQuantity(simpleKey, -1);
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

  return (
    <div className="min-h-dvh bg-[#FFFFFF] pb-28 text-[#2B140E]">
      {/* Sticky Header */}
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

          {storeSettings && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                storeOpen
                  ? "bg-[#15803D]/10 text-[#15803D]"
                  : "bg-[#2B140E]/10 text-[#2B140E]/75"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  storeOpen ? "bg-[#15803D]" : "bg-[#2B140E]/50"
                }`}
              />
              {storeOpen ? "Open" : "Closed"}
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4 py-5">
        {/* Store Closed Banner */}
        {storeSettings && !storeOpen && (
          <div className="mb-4 flex items-start gap-3 rounded-2xl border border-[#2B140E]/15 bg-[#FAF7F2] p-4">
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

        {/* Delivery Fee Info Bar */}
        {storeSettings && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-[#2B140E]/10 bg-[#FAF7F2] px-4 py-3 text-sm">
            <span className="font-medium text-[#2B140E]/80">
              Flat Delivery Fee
            </span>
            <span className="font-bold tabular-nums text-[#2B140E]">
              {formatNairaFromKobo(flatDeliveryFee)}
            </span>
          </div>
        )}

        {/* Menu List */}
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
              No dishes on the menu yet. Check back soon!
            </div>
          ) : (
            <ul className="space-y-3.5">
              {menuItems.map((item, idx) => (
                <DishCard
                  key={item.id}
                  item={item}
                  storeOpen={storeOpen}
                  quantityInCart={getItemQuantityInCart(item.id)}
                  isLcpCandidate={idx === 0 && Boolean(item.image_url)}
                  onAddToCart={handleAddToCart}
                  onDecrementSimple={handleDecrementSimple}
                />
              ))}
            </ul>
          )}
        </section>
      </main>

      {/* Sticky Bottom Cart Bar */}
      {totalCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#2B140E]/10 bg-[#FFFFFF]/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto max-w-md">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="flex w-full items-center justify-between rounded-2xl bg-[#2B140E] px-4 py-3.5 text-[#FFFFFF] shadow-lg transition-transform active:scale-[0.99]"
            >
              <span className="flex items-center gap-2.5">
                <span className="flex h-7 min-w-[1.75rem] items-center justify-center rounded-full bg-[#C85A17] px-2 text-xs font-extrabold tabular-nums">
                  {totalCount}
                </span>
                <span className="text-sm font-bold">
                  View Cart ({totalCount}{" "}
                  {totalCount === 1 ? "item" : "items"})
                </span>
              </span>
              <span className="text-base font-extrabold tabular-nums">
                {formatNairaFromKobo(subtotal)}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Slide-Up Cart Drawer */}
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
