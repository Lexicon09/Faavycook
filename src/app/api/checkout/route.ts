import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { normalizeNigerianPhone } from "@/lib/format";
import { calculatePaystackFeeKobo } from "@/lib/pricing";
import { getServiceSupabaseClient } from "@/lib/supabase";
import type { MenuAddon, MenuItem, OrderItemSnapshot, StoreSettings } from "@/lib/types";

interface CheckoutItemInput {
  menuItemId: string;
  quantity: number;
  addonIds?: string[];
}

interface CheckoutBody {
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  items?: CheckoutItemInput[];
}

export async function POST(req: NextRequest) {
  try {
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      return NextResponse.json(
        { error: "Paystack is not configured on the server yet." },
        { status: 500 }
      );
    }

    const body = (await req.json()) as CheckoutBody;
    const customerName = body.customerName?.trim() ?? "";
    const rawPhone = body.customerPhone?.trim() ?? "";
    const deliveryAddress = body.deliveryAddress?.trim() ?? "";
    const requestedItems = Array.isArray(body.items) ? body.items : [];

    if (customerName.length < 2 || customerName.length > 120) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizeNigerianPhone(rawPhone);
    if (!normalizedPhone) {
      return NextResponse.json(
        { error: "Enter a valid Nigerian WhatsApp number (e.g. 08012345678)." },
        { status: 400 }
      );
    }

    if (deliveryAddress.length < 5 || deliveryAddress.length > 300) {
      return NextResponse.json(
        { error: "Please enter a complete delivery address." },
        { status: 400 }
      );
    }

    if (requestedItems.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty." },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabaseClient();

    // 1. Check store open status & flat delivery fee
    const { data: settingsData, error: settingsError } = await supabase
      .from("store_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (settingsError || !settingsData) {
      return NextResponse.json(
        { error: "Store settings unavailable. Please try again." },
        { status: 500 }
      );
    }

    const settings = settingsData as StoreSettings;
    if (!settings.is_store_open) {
      return NextResponse.json(
        { error: "Favycook's just closed orders for now." },
        { status: 409 }
      );
    }

    // 2. Fetch all referenced menu items from Supabase
    const uniqueIds = Array.from(
      new Set(requestedItems.map((i) => i.menuItemId).filter(Boolean))
    );
    const { data: menuData, error: menuError } = await supabase
      .from("menu_items")
      .select("*")
      .in("id", uniqueIds);

    if (menuError) {
      return NextResponse.json(
        { error: "Could not verify menu prices. Please try again." },
        { status: 500 }
      );
    }

    const menuById = new Map<string, MenuItem>(
      ((menuData ?? []) as MenuItem[]).map((m) => [m.id, m])
    );

    // 3. Validate availability & recalculate prices strictly on server
    const itemSnapshots: OrderItemSnapshot[] = [];
    let subtotal = 0;

    for (const reqItem of requestedItems) {
      const dish = menuById.get(reqItem.menuItemId);
      if (!dish) {
        return NextResponse.json(
          { error: "One of the dishes in your cart is no longer on the menu." },
          { status: 409 }
        );
      }

      if (!dish.is_available) {
        return NextResponse.json(
          {
            error: `${dish.name} just sold out—please remove it from your cart to continue.`,
          },
          { status: 409 }
        );
      }

      const qty = Number(reqItem.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
        return NextResponse.json(
          { error: `Invalid quantity for ${dish.name}.` },
          { status: 400 }
        );
      }

      const dishAddons = Array.isArray(dish.addons) ? dish.addons : [];
      const addonMap = new Map<string, MenuAddon>(
        dishAddons.map((a) => [a.id, a])
      );

      const selectedAddons: MenuAddon[] = [];
      for (const addonId of reqItem.addonIds ?? []) {
        const found = addonMap.get(addonId);
        if (found) {
          selectedAddons.push(found);
        }
      }

      const addonsSum = selectedAddons.reduce((sum, a) => sum + a.price, 0);
      subtotal += (dish.price + addonsSum) * qty;

      itemSnapshots.push({
        menu_item_id: dish.id,
        name: dish.name,
        quantity: qty,
        unit_price: dish.price,
        addons: selectedAddons,
      });
    }

    const deliveryFee = settings.flat_delivery_fee;
    const transactionFee = calculatePaystackFeeKobo(subtotal + deliveryFee);
    const totalAmount = subtotal + deliveryFee + transactionFee;

    const paystackReference = `FC-${Date.now()}-${crypto
      .randomUUID()
      .slice(0, 8)}`;

    // 4. Create pending order row
    const { error: insertError } = await supabase.from("orders").insert({
      customer_name: customerName,
      customer_phone: normalizedPhone,
      delivery_address: deliveryAddress,
      items: itemSnapshots,
      subtotal,
      delivery_fee: deliveryFee,
      transaction_fee: transactionFee,
      total_amount: totalAmount,
      paystack_reference: paystackReference,
      payment_status: "pending",
      fulfillment_status: "new",
    });

    if (insertError) {
      return NextResponse.json(
        { error: "Could not create order. Please try again." },
        { status: 500 }
      );
    }

    // 5. Initialize Paystack transaction (amount in kobo)
    const origin = req.nextUrl.origin;
    const callbackUrl = `${origin}/order-confirmed?ref=${encodeURIComponent(
      paystackReference
    )}`;

    const paystackRes = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: `${normalizedPhone}@orders.favycooks.app`,
          amount: totalAmount,
          reference: paystackReference,
          callback_url: callbackUrl,
          metadata: {
            customer_name: customerName,
            customer_phone: normalizedPhone,
          },
        }),
      }
    );

    const paystackJson = (await paystackRes.json()) as {
      status?: boolean;
      message?: string;
      data?: { authorization_url?: string };
    };

    if (!paystackRes.ok || !paystackJson.status || !paystackJson.data?.authorization_url) {
      await supabase
        .from("orders")
        .update({ payment_status: "failed" })
        .eq("paystack_reference", paystackReference);

      return NextResponse.json(
        {
          error:
            paystackJson.message ||
            "Could not start Paystack payment. Please try again.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      authorizationUrl: paystackJson.data.authorization_url,
      reference: paystackReference,
    });
  } catch {
    return NextResponse.json(
      { error: "Something went wrong starting checkout. Please try again." },
      { status: 500 }
    );
  }
}
