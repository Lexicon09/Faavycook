"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MessageCircle,
  RefreshCw,
  Truck,
  UtensilsCrossed,
} from "lucide-react";
import { CART_STORAGE_KEY } from "@/lib/cart";
import { formatNairaFromKobo } from "@/lib/format";
import type { OrderItemSnapshot, PaymentStatus } from "@/lib/types";

interface ConfirmedOrderData {
  order_number: number;
  customer_name: string;
  delivery_address: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  delivery_fee: number;
  transaction_fee: number;
  total_amount: number;
  paystack_reference: string;
  payment_status: PaymentStatus;
  created_at: string;
}

interface OrderConfirmedClientProps {
  paystackRef: string;
}

const MAX_POLL_ATTEMPTS = 12; // 12 * 2s = 24 seconds
const POLL_INTERVAL_MS = 2000;

export function OrderConfirmedClient({
  paystackRef,
}: OrderConfirmedClientProps) {
  const [order, setOrder] = useState<ConfirmedOrderData | null>(null);
  const [vendorWhatsapp, setVendorWhatsapp] = useState("");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [pollCount, setPollCount] = useState(0);
  const [timedOut, setTimedOut] = useState(false);

  const fetchStatus = useCallback(async () => {
    if (!paystackRef) {
      setNotFound(true);
      setLoading(false);
      return null;
    }

    try {
      const res = await fetch(
        `/api/orders/confirm?ref=${encodeURIComponent(paystackRef)}`,
        { cache: "no-store" }
      );
      if (res.status === 404 || res.status === 400) {
        setNotFound(true);
        setLoading(false);
        return "not_found";
      }
      if (!res.ok) {
        setLoading(false);
        return "error";
      }

      const data = (await res.json()) as {
        order: ConfirmedOrderData;
        vendorWhatsapp?: string;
      };
      setOrder(data.order);
      if (data.vendorWhatsapp) {
        setVendorWhatsapp(data.vendorWhatsapp);
      }
      setLoading(false);

      if (data.order.payment_status === "paid") {
        try {
          window.localStorage.removeItem(CART_STORAGE_KEY);
        } catch {
          // ignore
        }
      }

      return data.order.payment_status;
    } catch {
      setLoading(false);
      return "error";
    }
  }, [paystackRef]);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function poll(attempt: number) {
      const status = await fetchStatus();
      if (!active) return;

      if (status === "paid" || status === "failed" || status === "not_found") {
        return;
      }

      if (attempt >= MAX_POLL_ATTEMPTS) {
        setTimedOut(true);
        return;
      }

      timer = setTimeout(() => {
        if (!active) return;
        setPollCount(attempt + 1);
        void poll(attempt + 1);
      }, POLL_INTERVAL_MS);
    }

    void poll(0);

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [fetchStatus]);

  function handleManualRetry() {
    setTimedOut(false);
    setLoading(true);
    setPollCount(0);
    void fetchStatus().then((status) => {
      if (status === "pending") {
        setTimedOut(true);
      }
    });
  }

  function buildVendorHelpLink(orderNumber?: number): string | null {
    const clean = vendorWhatsapp.replace(/\D/g, "");
    if (!clean) return null;
    const text = orderNumber
      ? `Hi Favycook's, I have a question about Order #${orderNumber} (Ref: ${paystackRef}).`
      : `Hi Favycook's, I need help confirming my payment (Ref: ${paystackRef}).`;
    return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
  }

  const helpLink = buildVendorHelpLink(order?.order_number);

  return (
    <div className="min-h-dvh bg-[#FFFFFF] text-[#2B140E]">
      {/* Header */}
      <header className="border-b border-[#2B140E]/10 bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2B140E] text-[#FAF7F2]">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-extrabold leading-none tracking-tight">
                Favycook&apos;s
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#2B140E]/70">
                <Truck className="h-3.5 w-3.5 text-[#C85A17]" />
                Delivery Only
              </p>
            </div>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4 py-6">
        {loading && !order ? (
          <div className="rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-8 text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#C85A17]" />
            <h1 className="mt-4 text-lg font-extrabold">
              Checking your order...
            </h1>
            <p className="mt-1 text-sm text-[#2B140E]/70">
              Please wait a moment while we verify your payment.
            </p>
          </div>
        ) : notFound ? (
          <div className="rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-6 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-[#C85A17]" />
            <h1 className="mt-3 text-lg font-extrabold">Order not found</h1>
            <p className="mt-1 text-sm text-[#2B140E]/75">
              We couldn&apos;t find an order matching this payment reference.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-[#2B140E] px-4 py-3 text-sm font-bold text-[#FFFFFF]"
            >
              Back to Menu
            </Link>
          </div>
        ) : order?.payment_status === "paid" ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#15803D]/25 bg-[#15803D]/10 p-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#15803D]" />
              <p className="mt-2 text-xs font-bold uppercase tracking-wider text-[#15803D]">
                Payment Confirmed
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-[#2B140E]">
                Order #{order.order_number}
              </h1>
              <p className="mt-1 text-sm text-[#2B140E]/80">
                Thank you, <span className="font-bold">{order.customer_name}</span>
                ! Favycook&apos;s has received your paid order.
              </p>
            </div>

            {/* Order Details */}
            <div className="rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-4 space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2B140E]/60">
                  Delivering To
                </p>
                <p className="mt-1 text-sm font-medium text-[#2B140E]">
                  {order.delivery_address}
                </p>
              </div>

              <div className="border-t border-[#2B140E]/10 pt-3">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#2B140E]/60">
                  Order Items
                </p>
                <ul className="space-y-2 text-sm">
                  {order.items.map((item, idx) => {
                    const addonsTotal = (item.addons ?? []).reduce(
                      (sum, a) => sum + a.price,
                      0
                    );
                    const lineTotal =
                      (item.unit_price + addonsTotal) * item.quantity;
                    return (
                      <li
                        key={`${item.menu_item_id}-${idx}`}
                        className="flex items-start justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-[#2B140E]">
                            {item.quantity}× {item.name}
                          </p>
                          {item.addons?.length > 0 && (
                            <p className="text-xs text-[#2B140E]/70">
                              Extras:{" "}
                              {item.addons.map((a) => a.name).join(", ")}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 font-bold tabular-nums text-[#2B140E]">
                          {formatNairaFromKobo(lineTotal)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="space-y-1.5 border-t border-[#2B140E]/10 pt-3 text-sm">
                <div className="flex justify-between text-[#2B140E]/75">
                  <span>Food Subtotal</span>
                  <span className="tabular-nums">
                    {formatNairaFromKobo(order.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#2B140E]/75">
                  <span>Flat Delivery Fee</span>
                  <span className="tabular-nums">
                    {formatNairaFromKobo(order.delivery_fee)}
                  </span>
                </div>
                <div className="flex justify-between text-[#2B140E]/75">
                  <span>Paystack Fee</span>
                  <span className="tabular-nums">
                    {formatNairaFromKobo(order.transaction_fee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#2B140E]/10 pt-2 text-base font-extrabold text-[#2B140E]">
                  <span>Total Paid</span>
                  <span className="tabular-nums">
                    {formatNairaFromKobo(order.total_amount)}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-center text-xs font-medium text-[#2B140E]/65">
              All sales are final—orders cannot be cancelled once paid.
            </p>

            <div className="space-y-2.5">
              {helpLink && (
                <a
                  href={helpLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3.5 text-sm font-bold text-[#FFFFFF]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Need help? Message Favycook&apos;s on WhatsApp</span>
                </a>
              )}
              <Link
                href="/"
                className="flex w-full items-center justify-center rounded-xl border border-[#2B140E]/15 bg-[#FAF7F2] px-4 py-3 text-sm font-bold text-[#2B140E]"
              >
                Back to Menu
              </Link>
            </div>
          </div>
        ) : order?.payment_status === "failed" ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-900">
            <AlertCircle className="mx-auto h-9 w-9 text-red-700" />
            <h1 className="mt-3 text-lg font-extrabold">
              Payment not confirmed
            </h1>
            <p className="mt-1 text-sm text-red-800">
              This payment was cancelled or did not go through.
            </p>
            <div className="mt-5 space-y-2.5">
              <Link
                href="/"
                className="flex w-full items-center justify-center rounded-xl bg-[#2B140E] px-4 py-3 text-sm font-bold text-[#FFFFFF]"
              >
                Return to Menu
              </Link>
              {helpLink && (
                <a
                  href={helpLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-300 bg-[#FFFFFF] px-4 py-3 text-sm font-bold text-red-900"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Message Favycook&apos;s on WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        ) : (
          /* Still pending (either actively polling or timed out) */
          <div className="rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-6 text-center">
            {timedOut ? (
              <Clock className="mx-auto h-9 w-9 text-[#C85A17]" />
            ) : (
              <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#C85A17]" />
            )}
            <h1 className="mt-3 text-lg font-extrabold">
              {timedOut
                ? "Still confirming your payment..."
                : "Confirming your payment..."}
            </h1>
            <p className="mt-1 text-sm text-[#2B140E]/75">
              {timedOut
                ? "Paystack hasn't confirmed this payment yet. If you just completed a transfer, tap Check Again in a few seconds."
                : `Waiting for Paystack confirmation (${pollCount}/${MAX_POLL_ATTEMPTS})...`}
            </p>
            <p className="mt-2 text-xs text-[#2B140E]/55">
              Ref: <span className="font-mono">{paystackRef}</span>
            </p>

            <div className="mt-5 space-y-2.5">
              {timedOut && (
                <button
                  type="button"
                  onClick={handleManualRetry}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C85A17] px-4 py-3 text-sm font-bold text-[#FFFFFF]"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Check Again</span>
                </button>
              )}
              {helpLink && (
                <a
                  href={helpLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-[#FFFFFF]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Need help? Message Favycook&apos;s on WhatsApp</span>
                </a>
              )}
              <Link
                href="/"
                className="flex w-full items-center justify-center rounded-xl border border-[#2B140E]/15 bg-[#FFFFFF] px-4 py-3 text-sm font-bold text-[#2B140E]"
              >
                Back to Menu
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
