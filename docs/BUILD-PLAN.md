# Build Plan: Favycook's Online Ordering

---

## Part 1: User Flows

### Must-Have 1: Mobile-First Menu & Add-On Cart (`/`)

**Happy Path**
1. Buyer taps Favycook's storefront link from WhatsApp Status and opens `/` on their phone.
2. Page loads the Favycook's header, store open status, and the menu list (each dish shows photo if available, name, description, fixed price in `₦`, and optional add-ons).
3. Buyer taps a dish (or its `+` button), ticks any optional extra add-ons, chooses quantity, and adds it to the cart.
4. A sticky bottom cart bar updates with the item count and food subtotal.
5. Buyer taps the cart bar to open the cart drawer, reviews their items, and adjusts quantities or removes items if needed.

**When Something Goes Wrong**
* **Store is closed:** `/` displays a clear *"Store is currently closed"* banner and disables adding items or checking out.
* **Dish is sold out:** The dish card displays a **Sold Out** badge and its add/quantity controls are disabled.
* **Dish has no photo (or image fails to load):** The card renders cleanly without a broken image box.
* **Menu fails to load (poor network):** Page shows a friendly error message with a **Try Again** button.
* **Cart is empty:** The cart drawer shows an empty state prompting the buyer to pick a dish; checkout inputs and **Pay Now** are disabled/hidden.

---

### Must-Have 2: Delivery-Only 3-Field Checkout (`/`)

**Happy Path**
1. Inside the cart drawer, buyer fills in **Full Name**, **WhatsApp Phone Number**, and **Delivery Address** (delivery only—no email field or pickup toggle).
2. Buyer reviews the itemized cost breakdown: `Food Subtotal + Flat Delivery Fee + Paystack Transaction Fee = Total Payable`, and sees the notice: *"Orders cannot be cancelled once paid."*
3. Buyer taps **Pay Now**; the button switches to a loading state and locks against double-taps.
4. Server validates the 3 fields, normalizes the Nigerian phone number (`080...`, `+234...`, `234...` → `234XXXXXXXXXX`), verifies the store is still open and every dish/add-on is still available, recalculates all prices and the grossed-up Paystack fee from the database, creates a `pending` order with silent email `<normalized_phone>@orders.favycooks.app`, and initializes Paystack.
5. Buyer is redirected to Paystack's hosted checkout page.

**When Something Goes Wrong**
* **Missing fields or invalid phone number:** Inline validation highlights the field (e.g., *"Enter a valid Nigerian WhatsApp number"*) before calling the server.
* **Store closed while buyer was browsing:** Server blocks checkout and shows *"Favycook's just closed orders for now."*
* **Dish sold out while in cart (race condition):** Server re-checks availability and blocks checkout with *"[Dish Name] just sold out—please remove it from your cart to continue."*
* **Paystack or network error:** Button unlocks and shows a clear retry message; no `paid` order is created.

---

### Must-Have 3: Paystack Online Checkout & Webhook Verification (`Paystack` → `/order-confirmed`)

**Happy Path**
1. Buyer completes payment on Paystack (Bank Transfer, Card, USSD, or OPay).
2. Paystack redirects the buyer to `/order-confirmed?ref=<paystack_reference>`.
3. Paystack sends a `charge.success` webhook to the server; server verifies the HMAC SHA-512 `x-paystack-signature` header and updates the order from `pending` to `paid` (ignoring duplicate webhook deliveries safely).
4. `/order-confirmed` polls briefly (every 2 seconds for up to 24 seconds) until the order is `paid`, then clears the buyer's cart and displays Order `#`, itemized dishes + add-ons, delivery address, total paid, the no-cancellation notice, and a **Message Favycook's on WhatsApp** help link.

**When Something Goes Wrong**
* **Webhook takes longer than 24 seconds:** Polling pauses and the page shows *"Still confirming your payment..."* with a **Check Again** button and the **Message Favycook's on WhatsApp** link (including their payment reference).
* **Buyer cancels or payment fails on Paystack:** Order stays `pending` (never shown on `/orders`). If redirected back to `/order-confirmed`, polling finishes with *"Payment not confirmed"* plus a button back to `/` and the WhatsApp help link in case they were debited.
* **Missing or invalid `?ref=`:** Page displays *"Order not found"* with a button back to `/`.
* **Invalid webhook signature:** Server rejects the request and leaves the order `pending`.

---

### Must-Have 4: PIN-Protected Vendor Paid-Orders, Fulfillment & Store/Dish Controls (`/orders`)

**Happy Path**
1. Favycook's opens `/orders` on her phone and sees the 4-digit PIN screen.
2. She enters her 4-digit PIN; server verifies it against `VENDOR_PIN` and sets a 24-hour HTTP-only session cookie.
3. `/orders` loads:
   * **Store Open / Closed Toggle:** One-tap switch so she can open or close ordering herself.
   * **Menu Availability Bar:** Compact list of dishes with one-tap **Mark Sold Out / Available** toggles.
   * **Refresh Button:** Manual refresh icon button to check for new paid orders.
   * **Paid Orders Feed:** Only `paid` orders (newest first) showing Order `#`, time, Customer Name, Phone, Delivery Address, ordered dishes + add-ons, and Total Paid.
4. She taps **Message on WhatsApp** on an order card → opens `https://wa.me/<normalized_phone>?text=...` with a pre-filled message (*"Hi [Name], I've received your Favycook's order #[OrderNumber] and I'm preparing it now!"*).
5. When an order is handed off/delivered, she taps **Mark Delivered** → the order moves into a **Delivered** collapsed section at the bottom.
6. When a dish runs out, she taps **Mark Sold Out** → `/` immediately blocks new buyers from ordering that dish.

**When Something Goes Wrong**
* **Wrong PIN entered:** Displays *"Incorrect PIN. Please try again."* (no lockout limit).
* **24-hour session expires:** Refreshing or performing an action returns to the 4-digit PIN screen without leaking any order data.
* **Toggle or Mark Delivered fails (network drop):** Reverts the control and shows a brief error message so she knows it did not save.
* **No paid orders yet:** Displays a clean *"No paid orders yet"* empty state.

---

### Pages Touched

| Address | Purpose | Who Uses It |
| :--- | :--- | :--- |
| `/` | Public Buyer Storefront (menu, add-ons, cart drawer, 3-field checkout) | Public Buyers |
| `/order-confirmed` | Post-Payment Confirmation (`?ref=<paystack_reference>`) | Public Buyers |
| `/orders` | PIN-Protected Vendor Dashboard (paid orders, collapsed delivered orders, WhatsApp links, refresh icon, store open/closed toggle, dish sold-out toggles) | Vendor (Favycook's) |

---

## Part 2: Data Plan

> **Currency Rule:** All money amounts (dish prices, add-on prices, flat delivery fee, transaction fee, subtotals, totals) are stored in **kobo as whole numbers** (e.g., `₦1,500` = `150000`).

### 1. Menu Items
* **What it holds:**
  * Unique ID (required)
  * Dish name (required)
  * Description (optional)
  * Base price in kobo as a whole number (required)
  * Optional add-ons list — each add-on has an ID, name, and price in kobo as a whole number (optional, defaults to empty list)
  * Photo URL (optional)
  * Available flag (`true` = available, `false` = sold out; required, defaults to `true`)
  * Created timestamp (required)
* **Who can see it:** Anyone (public buyers on `/`, vendor on `/orders`, admin in Supabase).
* **Who can change it:** Admin in Supabase can add, edit, or delete dishes and prices. Vendor on `/orders` (after PIN verification) can toggle the available/sold-out flag. Public buyers cannot change it.
* **What happens when deleted:** The dish disappears from `/` and `/orders`. Existing orders are unaffected because each order saves a snapshot of what was bought at purchase time.

### 2. Store Settings
* **What it holds:**
  * Fixed ID `1` (single settings record, required)
  * Flat delivery fee in kobo as a whole number (required)
  * Store open flag (`true` = open for orders, `false` = closed; required, defaults to `true`)
* **Who can see it:** Public buyers on `/` (to see the delivery fee and whether the store is open) and Vendor on `/orders`.
* **Who can change it:** Admin in Supabase can update the flat delivery fee. Vendor on `/orders` (after PIN verification) can toggle the store open/closed flag. Public buyers cannot change it.
* **What happens when deleted:** Should not be deleted in normal use; if missing, checkout safely blocks new orders until restored.

### 3. Orders
* **What it holds:**
  * Unique ID (required)
  * Sequential human-readable order number, e.g., `#101` (required)
  * Customer full name (required)
  * Customer WhatsApp phone number, normalized to `234XXXXXXXXXX` (required)
  * Delivery address (required)
  * Snapshot of ordered items — dish ID, dish name, quantity, base price in kobo, and selected add-ons with names and prices in kobo (required)
  * Food subtotal in kobo as a whole number (required)
  * Delivery fee in kobo as a whole number (required)
  * Paystack transaction fee in kobo as a whole number (required)
  * Total amount in kobo as a whole number (`subtotal + delivery_fee + transaction_fee`, required)
  * Unique Paystack payment reference (required)
  * Payment status (`pending`, `paid`, or `failed`; required, defaults to `pending`)
  * Fulfillment status (`new` or `delivered`; required, defaults to `new`)
  * Created timestamp (required)
* **Who can see it:**
  * Public buyers cannot browse or list orders; they can only view their own single order on `/order-confirmed` using its exact Paystack reference.
  * Vendor on `/orders` (after PIN verification) can see all `paid` orders (`new` and `delivered`). `pending` and `failed` orders are hidden from `/orders`.
  * Server/Admin has full access via server-only credentials.
* **Who can change it:**
  * Server creates the order as `pending` during checkout.
  * Only the verified Paystack webhook handler on the server can mark payment status as `paid` (or `failed`).
  * Vendor on `/orders` (after PIN verification) can change fulfillment status from `new` to `delivered`.
  * Public buyers cannot modify an order once created.
* **What happens when deleted:** Orders are kept as sales and fulfillment records and are not deleted in the app. If an admin manually deletes an abandoned `pending` order in Supabase, nothing else breaks.

### 4. Vendor Session (Browser Cookie)
* **What it holds:** A signed, HTTP-only session token proving the 4-digit PIN was verified, valid for **24 hours**.
* **Who can see and change it:** Only the server creates, reads, and verifies it; browser scripts cannot read or forge it.
* **What happens when deleted or expired:** Vendor is prompted to enter the 4-digit PIN again on `/orders`.

---

## Part 3: Phases

### How We Work
* **One phase at a time.** We complete and verify the current phase before starting the next.
* **Run, check, and stop.** At the end of each phase, I will run the app, tell you exactly what to open and check yourself, and stop.
* **Commit after it passes.** Once you confirm everything in the phase works, we commit that phase before moving on.

---

### Phase 1: Project Setup, Database Schema & Security Rules
* **Goal:** Set up the Next.js mobile-first app, create the Supabase tables (`menu_items`, `store_settings`, `orders`) with kobo integer columns and strict Row-Level Security (RLS) rules, seed initial test data, and display live menu data on `/` so you can verify the database and security setup visually.
* **What gets built:**
  * [ ] Initialize Next.js (App Router, TypeScript, Tailwind CSS) mobile-first project with brand colors and typography.
  * [ ] Configure environment variable templates (`.env.local` / `.env.example`) keeping `PAYSTACK_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VENDOR_PIN`, and `VENDOR_WHATSAPP_NUMBER` strictly server-side.
  * [ ] Create Supabase tables (`menu_items`, `store_settings`, `orders`) storing all money values in kobo as whole integers.
  * [ ] Enable RLS policies: public read-only on `menu_items` and `store_settings`; no public listing/writing on `orders` or mutations on `menu_items` / `store_settings`.
  * [ ] Seed sample dishes (with and without photos, plus add-ons, including one Sold Out dish) and `store_settings` row (`id = 1`).
  * [ ] Wire `/` to fetch and display live dishes and store status from Supabase.
* **How I check it:**
  * Open `http://localhost:3000/` in your browser (mobile view). You should see the Favycook's header, the seeded dishes with `₦` prices, a Sold Out dish, and the flat delivery fee / store open status loaded from Supabase.

---

### Phase 2: Public Menu, Add-Ons & Cart Drawer (`/`)
* **Goal:** Complete the buyer browsing and cart-building experience on `/` for both photo and text-only dish cards.
* **What gets built:**
  * [ ] Favycook's storefront header with logo/brand mark, delivery-only badge, and Store Closed banner when `is_store_open = false`.
  * [ ] Dish cards that render cleanly both with and without photos, showing name, description, `₦` price, optional add-on checkboxes, `+`/`-` quantity controls, and disabled **Sold Out** state.
  * [ ] Sticky bottom cart bar showing item count and live food subtotal.
  * [ ] Slide-up cart drawer allowing item review, quantity adjustments, item removal, and empty-cart state.
* **How I check it:**
  * Open `http://localhost:3000/` on a mobile viewport (`375px` wide). Add dishes with and without add-ons, verify the cart bar and drawer totals match, confirm Sold Out dishes cannot be added, and check that cards without photos look clean.

---

### Phase 3: 3-Field Checkout, Server Pricing & Paystack Payment (`/`, `/order-confirmed`)
* **Goal:** Connect the delivery-only checkout to server-side validation, Paystack payment, webhook verification, and the post-payment confirmation screen.
* **What gets built:**
  * [ ] 3-field checkout form inside the cart drawer (**Full Name**, **WhatsApp Phone Number**, **Delivery Address**), itemized breakdown (`Food Subtotal`, `Flat Delivery Fee`, `Paystack Transaction Fee`, `Total Payable`), and *"Orders cannot be cancelled once paid"* notice.
  * [ ] `POST /api/checkout`: validates inputs, normalizes phone to `234XXXXXXXXXX`, re-checks `is_store_open` and dish `is_available`, recalculates prices + grossed-up Paystack fee (`1.5% + ₦100`, `₦100` waived `< ₦2,500`, capped at `₦2,000`) in kobo, creates `pending` order with `<phone>@orders.favycooks.app`, and returns Paystack `authorization_url`.
  * [ ] `POST /api/webhooks/paystack`: verifies HMAC SHA-512 `x-paystack-signature`, idempotently marks matching order `paid` on `charge.success`.
  * [ ] `/order-confirmed?ref=...`: polls briefly (up to 24 seconds) for `paid` status, clears cart on confirmation, displays Order `#`, itemized dishes + add-ons, delivery address, total paid, fallback **Check Again** state if delayed, and **Message Favycook's on WhatsApp** link.
* **How I check it:**
  * Place a test order on `/` using Paystack Test Mode. Confirm you are redirected to `/order-confirmed?ref=...` and see your Order `#`, items, address, total, and WhatsApp help link. Also test an invalid phone number and a dish marked Sold Out in Supabase to verify the error messages.

---

### Phase 4: PIN-Protected Vendor Orders & Controls (`/orders`)
* **Goal:** Give Favycook's her single mobile screen to view verified paid orders, message buyers on WhatsApp, mark orders delivered, and toggle store/dish availability.
* **What gets built:**
  * [ ] 4-digit PIN gate on `/orders` backed by `VENDOR_PIN` and a 24-hour HTTP-only session cookie, showing an error message on wrong PIN (no lockout limit).
  * [ ] Manual **Refresh** icon button to fetch latest `paid` orders.
  * [ ] **Store Open / Closed** toggle switch updating `store_settings.is_store_open`.
  * [ ] Compact **Menu Availability** list with one-tap **Mark Sold Out / Available** toggles updating `menu_items.is_available`.
  * [ ] Paid orders feed (`payment_status = 'paid'` only, newest first) with Order `#`, time, Customer Name, Delivery Address, items + add-ons, Total Paid, pre-filled **Message on WhatsApp** (`wa.me`) button, and **Mark Delivered** button moving completed orders into a collapsed **Delivered** section.
* **How I check it:**
  * Open `http://localhost:3000/orders`. Enter a wrong PIN (see error), then enter the right PIN. Verify only your paid test order appears (no abandoned/pending orders), tap **Message on WhatsApp** to check the pre-filled message, tap **Mark Delivered** to see it move to the collapsed Delivered section, and toggle a dish **Sold Out** and **Store Closed** to confirm `/` updates immediately.

---

### Phase 5: Mobile Polish & Launch Readiness
* **Goal:** Ensure fast, reliable mobile UX across `360px–430px` viewports and WhatsApp's in-app browser before launch.
* **What gets built:**
  * [ ] Audit and polish loading states, button tap targets, error/empty states, and image compression/fallbacks across `/`, `/order-confirmed`, and `/orders`.
  * [ ] End-to-end verification of all edge cases (sold-out race condition, webhook replay/delay, 24h PIN cookie, phone normalization).
* **How I check it:**
  * Run through a complete buyer order and vendor fulfillment flow at `375px` mobile width from start to finish and confirm every screen looks clean and responds smoothly.

---

## Later (Version 2 & Beyond)
* In-app menu creation & price editor (dishes and flat delivery fee managed in Supabase for Version 1)
* Buyer accounts, logins & order history
* Pickup option & zone-based delivery pricing
* Automated order cancellations & self-service refunds
* Sound alerts, push notifications, or background auto-polling on `/orders`
* AI menu importer & WhatsApp Status graphic generator
* Multi-vendor marketplace, rider GPS tracking, or loyalty wallets
