"use client";

import { useState } from "react";
import { Plus, Minus, ShoppingBag } from "lucide-react";
import { formatNairaFromKobo } from "@/lib/format";
import type { MenuAddon, MenuItem } from "@/lib/types";

interface DishCardProps {
  item: MenuItem;
  storeOpen: boolean;
  quantityInCart: number;
  isLcpCandidate?: boolean;
  onAddToCart: (item: MenuItem, selectedAddons: MenuAddon[]) => void;
  onDecrementSimple?: (menuItemId: string) => void;
}

export function DishCard({
  item,
  storeOpen,
  quantityInCart,
  isLcpCandidate = false,
  onAddToCart,
  onDecrementSimple,
}: DishCardProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [imgFailed, setImgFailed] = useState(false);

  const canOrder = item.is_available && storeOpen;
  const addons = Array.isArray(item.addons) ? item.addons : [];
  const hasAddons = addons.length > 0;

  const selectedAddons = addons.filter((a) => selectedIds.includes(a.id));
  const unitTotal =
    item.price + selectedAddons.reduce((sum, a) => sum + a.price, 0);

  function toggleAddon(addonId: string) {
    if (!canOrder) return;
    setSelectedIds((prev) =>
      prev.includes(addonId)
        ? prev.filter((id) => id !== addonId)
        : [...prev, addonId]
    );
  }

  function handleAdd() {
    if (!canOrder) return;
    onAddToCart(item, selectedAddons);
    if (selectedIds.length > 0) {
      setSelectedIds([]);
    }
  }

  const showImage = Boolean(item.image_url) && !imgFailed;

  return (
    <li
      className={`overflow-hidden rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] transition-opacity ${
        item.is_available ? "" : "opacity-65"
      }`}
    >
      {showImage && (
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#2B140E]/5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.image_url!}
            alt={item.name}
            fetchPriority={isLcpCandidate ? "high" : undefined}
            loading={isLcpCandidate ? undefined : "lazy"}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
          {!item.is_available && (
            <span className="absolute right-3 top-3 rounded-full bg-[#2B140E] px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#FFFFFF]">
              Sold Out
            </span>
          )}
        </div>
      )}

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold leading-snug text-[#2B140E]">
              {item.name}
            </h3>
            {item.description && (
              <p className="mt-1 text-sm leading-relaxed text-[#2B140E]/75">
                {item.description}
              </p>
            )}
          </div>

          <div className="shrink-0 text-right">
            <p className="text-base font-extrabold tabular-nums text-[#2B140E]">
              {formatNairaFromKobo(item.price)}
            </p>
            {!item.is_available && !showImage && (
              <span className="mt-1 inline-block rounded-full bg-[#2B140E]/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#2B140E]">
                Sold Out
              </span>
            )}
            {quantityInCart > 0 && (
              <span className="mt-1 inline-block rounded-full bg-[#15803D]/12 px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                {quantityInCart} in cart
              </span>
            )}
          </div>
        </div>

        {/* Optional Add-ons */}
        {hasAddons && (
          <fieldset
            disabled={!canOrder}
            className="mt-3 border-t border-[#2B140E]/10 pt-3"
          >
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#2B140E]/60">
              Optional Extras
            </legend>
            <div className="space-y-1.5">
              {addons.map((addon) => {
                const checked = selectedIds.includes(addon.id);
                return (
                  <label
                    key={addon.id}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm transition-colors ${
                      checked
                        ? "border-[#C85A17] bg-[#FFFFFF]"
                        : "border-[#2B140E]/10 bg-[#FFFFFF]/70"
                    } ${canOrder ? "cursor-pointer" : "cursor-not-allowed"}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!canOrder}
                        onChange={() => toggleAddon(addon.id)}
                        className="h-4 w-4 rounded accent-[#C85A17]"
                      />
                      <span className="font-medium text-[#2B140E]">
                        {addon.name}
                      </span>
                    </span>
                    <span className="font-bold tabular-nums text-[#C85A17]">
                      +{formatNairaFromKobo(addon.price)}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {/* Action Row */}
        <div className="mt-4 flex items-center justify-end gap-2">
          {!item.is_available ? (
            <button
              type="button"
              disabled
              className="w-full cursor-not-allowed rounded-xl bg-[#2B140E]/10 px-4 py-2.5 text-sm font-bold text-[#2B140E]/55"
            >
              Sold Out
            </button>
          ) : !storeOpen ? (
            <button
              type="button"
              disabled
              className="w-full cursor-not-allowed rounded-xl bg-[#2B140E]/10 px-4 py-2.5 text-sm font-bold text-[#2B140E]/55"
            >
              Store Closed
            </button>
          ) : !hasAddons && quantityInCart > 0 && onDecrementSimple ? (
            <div className="flex w-full items-center justify-between rounded-xl border border-[#C85A17]/30 bg-[#FFFFFF] px-2 py-1.5">
              <button
                type="button"
                onClick={() => onDecrementSimple(item.id)}
                aria-label={`Remove one ${item.name}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FAF7F2] text-[#2B140E] active:scale-95"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-bold tabular-nums text-[#2B140E]">
                {quantityInCart} in cart
              </span>
              <button
                type="button"
                onClick={handleAdd}
                aria-label={`Add one more ${item.name}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#C85A17] text-[#FFFFFF] active:scale-95"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAdd}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C85A17] px-4 py-3 text-sm font-bold text-[#FFFFFF] shadow-sm transition-transform active:scale-[0.99]"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Add to Cart</span>
              <span className="tabular-nums opacity-95">
                • {formatNairaFromKobo(unitTotal)}
              </span>
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
