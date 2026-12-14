"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Minus, Plus, ShoppingBag, UtensilsCrossed, X } from "lucide-react";
import { formatNairaFromKobo } from "@/lib/format";
import type { MenuAddon, MenuItem } from "@/lib/types";

interface AddonSelectorModalProps {
  item: MenuItem | null;
  initialQuantity: number;
  storeOpen: boolean;
  onClose: () => void;
  onConfirm: (
    item: MenuItem,
    selectedAddons: MenuAddon[],
    quantity: number
  ) => void;
}

export function AddonSelectorModal({
  item,
  initialQuantity,
  storeOpen,
  onClose,
  onConfirm,
}: AddonSelectorModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(() => Math.max(1, initialQuantity));
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (item && !dialog.open) {
      dialog.showModal();
    } else if (!item && dialog.open) {
      dialog.close();
    }
  }, [item]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      onClose();
    };
    dialog.addEventListener("close", handleClose);

    // Safari fallback for closedby="any" light-dismiss
    let cleanupOutside: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      cleanupOutside = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupOutside?.();
    };
  }, [onClose]);

  const addons = item && Array.isArray(item.addons) ? item.addons : [];
  const selectedAddons = addons.filter((a) => selectedIds.includes(a.id));
  const unitTotal = item
    ? item.price + selectedAddons.reduce((sum, a) => sum + a.price, 0)
    : 0;
  const lineTotal = unitTotal * quantity;
  const canOrder = Boolean(item?.is_available && storeOpen);

  function toggleAddon(addonId: string) {
    if (!canOrder) return;
    setSelectedIds((prev) =>
      prev.includes(addonId)
        ? prev.filter((id) => id !== addonId)
        : [...prev, addonId]
    );
  }

  function handleConfirm() {
    if (!item || !canOrder) return;
    onConfirm(item, selectedAddons, quantity);
    dialogRef.current?.close();
  }

  const showImage = Boolean(item?.image_url) && !imgFailed;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[90dvh] w-full max-w-md rounded-t-3xl bg-[#FFFFFF] p-0 text-[#2B140E] shadow-2xl sm:inset-0 sm:m-auto sm:rounded-3xl"
    >
      {item && (
        <div className="flex max-h-[90dvh] flex-col">
          {/* Header with Image or Branded Plate */}
          <div className="relative h-44 w-full shrink-0 overflow-hidden bg-[#FAF7F2]">
            {showImage ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={item.image_url!}
                alt={item.name}
                fetchPriority="low"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#2B140E]/45">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#2B140E]/15 bg-[#FFFFFF] text-[#C85A17]">
                  <UtensilsCrossed className="h-6 w-6" />
                </div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#2B140E]/50">
                  Favycook&apos;s Kitchen
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close add-on selector"
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#FFFFFF]/95 text-[#2B140E] shadow-sm transition hover:bg-[#FAF7F2]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable Dish Info & Add-on Checkboxes */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            <div className="flex items-start justify-between gap-3">
              <h1
                id={titleId}
                className="text-lg font-extrabold leading-snug tracking-tight text-[#2B140E]"
              >
                {item.name}
              </h1>
              <span className="shrink-0 text-base font-extrabold tabular-nums text-[#C85A17]">
                {formatNairaFromKobo(item.price)}
              </span>
            </div>

            {item.description && (
              <p className="mt-1.5 text-sm leading-relaxed text-[#2B140E]/75">
                {item.description}
              </p>
            )}

            {addons.length > 0 && (
              <fieldset
                disabled={!canOrder}
                className="mt-4 border-t border-[#2B140E]/10 pt-4"
              >
                <legend className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#2B140E]/60">
                  Optional Add-ons
                </legend>
                <div className="space-y-2">
                  {addons.map((addon) => {
                    const checked = selectedIds.includes(addon.id);
                    return (
                      <label
                        key={addon.id}
                        className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-sm transition-colors ${
                          checked
                            ? "border-[#C85A17] bg-[#FAF7F2]"
                            : "border-[#2B140E]/10 bg-[#FFFFFF] hover:bg-[#FAF7F2]/60"
                        } ${canOrder ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}
                      >
                        <span className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!canOrder}
                            onChange={() => toggleAddon(addon.id)}
                            className="h-4 w-4 rounded accent-[#C85A17]"
                          />
                          <span className="font-semibold text-[#2B140E]">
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
          </div>

          {/* Sticky Bottom Action Bar */}
          <div className="border-t border-[#2B140E]/10 bg-[#FFFFFF] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 rounded-full border border-[#2B140E]/15 bg-[#FAF7F2] p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={!canOrder || quantity <= 1}
                  aria-label="Decrease quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFFFFF] text-[#2B140E] shadow-xs transition active:scale-95 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[2rem] text-center text-sm font-extrabold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  disabled={!canOrder}
                  aria-label="Increase quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFFFFF] text-[#2B140E] shadow-xs transition active:scale-95 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                disabled={!canOrder}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#C85A17] px-5 py-3 text-sm font-extrabold text-[#FFFFFF] shadow-sm transition hover:bg-[#b24e12] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#2B140E]/15 disabled:text-[#2B140E]/50"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>
                  {!item.is_available
                    ? "Sold Out"
                    : !storeOpen
                      ? "Store Closed"
                      : `Add • ${formatNairaFromKobo(lineTotal)}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
