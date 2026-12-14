"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Store,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { formatNairaFromKobo } from "@/lib/format";
import type { MenuItem, Order, StoreSettings } from "@/lib/types";

interface VendorOrdersClientProps {
  initialAuthenticated: boolean;
  initialOrders: Order[];
  initialMenuItems: MenuItem[];
  initialStoreSettings: StoreSettings | null;
}

type MobileTab = "orders" | "stock";
type OrderFilter = "new" | "delivered";

function DishThumbnail({
  src,
  alt,
}: {
  src: string | null;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#2B140E]/10 bg-[#FAF7F2] text-[#C85A17]">
        <UtensilsCrossed className="h-4 w-4" />
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-11 w-11 shrink-0 rounded-xl border border-[#2B140E]/10 bg-[#FAF7F2] object-cover"
    />
  );
}

export function VendorOrdersClient({
  initialAuthenticated,
  initialOrders,
  initialMenuItems,
  initialStoreSettings,
}: VendorOrdersClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [pinDigits, setPinDigits] = useState<string[]>(["", "", "", ""]);
  const [pinError, setPinError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const pinInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(initialMenuItems);
  const [storeSettings, setStoreSettings] = useState<StoreSettings | null>(
    initialStoreSettings
  );

  const [mobileTab, setMobileTab] = useState<MobileTab>("orders");
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("new");
  const [stockSearch, setStockSearch] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadDashboard = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false;
    if (!silent) {
      setRefreshing(true);
      setActionError(null);
    }
    try {
      const res = await fetch("/api/vendor/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        if (!silent) {
          setActionError("Could not refresh orders. Please try again.");
        }
        return;
      }
      const data = (await res.json()) as {
        orders: Order[];
        menuItems: MenuItem[];
        storeSettings: StoreSettings | null;
      };
      setOrders(data.orders);
      setMenuItems(data.menuItems);
      setStoreSettings(data.storeSettings);
    } catch {
      if (!silent) {
        setActionError("Network error while refreshing.");
      }
    } finally {
      if (!silent) {
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!authenticated) {
      pinInputRefs.current[0]?.focus();
      return;
    }

    const intervalId = window.setInterval(() => {
      void loadDashboard({ silent: true });
    }, 30_000);

    const handleFocus = () => {
      void loadDashboard({ silent: true });
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [authenticated, loadDashboard]);

  async function handleCopyStorefrontLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setActionError("Could not copy storefront link.");
    }
  }

  function handlePinChange(index: number, rawValue: string) {
    const digitsOnly = rawValue.replace(/\D/g, "");
    if (!digitsOnly) {
      setPinDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (digitsOnly.length > 1) {
      const nextDigits = ["", "", "", ""];
      for (let i = 0; i < 4; i++) {
        nextDigits[i] = digitsOnly[i] ?? "";
      }
      setPinDigits(nextDigits);
      const focusIdx = Math.min(digitsOnly.length, 3);
      pinInputRefs.current[focusIdx]?.focus();
      return;
    }

    setPinDigits((prev) => {
      const next = [...prev];
      next[index] = digitsOnly;
      return next;
    });

    if (index < 3) {
      pinInputRefs.current[index + 1]?.focus();
    }
  }

  function handlePinKeyDown(
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (e.key === "Backspace" && !pinDigits[index] && index > 0) {
      pinInputRefs.current[index - 1]?.focus();
    }
  }

  function handlePinPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (!pasted) return;
    e.preventDefault();
    const nextDigits = ["", "", "", ""];
    for (let i = 0; i < pasted.length; i++) {
      nextDigits[i] = pasted[i];
    }
    setPinDigits(nextDigits);
    pinInputRefs.current[Math.min(pasted.length, 3)]?.focus();
  }

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (unlocking) return;

    const fullPin = pinDigits.join("");
    setPinError(null);
    if (fullPin.length < 4) {
      setPinError("Enter your complete 4-digit PIN.");
      return;
    }

    setUnlocking(true);
    try {
      const res = await fetch("/api/vendor/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: fullPin }),
      });

      const data = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };

      if (!res.ok || !data.authenticated) {
        setPinError(data.error || "Incorrect PIN. Please try again.");
        setPinDigits(["", "", "", ""]);
        pinInputRefs.current[0]?.focus();
        setUnlocking(false);
        return;
      }

      setPinDigits(["", "", "", ""]);
      setAuthenticated(true);
      await loadDashboard();
    } catch {
      setPinError("Network error. Please try again.");
    } finally {
      setUnlocking(false);
    }
  }

  async function handleLock() {
    await fetch("/api/vendor/auth", { method: "DELETE" });
    setAuthenticated(false);
    setOrders([]);
  }

  async function handleToggleStore() {
    if (!storeSettings || busyId === "store") return;
    const nextOpen = !storeSettings.is_store_open;
    const prev = storeSettings;

    setActionError(null);
    setBusyId("store");
    setStoreSettings({ ...storeSettings, is_store_open: nextOpen });

    try {
      const res = await fetch("/api/vendor/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_store_open: nextOpen }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setStoreSettings(prev);
        setActionError("Could not update store status. Reverted.");
      }
    } catch {
      setStoreSettings(prev);
      setActionError("Network error updating store status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleDish(item: MenuItem) {
    if (busyId === item.id) return;
    const nextAvailable = !item.is_available;

    setActionError(null);
    setBusyId(item.id);
    setMenuItems((prev) =>
      prev.map((m) =>
        m.id === item.id ? { ...m, is_available: nextAvailable } : m
      )
    );

    try {
      const res = await fetch(`/api/vendor/menu/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_available: nextAvailable }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setMenuItems((prev) =>
          prev.map((m) =>
            m.id === item.id ? { ...m, is_available: item.is_available } : m
          )
        );
        setActionError(`Could not update ${item.name}. Reverted.`);
      }
    } catch {
      setMenuItems((prev) =>
        prev.map((m) =>
          m.id === item.id ? { ...m, is_available: item.is_available } : m
        )
      );
      setActionError("Network error updating dish availability.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleUpdateFulfillment(
    order: Order,
    nextStatus: "new" | "delivered"
  ) {
    if (busyId === order.id) return;

    setActionError(null);
    setBusyId(order.id);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id ? { ...o, fulfillment_status: nextStatus } : o
      )
    );

    try {
      const res = await fetch(`/api/vendor/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fulfillment_status: nextStatus }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id
              ? { ...o, fulfillment_status: order.fulfillment_status }
              : o
          )
        );
        setActionError(
          `Could not update Order #${order.order_number}. Reverted.`
        );
      }
    } catch {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, fulfillment_status: order.fulfillment_status }
            : o
        )
      );
      setActionError("Network error updating order.");
    } finally {
      setBusyId(null);
    }
  }

  function buildWhatsAppLink(order: Order): string {
    const message = `Hi ${order.customer_name}, we've received your Favycook's Order #${order.order_number} and are preparing it now!`;
    return `https://wa.me/${order.customer_phone}?text=${encodeURIComponent(
      message
    )}`;
  }

  function formatOrderTime(iso: string): string {
    try {
      return new Intl.DateTimeFormat("en-NG", {
        hour: "numeric",
        minute: "2-digit",
        day: "numeric",
        month: "short",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  const activeOrders = useMemo(
    () => orders.filter((o) => o.fulfillment_status !== "delivered"),
    [orders]
  );
  const deliveredOrders = useMemo(
    () => orders.filter((o) => o.fulfillment_status === "delivered"),
    [orders]
  );

  const todaysRevenueKobo = useMemo(() => {
    const todayKey = new Date().toDateString();
    return orders.reduce((sum, o) => {
      if (new Date(o.created_at).toDateString() !== todayKey) {
        return sum;
      }
      return sum + o.subtotal + o.delivery_fee;
    }, 0);
  }, [orders]);

  const availableDishCount = useMemo(
    () => menuItems.filter((item) => item.is_available).length,
    [menuItems]
  );

  const filteredMenuItems = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    if (!q) return menuItems;
    return menuItems.filter((item) =>
      `${item.name} ${item.category ?? ""}`.toLowerCase().includes(q)
    );
  }, [menuItems, stockSearch]);

  // 1. Branded PIN Gate (Locked State)
  if (!authenticated) {
    return (
      <div className="flex min-h-dvh flex-col justify-center bg-[#FFFFFF] px-4 py-10 text-[#2B140E]">
        <div className="mx-auto w-full max-w-sm rounded-3xl border border-[#2B140E]/10 bg-[#FAF7F2] p-7 shadow-sm">
          <div className="flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo.webp"
              alt="Favycook's"
              className="h-12 w-auto object-contain"
            />
          </div>

          <h1 className="mt-5 text-center text-xl font-extrabold tracking-tight text-[#2B140E]">
            Vendor Kitchen Portal
          </h1>
          <p className="mt-1.5 text-center text-xs leading-relaxed text-[#2B140E]/70">
            Enter your 4-digit PIN to view paid orders and manage menu
            availability
          </p>

          <form onSubmit={handlePinSubmit} className="mt-6 space-y-4">
            <fieldset>
              <legend className="sr-only">4-digit Vendor PIN</legend>
              <div className="grid grid-cols-4 gap-2.5">
                {pinDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      pinInputRefs.current[idx] = el;
                    }}
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    autoComplete={idx === 0 ? "one-time-code" : "off"}
                    aria-label={`PIN digit ${idx + 1}`}
                    value={digit}
                    onChange={(e) => handlePinChange(idx, e.target.value)}
                    onKeyDown={(e) => handlePinKeyDown(idx, e)}
                    onPaste={handlePinPaste}
                    disabled={unlocking}
                    className="h-14 w-full rounded-2xl border border-[#2B140E]/20 bg-[#FFFFFF] text-center text-2xl font-extrabold text-[#2B140E] shadow-2xs transition focus:border-[#C85A17] focus:ring-2 focus:ring-[#C85A17]/20 focus:outline-none disabled:opacity-60"
                  />
                ))}
              </div>
            </fieldset>

            {pinError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-900"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
                <span>{pinError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={unlocking}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C85A17] py-3.5 text-sm font-extrabold text-[#FFFFFF] shadow-sm transition hover:bg-[#b24e12] active:scale-[0.99] disabled:opacity-70"
            >
              {unlocking ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Unlocking...</span>
                </>
              ) : (
                <span>Unlock Kitchen</span>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const storeOpen = storeSettings?.is_store_open ?? false;
  const displayedOrders =
    orderFilter === "new" ? activeOrders : deliveredOrders;

  return (
    <div className="min-h-dvh bg-[#FFFFFF] pb-14 text-[#2B140E]">
      {/* 2. Sticky Vendor Top Navbar */}
      <header className="sticky top-0 z-30 h-16 border-b border-[#2B140E]/10 bg-[#FFFFFF]/95 backdrop-blur">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo.webp"
              alt="Favycook's"
              className="h-9 w-auto object-contain sm:h-10"
            />
            <span
              aria-hidden="true"
              className="h-5 w-px bg-[#2B140E]/15"
            />
            <span className="text-xs font-bold tracking-tight text-[#2B140E]/75 sm:text-sm">
              Kitchen Orders
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadDashboard()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2B140E]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-bold text-[#2B140E] transition hover:bg-[#2B140E]/10 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh Orders</span>
            </button>
            <button
              type="button"
              onClick={handleLock}
              aria-label="Lock kitchen portal"
              title="Lock"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2B140E]/15 bg-[#FFFFFF] px-3.5 py-2 text-xs font-bold text-[#2B140E]/80 transition hover:bg-[#FAF7F2]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </div>
      </header>

      {/* Quick Stats Summary Strip */}
      <div className="border-b border-[#2B140E]/10 bg-[#FAF7F2]">
        <div className="mx-auto grid max-w-7xl grid-cols-3 divide-x divide-[#2B140E]/10 px-2 py-3 sm:px-6 lg:px-8">
          <div className="px-2 sm:px-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2B140E]/60">
              Active Paid Orders
            </p>
            <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#2B140E] sm:text-xl">
              {activeOrders.length}
            </p>
          </div>

          <div className="px-2 sm:px-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2B140E]/60">
              Today&apos;s Revenue
            </p>
            <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#15803D] sm:text-xl">
              {formatNairaFromKobo(todaysRevenueKobo)}
            </p>
          </div>

          <div className="px-2 sm:px-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2B140E]/60">
              Available Dishes
            </p>
            <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#2B140E] sm:text-xl">
              {availableDishCount}{" "}
              <span className="text-sm font-semibold text-[#2B140E]/55">
                / {menuItems.length}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Mobile Two-Tab Switcher (< lg) */}
      <div className="sticky top-16 z-20 border-b border-[#2B140E]/10 bg-[#FFFFFF]/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileTab("orders")}
            className={`flex-1 rounded-full px-4 py-2 text-xs font-bold transition ${
              mobileTab === "orders"
                ? "bg-[#C85A17] text-[#FFFFFF] shadow-xs"
                : "border border-[#2B140E]/15 bg-[#FFFFFF] text-[#2B140E]"
            }`}
          >
            Paid Orders ({activeOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("stock")}
            className={`flex-1 rounded-full px-4 py-2 text-xs font-bold transition ${
              mobileTab === "stock"
                ? "bg-[#C85A17] text-[#FFFFFF] shadow-xs"
                : "border border-[#2B140E]/15 bg-[#FFFFFF] text-[#2B140E]"
            }`}
          >
            Menu Stock ({menuItems.length})
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {actionError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            <span>{actionError}</span>
          </div>
        )}

        {/* 3. Two-Tab Mobile / Split-View Desktop Layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Paid Orders Feed */}
          <section
            aria-label="Paid Orders Feed"
            className={`space-y-4 lg:col-span-7 ${
              mobileTab === "orders" ? "block" : "hidden lg:block"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-lg font-extrabold tracking-tight text-[#2B140E] sm:text-xl">
                Paid Orders
              </h1>

              {/* New / Preparing vs Delivered Filter Pills */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOrderFilter("new")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    orderFilter === "new"
                      ? "bg-[#C85A17] text-[#FFFFFF] shadow-xs"
                      : "border border-[#2B140E]/15 bg-[#FFFFFF] text-[#2B140E] hover:bg-[#FAF7F2]"
                  }`}
                >
                  New / Preparing ({activeOrders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setOrderFilter("delivered")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    orderFilter === "delivered"
                      ? "bg-[#2B140E] text-[#FFFFFF] shadow-xs"
                      : "border border-[#2B140E]/15 bg-[#FFFFFF] text-[#2B140E] hover:bg-[#FAF7F2]"
                  }`}
                >
                  Delivered ({deliveredOrders.length})
                </button>
              </div>
            </div>

            {displayedOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-8 text-center">
                <p className="text-sm font-bold text-[#2B140E]">
                  {orderFilter === "new"
                    ? "No new orders to prepare right now—share your storefront link on WhatsApp Status to start receiving orders."
                    : "No delivered orders yet."}
                </p>
                {orderFilter === "new" && (
                  <button
                    type="button"
                    onClick={handleCopyStorefrontLink}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#C85A17] px-5 py-2.5 text-xs font-bold text-[#FFFFFF] shadow-xs transition hover:bg-[#b24e12] active:scale-[0.98]"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Storefront Link</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            ) : (
              <ul className="space-y-4">
                {displayedOrders.map((order) => {
                  const vendorTotal = order.subtotal + order.delivery_fee;
                  return (
                    <li
                      key={order.id}
                      className="space-y-4 rounded-2xl border border-[#2B140E]/10 bg-[#FFFFFF] p-5 shadow-sm"
                    >
                      {/* Header Row */}
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-lg font-extrabold tracking-tight text-[#2B140E]">
                              #{order.order_number}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#15803D]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                              <Check className="h-3 w-3" />
                              PAID
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs font-medium text-[#2B140E]/60">
                            {formatOrderTime(order.created_at)}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-lg font-extrabold tabular-nums text-[#2B140E]">
                            {formatNairaFromKobo(vendorTotal)}
                          </p>
                          <p className="text-[11px] font-medium text-[#2B140E]/55">
                            Food + Delivery
                          </p>
                        </div>
                      </div>

                      {/* Customer & Delivery Box */}
                      <div className="space-y-1.5 rounded-xl bg-[#FAF7F2] p-3.5 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-bold text-[#2B140E]">
                            {order.customer_name}
                          </p>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-[#2B140E]/75">
                            <Phone className="h-3.5 w-3.5 text-[#C85A17]" />+
                            {order.customer_phone}
                          </span>
                        </div>
                        <p className="flex items-start gap-1.5 text-xs leading-relaxed text-[#2B140E]/80">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C85A17]" />
                          <span>{order.delivery_address}</span>
                        </p>
                      </div>

                      {/* Itemized Order List */}
                      <ul className="divide-y divide-[#2B140E]/10 text-sm">
                        {order.items.map((item, idx) => {
                          const addonsSum = (item.addons ?? []).reduce(
                            (s, a) => s + a.price,
                            0
                          );
                          const itemLineTotal =
                            (item.unit_price + addonsSum) * item.quantity;
                          return (
                            <li
                              key={`${item.menu_item_id}-${idx}`}
                              className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-[#2B140E]">
                                  <span className="mr-1.5 font-extrabold text-[#C85A17]">
                                    {item.quantity}x
                                  </span>
                                  {item.name}
                                </p>
                                {item.addons?.length > 0 && (
                                  <ul className="mt-1 space-y-0.5 pl-5 text-xs text-[#2B140E]/70">
                                    {item.addons.map((addon) => (
                                      <li key={addon.id}>+ {addon.name}</li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                              <span className="shrink-0 font-bold tabular-nums text-[#2B140E]/85">
                                {formatNairaFromKobo(itemLineTotal)}
                              </span>
                            </li>
                          );
                        })}
                      </ul>

                      {/* Action Footer */}
                      <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                        <a
                          href={buildWhatsAppLink(order)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 rounded-full bg-[#15803D] px-4 py-3 text-xs font-bold text-[#FFFFFF] shadow-xs transition hover:bg-[#126b33]"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>Message on WhatsApp</span>
                        </a>

                        {orderFilter === "new" ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateFulfillment(order, "delivered")
                            }
                            disabled={busyId === order.id}
                            className="flex items-center justify-center gap-2 rounded-full bg-[#2B140E] px-4 py-3 text-xs font-bold text-[#FFFFFF] shadow-xs transition hover:bg-[#3d1e15] disabled:opacity-60"
                          >
                            <PackageCheck className="h-4 w-4" />
                            <span>Mark Delivered</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateFulfillment(order, "new")
                            }
                            disabled={busyId === order.id}
                            className="flex items-center justify-center gap-2 rounded-full border border-[#2B140E]/20 bg-[#FFFFFF] px-4 py-3 text-xs font-bold text-[#2B140E] transition hover:bg-[#FAF7F2] disabled:opacity-60"
                          >
                            <RotateCcw className="h-4 w-4" />
                            <span>Move to Preparing</span>
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Right Column: Menu Stock / Sold-Out Controls */}
          <aside
            aria-label="Menu Stock"
            className={`lg:sticky lg:top-20 lg:col-span-5 ${
              mobileTab === "stock" ? "block" : "hidden lg:block"
            }`}
          >
            <div className="space-y-4 rounded-2xl border border-[#2B140E]/10 bg-[#FAF7F2] p-4 sm:p-5">
              {/* Store Open / Closed Switch */}
              {storeSettings && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#2B140E]/10 bg-[#FFFFFF] p-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full ${
                        storeOpen
                          ? "bg-[#15803D]/15 text-[#15803D]"
                          : "bg-[#2B140E]/10 text-[#2B140E]/60"
                      }`}
                    >
                      <Store className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-[#2B140E]">
                        {storeOpen ? "Store Open" : "Store Closed"}
                      </p>
                      <p className="text-[11px] text-[#2B140E]/65">
                        {storeOpen ? "Accepting orders" : "Ordering paused"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={storeOpen}
                    onClick={handleToggleStore}
                    disabled={busyId === "store"}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                      storeOpen
                        ? "bg-[#15803D] text-[#FFFFFF]"
                        : "bg-[#2B140E] text-[#FFFFFF]"
                    } disabled:opacity-60`}
                  >
                    {storeOpen ? "Pause" : "Open"}
                  </button>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold tracking-tight text-[#2B140E]">
                    Menu Stock
                  </h2>
                </div>

                {/* Quick Dish Search */}
                <div className="relative mt-2.5">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#2B140E]/45"
                  />
                  <input
                    type="text"
                    value={stockSearch}
                    onChange={(e) => setStockSearch(e.target.value)}
                    placeholder="Filter dishes..."
                    aria-label="Filter menu dishes"
                    className="w-full rounded-full border border-[#2B140E]/15 bg-[#FFFFFF] py-2 pl-9 pr-8 text-xs text-[#2B140E] placeholder:text-[#2B140E]/45 focus:border-[#C85A17] focus:outline-none"
                  />
                  {stockSearch.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setStockSearch("")}
                      aria-label="Clear dish filter"
                      className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[#2B140E]/60 hover:bg-[#2B140E]/10"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Dish Rows */}
              {filteredMenuItems.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#2B140E]/65">
                  No dishes match &ldquo;{stockSearch}&rdquo;.
                </p>
              ) : (
                <ul className="max-h-[60dvh] divide-y divide-[#2B140E]/10 overflow-y-auto pr-2 [scrollbar-color:rgba(43,20,14,0.2)_transparent] [scrollbar-width:thin]">
                  {filteredMenuItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <DishThumbnail src={item.image_url} alt={item.name} />

                      <div className="min-w-0 flex-1">
                        <p
                          className={`line-clamp-2 text-xs font-bold leading-snug ${
                            item.is_available
                              ? "text-[#2B140E]"
                              : "text-[#2B140E]/45 line-through"
                          }`}
                        >
                          {item.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] tabular-nums text-[#2B140E]/65">
                          {item.category ?? "Meals"} •{" "}
                          {formatNairaFromKobo(item.price)}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`text-[11px] font-bold ${
                            item.is_available
                              ? "text-[#15803D]"
                              : "text-[#B91C1C]"
                          }`}
                        >
                          {item.is_available ? "Available" : "Sold Out"}
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.is_available}
                          aria-label={`Toggle availability for ${item.name}`}
                          onClick={() => handleToggleDish(item)}
                          disabled={busyId === item.id}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:ring-2 focus:ring-[#C85A17]/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                            item.is_available
                              ? "bg-[#15803D]"
                              : "bg-[#2B140E]/25"
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-[#FFFFFF] shadow-sm transition-transform ${
                              item.is_available
                                ? "translate-x-5"
                                : "translate-x-0.5"
                            }`}
                          />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
