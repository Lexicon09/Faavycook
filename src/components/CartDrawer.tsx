"use client";

import { useEffect, useId, useRef } from "react";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import {
  type CartItem,
  getCartItemUnitTotal,
  getCartSubtotal,
} from "@/lib/cart";
import { formatNairaFromKobo } from "@/lib/format";

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  flatDeliveryFee: number;
  storeOpen: boolean;
  onClose: () => void;
  onUpdateQuantity: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
}

export function CartDrawer({
  isOpen,
  items,
  flatDeliveryFee,
  storeOpen,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
}: CartDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const subtotal = getCartSubtotal(items);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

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

  return (
    <dialog
      ref={dialogRef}
      // eslint-disable-next-line react/no-unknown-property
      closedby="any"
      aria-labelledby={titleId}
      className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto w-full max-w-md rounded-t-3xl bg-[#FFFFFF] p-0 text-[#2B140E] shadow-2xl max-h-[88dvh]"
    >
      <div className="flex max-h-[88dvh] flex-col">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#2B140E]/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#C85A17]" />
            <h1 id={titleId} className="text-lg font-extrabold tracking-tight">
              Your Cart
            </h1>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close cart"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF7F2] text-[#2B140E] hover:bg-[#2B140E]/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-base font-bold text-[#2B140E]">
                Your cart is empty
              </p>
              <p className="mt-1 text-sm text-[#2B140E]/65">
                Pick a dish from the menu to get started.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => {
                const lineTotal = getCartItemUnitTotal(item) * item.quantity;
                return (
                  <li
                    key={item.cartKey}
                    className="rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold leading-snug text-[#2B140E]">
                          {item.name}
                        </p>
                        {item.addons.length > 0 && (
                          <ul className="mt-1 space-y-0.5 text-xs text-[#2B140E]/75">
                            {item.addons.map((addon) => (
                              <li key={addon.id}>
                                + {addon.name} (
                                {formatNairaFromKobo(addon.price)})
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.cartKey)}
                        aria-label={`Remove ${item.name} from cart`}
                        className="rounded-lg p-1.5 text-[#2B140E]/50 hover:bg-[#2B140E]/10 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-2 rounded-xl border border-[#2B140E]/10 bg-[#FFFFFF] p-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.cartKey, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FAF7F2] text-[#2B140E] active:scale-95"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[1.5rem] text-center text-sm font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.cartKey, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FAF7F2] text-[#2B140E] active:scale-95"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="text-sm font-extrabold tabular-nums text-[#2B140E]">
                        {formatNairaFromKobo(lineTotal)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Summary Footer */}
        {items.length > 0 && (
          <div className="border-t border-[#2B140E]/10 bg-[#FAF7F2] px-5 py-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#2B140E]/80">
                <span>Food Subtotal</span>
                <span className="font-bold tabular-nums text-[#2B140E]">
                  {formatNairaFromKobo(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#2B140E]/80">
                <span>Flat Delivery Fee</span>
                <span className="font-bold tabular-nums text-[#2B140E]">
                  {formatNairaFromKobo(flatDeliveryFee)}
                </span>
              </div>
            </div>

            {!storeOpen ? (
              <p className="mt-3 rounded-xl bg-[#2B140E]/10 px-3 py-2.5 text-center text-xs font-semibold text-[#2B140E]">
                Store is currently closed for new orders.
              </p>
            ) : (
              <p className="mt-3 rounded-xl border border-[#C85A17]/20 bg-[#FFFFFF] px-3 py-2.5 text-center text-xs font-medium text-[#2B140E]/75">
                Delivery details &amp; Paystack checkout will be connected in
                Phase 3.
              </p>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
