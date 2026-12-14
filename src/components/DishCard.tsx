"use client";

import { useEffect, useRef, useState } from "react";
import { Minus, Plus, UtensilsCrossed } from "lucide-react";
import { formatNairaFromKobo } from "@/lib/format";
import type { MenuAddon, MenuItem } from "@/lib/types";

interface DishCardProps {
  item: MenuItem;
  storeOpen: boolean;
  quantityInCart: number;
  isLcpCandidate?: boolean;
  onAddToCart: (
    item: MenuItem,
    selectedAddons: MenuAddon[],
    quantity: number
  ) => void;
  onOpenAddons: (item: MenuItem, initialQuantity: number) => void;
}

export function DishCard({
  item,
  storeOpen,
  quantityInCart,
  isLcpCandidate = false,
  onAddToCart,
  onOpenAddons,
}: DishCardProps) {
  const [qty, setQty] = useState(1);
  const [imgFailed, setImgFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      const frame = window.requestAnimationFrame(() => setImgFailed(true));
      return () => window.cancelAnimationFrame(frame);
    }
  }, [item.image_url]);

  const canOrder = item.is_available && storeOpen;
  const addons = Array.isArray(item.addons) ? item.addons : [];
  const hasAddons = addons.length > 0;
  const showImage = Boolean(item.image_url) && !imgFailed;

  function handleAddClick() {
    if (!canOrder) return;
    if (hasAddons) {
      onOpenAddons(item, qty);
      return;
    }
    onAddToCart(item, [], qty);
    setQty(1);
  }

  function handleCardTap() {
    if (!canOrder || !hasAddons) return;
    onOpenAddons(item, qty);
  }

  return (
    <li
      className={`group flex flex-col overflow-hidden rounded-2xl border border-[#2B140E]/12 bg-[#FFFFFF] shadow-xs transition hover:border-[#2B140E]/20 hover:shadow-md ${
        item.is_available ? "" : "opacity-70"
      }`}
    >
      {/* Top Dish Image / Branded Plate Placeholder (1:1 Square) */}
      <div
        onClick={handleCardTap}
        className={`relative aspect-square w-full overflow-hidden bg-[#FAF7F2] ${
          canOrder && hasAddons ? "cursor-pointer" : ""
        }`}
      >
        {showImage ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            ref={imgRef}
            key={item.image_url}
            src={item.image_url!}
            alt={item.name}
            fetchPriority={isLcpCandidate ? "high" : undefined}
            loading={isLcpCandidate ? undefined : "lazy"}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#FAF7F2] px-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#2B140E]/12 bg-[#FFFFFF] text-[#C85A17] shadow-2xs">
              <UtensilsCrossed className="h-6 w-6" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2B140E]/45">
              Favycook&apos;s
            </span>
          </div>
        )}

        {quantityInCart > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-[#15803D] px-2.5 py-1 text-[11px] font-bold text-[#FFFFFF] shadow-sm">
            {quantityInCart} in cart
          </span>
        )}

        {!item.is_available && (
          <span className="absolute right-3 top-3 rounded-full bg-[#2B140E] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#FFFFFF] shadow-sm">
            Sold Out
          </span>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <div
          onClick={handleCardTap}
          className={canOrder && hasAddons ? "cursor-pointer" : ""}
        >
          <h3 className="text-base font-bold leading-snug text-[#2B140E]">
            {item.name}
          </h3>

          {item.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#2B140E]/70">
              {item.description}
            </p>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-base font-extrabold tabular-nums text-[#2B140E]">
            {formatNairaFromKobo(item.price)}
          </p>
          {hasAddons && item.is_available && (
            <span className="rounded-full border border-[#C85A17]/20 bg-[#FAF7F2] px-2 py-0.5 text-xs font-medium text-[#C85A17]">
              +{addons.length} {addons.length === 1 ? "extra" : "extras"}
            </span>
          )}
        </div>

        {/* Bottom Action Row */}
        <div className="mt-auto pt-3.5">
          {!item.is_available ? (
            <button
              type="button"
              disabled
              className="w-full cursor-not-allowed rounded-full bg-[#2B140E]/10 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-[#2B140E]/50"
            >
              Sold Out
            </button>
          ) : !storeOpen ? (
            <button
              type="button"
              disabled
              className="w-full cursor-not-allowed rounded-full bg-[#2B140E]/10 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-[#2B140E]/50"
            >
              Store Closed
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-full border border-[#2B140E]/15 bg-[#FAF7F2] p-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty <= 1}
                  aria-label={`Decrease quantity for ${item.name}`}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFFFFF] text-[#2B140E] shadow-2xs transition active:scale-95 disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[1.5rem] text-center text-xs font-extrabold tabular-nums text-[#2B140E]">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(99, q + 1))}
                  aria-label={`Increase quantity for ${item.name}`}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFFFFF] text-[#2B140E] shadow-2xs transition active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddClick}
                className="flex-1 rounded-full bg-[#C85A17] px-4 py-2 text-xs font-extrabold text-[#FFFFFF] shadow-xs transition hover:bg-[#b24e12] active:scale-[0.98]"
              >
                Add
              </button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
