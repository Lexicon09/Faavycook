"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import {
  type CartItem,
  getCartItemUnitTotal,
  getCartSubtotal,
} from "@/lib/cart";
import { formatNairaFromKobo, normalizeNigerianPhone } from "@/lib/format";
import { calculatePaystackFeeKobo } from "@/lib/pricing";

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
  const nameId = useId();
  const phoneId = useId();
  const addressId = useId();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const subtotal = getCartSubtotal(items);
  const transactionFee =
    items.length > 0
      ? calculatePaystackFeeKobo(subtotal + flatDeliveryFee)
      : 0;
  const totalPayable =
    items.length > 0 ? subtotal + flatDeliveryFee + transactionFee : 0;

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

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting || items.length === 0 || !storeOpen) return;

    setErrorMsg(null);

    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();
    const trimmedAddress = deliveryAddress.trim();

    if (trimmedName.length < 2) {
      setErrorMsg("Please enter your full name.");
      return;
    }

    if (!normalizeNigerianPhone(trimmedPhone)) {
      setErrorMsg(
        "Enter a valid Nigerian WhatsApp number (e.g. 08012345678)."
      );
      return;
    }

    if (trimmedAddress.length < 5) {
      setErrorMsg("Please enter your full delivery address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: trimmedName,
          customerPhone: trimmedPhone,
          deliveryAddress: trimmedAddress,
          items: items.map((item) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            addonIds: item.addons.map((a) => a.id),
          })),
        }),
      });

      const data = (await res.json()) as {
        authorizationUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.authorizationUrl) {
        setErrorMsg(
          data.error || "Could not start payment. Please try again."
        );
        setIsSubmitting(false);
        return;
      }

      window.location.href = data.authorizationUrl;
    } catch {
      setErrorMsg("Network error. Please check your connection and try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[92dvh] w-full max-w-md rounded-t-3xl bg-[#FFFFFF] p-0 text-[#2B140E] shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:mx-0 sm:h-dvh sm:max-h-dvh sm:rounded-none sm:rounded-l-3xl"
    >
      <div className="flex max-h-[92dvh] flex-col sm:h-full sm:max-h-dvh">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#2B140E]/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#C85A17]" />
            <h1 id={titleId} className="text-lg font-extrabold tracking-tight">
              Your Cart &amp; Checkout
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

        {/* Scrollable Body: Items + 3-Field Form */}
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
            <div className="space-y-5">
              {/* Cart Items */}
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

              {/* Delivery-Only 3-Field Form */}
              <form
                id="favycooks-checkout-form"
                onSubmit={handleCheckoutSubmit}
                className="space-y-3 border-t border-[#2B140E]/10 pt-4"
                noValidate
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[#2B140E]/60">
                  Delivery Details
                </p>

                <div>
                  <label
                    htmlFor={nameId}
                    className="mb-1 block text-xs font-semibold text-[#2B140E]"
                  >
                    Full Name
                  </label>
                  <input
                    id={nameId}
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="e.g. Chinedu Okafor"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    disabled={!storeOpen || isSubmitting}
                    className="w-full rounded-xl border border-[#2B140E]/20 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#2B140E] placeholder:text-[#2B140E]/40 focus:border-[#C85A17] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={phoneId}
                    className="mb-1 block text-xs font-semibold text-[#2B140E]"
                  >
                    WhatsApp Phone Number
                  </label>
                  <input
                    id={phoneId}
                    type="tel"
                    inputMode="tel"
                    required
                    autoComplete="tel"
                    placeholder="e.g. 08012345678"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    disabled={!storeOpen || isSubmitting}
                    className="w-full rounded-xl border border-[#2B140E]/20 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#2B140E] placeholder:text-[#2B140E]/40 focus:border-[#C85A17] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={addressId}
                    className="mb-1 block text-xs font-semibold text-[#2B140E]"
                  >
                    Delivery Address
                  </label>
                  <textarea
                    id={addressId}
                    rows={2}
                    required
                    autoComplete="street-address"
                    placeholder="House number, street, landmark, area"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    disabled={!storeOpen || isSubmitting}
                    className="w-full resize-none rounded-xl border border-[#2B140E]/20 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#2B140E] placeholder:text-[#2B140E]/40 focus:border-[#C85A17] focus:outline-none"
                  />
                </div>

                {/* Fee Breakdown */}
                <div className="space-y-1.5 rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-3.5 text-sm">
                  <div className="flex items-center justify-between text-[#2B140E]/80">
                    <span>Food Subtotal</span>
                    <span className="font-semibold tabular-nums text-[#2B140E]">
                      {formatNairaFromKobo(subtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#2B140E]/80">
                    <span>Flat Delivery Fee</span>
                    <span className="font-semibold tabular-nums text-[#2B140E]">
                      {formatNairaFromKobo(flatDeliveryFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#2B140E]/80">
                    <span>Paystack Transaction Fee</span>
                    <span className="font-semibold tabular-nums text-[#2B140E]">
                      {formatNairaFromKobo(transactionFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#2B140E]/10 pt-2 text-base font-extrabold text-[#2B140E]">
                    <span>Total Payable</span>
                    <span className="tabular-nums">
                      {formatNairaFromKobo(totalPayable)}
                    </span>
                  </div>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-900"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <p className="text-center text-xs font-medium text-[#2B140E]/65">
                  Orders cannot be cancelled once paid.
                </p>

                {!storeOpen ? (
                  <button
                    type="button"
                    disabled
                    className="w-full cursor-not-allowed rounded-full bg-[#2B140E]/15 py-3.5 text-sm font-bold text-[#2B140E]/60"
                  >
                    Store Closed
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C85A17] py-3.5 text-sm font-extrabold text-[#FFFFFF] shadow-sm transition hover:bg-[#b24e12] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Connecting to Paystack...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4" />
                        <span>
                          Pay Now • {formatNairaFromKobo(totalPayable)}
                        </span>
                      </>
                    )}
                  </button>
                )}
              </form>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
