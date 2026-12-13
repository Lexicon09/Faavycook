# Product Requirements Document (PRD): Favycook's Online Ordering

## 1. Summary
Favycook's Online Ordering is a mobile-first web application built for a solo WhatsApp food vendor (**Favycook's**) to turn WhatsApp Status viewers into verified, paid delivery orders without back-and-forth DMs or bank-transfer screenshots. It lets customers browse available cooked dishes with optional add-ons, enter their delivery details, and pay online via Paystack—automatically delivering verified paid orders to a PIN-protected vendor screen with one-tap WhatsApp buyer messaging and dish sold-out controls.

## 2. Problem
* **Who has it:** A solo food vendor (**Favycook's**) who cooks dishes, posts available food on WhatsApp Status, and sells directly to customers.
* **What they do today:** Customers view her WhatsApp Status, send DMs to ask prices and place orders, receive bank account details manually, transfer money, and send payment screenshots—while she manually checks alerts, confirms payment, prepares the food, and coordinates delivery.
* **Why that's painful:** Scrolling through busy WhatsApp chats to track who ordered what creates high stress while cooking, slows down order taking, and exposes her to the fear and risk of fake bank-transfer screenshots.

## 3. Users and Roles
* **Buyer (Customer):** Public user accessing the storefront from a WhatsApp Status link (no account or login required). Can browse available dishes, select optional add-ons, add items to a cart, submit delivery details (Full Name, WhatsApp Phone Number, Delivery Address), pay via Paystack (covering the food, add-ons, flat delivery fee, and Paystack transaction fee), and view their post-payment order confirmation.
* **Vendor (Favycook's):** Authenticated via a 4-digit PIN on the `/orders` page. Can view all webhook-verified `PAID` orders, tap a button to message any buyer directly on WhatsApp, mark orders as fulfilled/delivered `(suggested)`, and toggle individual menu items as **Sold Out** (or back to available).
* **Developer / Admin (You):** Manages menu items, prices, add-ons, and flat delivery fee configuration directly inside the Supabase database dashboard for Version 1.

## 4. Version One

### Must-Haves (Version 1)
1. **Mobile-First Menu & Add-On Cart (`/`):** Displays available dishes with fixed prices, optional extra add-ons, and clear **Sold Out** states so buyers can build an order immediately without DMing for prices.
2. **Delivery-Only 3-Field Checkout:** Collects only **Full Name**, **WhatsApp Phone Number**, and **Delivery Address**, calculates `Subtotal + Flat Delivery Fee + Paystack Transaction Fee`, and generates a silent placeholder email behind the scenes for Paystack initialization so buyers face zero extra friction.
3. **Paystack Online Checkout & Server Webhook Verification:** Processes online payments and relies strictly on server-side Paystack webhook signature verification (`charge.success`) to mark an order as `PAID`, eliminating fake payment screenshots.
4. **PIN-Protected Vendor Paid-Orders & Sold-Out Page (`/orders`):** Gives the vendor one mobile screen showing only verified `PAID` orders, a one-tap **Message on WhatsApp** button (`wa.me`) per buyer, and a **Mark Sold Out** toggle button for each dish.

### What Waits (Version 2 & Beyond)
* **In-App Menu Creation & Price Editor:** Deferred because you will add and update dishes directly in Supabase for Version 1, saving build time.
* **Buyer Accounts, Logins & Order History:** Deferred because guest checkout from WhatsApp Status is faster and avoids login drop-off.
* **Pickup Option & Zone-Based Delivery Pricing:** Deferred because Version 1 is strictly delivery-only with a single flat delivery fee.
* **Automated Order Cancellations & Self-Service Refunds:** Deferred because Version 1 enforces a strict **no cancellations once paid** policy.
* **AI Menu Importer & WhatsApp Status Graphic Generator `(suggested)`:** Deferred until the core ordering and payment loop proves real customer adoption.
* **Multi-Vendor Marketplace, Rider GPS Tracking, or Loyalty Wallets `(suggested)`:** Deferred to keep Version 1 focused on one real vendor.

## 5. User Stories

### Story 1: Browse Menu & Select Add-Ons
* **User Story:** As a Buyer clicking from WhatsApp Status, I want to see available dishes, fixed prices, sold-out labels, and optional extra add-ons on my phone so that I can build my order without sending a DM.
* **Done when:**
  * Available dishes load cleanly on mobile with name, price, and optional add-ons.
  * Any dish marked sold out displays a **Sold Out** badge and cannot be added to the cart.
  * Cart updates item quantities, add-ons, and subtotal accurately.

### Story 2: Fast Delivery Checkout
* **User Story:** As a Buyer ready to order, I want to enter just my Full Name, WhatsApp Phone Number, and Delivery Address and see the full cost breakdown (including flat delivery and transaction fee) so that I can pay quickly without creating an account.
* **Done when:**
  * Checkout requires only Full Name, WhatsApp Phone Number, and Delivery Address (delivery only—no pickup toggle).
  * Total clearly itemizes Food Subtotal, Flat Delivery Fee, and Paystack Transaction Fee.
  * Submitting triggers Paystack payment using a server-generated placeholder email (`<phone>@orders.favycooks.app`) without showing an email input to the buyer.

### Story 3: Verified Online Payment
* **User Story:** As the Vendor (Favycook's), I want orders to appear as paid only after Paystack's server confirms the payment so that I never have to check bank screenshots or worry about fake receipts.
* **Done when:**
  * Unpaid or abandoned checkouts remain `pending` and never appear on the vendor's `/orders` view.
  * Paystack's `charge.success` webhook verifies the `x-paystack-signature` and updates the order to `paid` in Supabase.
  * Buyer is redirected to a clear Order Confirmation screen showing their order summary.

### Story 4: View Paid Orders & Message Buyer on WhatsApp
* **User Story:** As the Vendor (Favycook's), I want a PIN-protected page where I can see all paid orders and tap one button to message a buyer on WhatsApp so that I can prepare and deliver orders without scrolling through messy DMs.
* **Done when:**
  * Visiting `/orders` prompts for a 4-digit PIN before displaying any order data.
  * Verified `paid` orders appear newest first with Order #, Buyer Name, Phone Number, Delivery Address, and exact dishes + add-ons.
  * Tapping **Message on WhatsApp** opens `https://wa.me/...` with the buyer's phone number and a pre-filled order message.

### Story 5: Toggle Dish Sold Out
* **User Story:** As the Vendor (Favycook's), I want a quick **Mark Sold Out** toggle right on my `/orders` page so that I can immediately stop new orders for a dish once the pot finishes.
* **Done when:**
  * `/orders` lists today's menu items with a one-tap **Mark Sold Out** / **Available** toggle.
  * Toggling a dish to Sold Out immediately updates `is_available = false` in Supabase and disables ordering that item on `/` for new buyers.

## 6. Key Flows

### Flow A: Buyer Ordering & Payment Flow
1. Vendor posts cooked delicacies on WhatsApp Status alongside her storefront URL (`/`).
2. Buyer taps the link on their phone and browses available dishes on a clean white background.
3. Buyer taps a dish, selects any optional extra add-ons, and adds it to their cart.
4. Buyer opens the cart/checkout sheet and fills in **Full Name**, **WhatsApp Phone Number**, and **Delivery Address**.
5. Checkout displays the transparent breakdown: `Food Subtotal + Flat Delivery Fee + Paystack Transaction Fee = Total Payable`.
6. Buyer taps **Pay Now** -> frontend calls `POST /api/checkout` -> server validates current availability and prices in Supabase, formats `<sanitized_phone>@orders.favycooks.app`, creates a `pending` order row, and returns Paystack's `authorization_url`.
7. Buyer completes payment on Paystack (Bank Transfer, Card, USSD, or OPay).
8. Paystack sends a `charge.success` webhook to `POST /api/webhooks/paystack` -> server verifies signature and marks the order `paid`.
9. Buyer lands on `/order-confirmed?ref=<reference>` showing their confirmed order summary and a note that cancellations are not supported once paid.

### Flow B: Vendor Order Fulfillment & Sold-Out Flow
1. Vendor opens `/orders` on her phone and enters her 4-digit PIN.
2. Screen loads verified `paid` orders (newest first) and a compact list of active menu items.
3. Vendor reads the dishes, add-ons, and delivery address on an order card, prepares the food, and taps **Message on WhatsApp** to confirm preparation or delivery with the buyer.
4. Optional: Vendor taps **Mark Delivered** `(suggested)` to archive completed orders out of the active queue.
5. When a dish finishes for the day, Vendor taps **Mark Sold Out** next to that dish on `/orders`, immediately updating the public storefront.

## 7. Data

### `menu_items`
* `id` (`uuid`, primary key)
* `name` (`text`, required — e.g., "Jollof Rice & Grilled Chicken")
* `description` (`text`, optional)
* `price` (`integer`, required — fixed base price in Naira)
* `addons` (`jsonb`, default `[]` — array of `{ id, name, price }` optional extras)
* `image_url` (`text`, optional)
* `is_available` (`boolean`, default `true` — toggled by vendor on `/orders` or by you in Supabase)
* `created_at` (`timestamptz`)

### `store_settings` `(suggested — single-row config table managed in Supabase)`
* `id` (`integer`, primary key, default `1`)
* `flat_delivery_fee` (`integer`, required — flat delivery fee in Naira)
* `is_store_open` (`boolean`, default `true` — master store toggle if needed)

### `orders`
* `id` (`uuid`, primary key)
* `order_number` (`serial`, human-readable order number e.g. `#101`)
* `customer_name` (`text`, required)
* `customer_phone` (`text`, required — raw input + normalized `234...` format for WhatsApp links)
* `delivery_address` (`text`, required)
* `items` (`jsonb`, required — snapshot of ordered dishes, quantities, selected add-ons, and unit prices at time of purchase)
* `subtotal` (`integer`, required — food + add-ons total in Naira)
* `delivery_fee` (`integer`, required — flat delivery fee applied)
* `transaction_fee` (`integer`, required — Paystack fee passed to buyer)
* `total_amount` (`integer`, required — `subtotal + delivery_fee + transaction_fee` in Naira)
* `paystack_reference` (`text`, unique, required)
* `payment_status` (`text`, default `'pending'` — `'pending' | 'paid' | 'failed'`)
* `fulfillment_status` (`text`, default `'new'` — `'new' | 'delivered'` `(suggested)`)
* `created_at` (`timestamptz`)

## 8. Rules and Edge Cases
* **No Cancellations Once Paid:** All sales are final once Paystack confirms payment. Display a clear notice above the Pay button (*"Orders cannot be cancelled once paid"*).
* **Sold-Out Race Condition:** If a buyer has a dish in their cart and the vendor taps **Mark Sold Out** before the buyer clicks Pay, `POST /api/checkout` must re-check `is_available` in Supabase and block checkout with a clear message (*"[Dish Name] just sold out—please remove it from your cart to continue"*).
* **Failed or Abandoned Payments:** If a buyer closes Paystack without paying or a transfer fails, the order stays `payment_status = 'pending'` and is strictly hidden from `/orders`.
* **Buyer Pays Transaction Fee Formula:** Calculate the exact Paystack fee on the server so the vendor receives 100% of `subtotal + delivery_fee` (for Nigerian Paystack local transactions: `1.5% + ₦100`, with the `₦100` waived if total `< ₦2,500`, and fee capped at `₦2,000` `(suggested)`).
* **Phone Number Normalization:** Accept common Nigerian formats (`080...`, `+23480...`, `23480...`) and normalize to `234XXXXXXXXXX` so both the silent Paystack email (`234XXXXXXXXXX@orders.favycooks.app`) and `https://wa.me/234XXXXXXXXXX` links work reliably.
* **Webhook Replay / Idempotency:** If Paystack sends the same `charge.success` webhook twice, `POST /api/webhooks/paystack` must safely ignore duplicate updates once `payment_status` is already `'paid'`.

## 9. Integrations
* **Paystack (Payments):**
  * Used for initializing transactions (`POST https://api.paystack.co/transaction/initialize`) and receiving verified payment events (`POST /api/webhooks/paystack`).
  * Uses placeholder buyer email (`<normalized_phone>@orders.favycooks.app`) since the checkout form does not collect email.
* **WhatsApp (`wa.me` Deep Links):**
  * Used on `/orders` via standard `https://wa.me/<normalized_phone>?text=<encoded_message>` links so the vendor can message buyers in one tap with zero API cost.
* **Supabase (Database & Storage):**
  * Stores `menu_items`, `store_settings`, and `orders`, and hosts dish images `(suggested)`.
* **Email / AI:**
  * **None in Version 1.** Email receipts are omitted in favor of the on-screen confirmation page + WhatsApp messaging, and AI features are cut from Version 1 scope.

## 10. Pages
1. **`/` — Public Buyer Storefront**
   * **Header:** Favycook's logo, brand name, and delivery-only status badge.
   * **Menu List:** Cards for each dish showing photo `(suggested)`, name, description, fixed price (`₦`), optional extra add-ons checkboxes, `+` / `-` quantity controls, or a disabled **Sold Out** badge.
   * **Sticky Cart & Checkout Drawer:** Itemized summary, inputs for **Full Name**, **WhatsApp Phone Number**, and **Delivery Address**, itemized fee breakdown (`Subtotal`, `Flat Delivery`, `Transaction Fee`, `Total`), no-cancellation notice, and **Pay Now** button.
2. **`/order-confirmed` — Post-Payment Confirmation Page**
   * Query param `?ref=<paystack_reference>`.
   * Displays payment verification status (polling briefly if webhook takes 1–2 seconds `(suggested)`), Order `#`, itemized dishes/add-ons, delivery address, and total paid.
3. **`/orders` — PIN-Protected Vendor Orders & Availability Page**
   * **PIN Gate:** 4-digit numeric PIN screen verified against server-side `VENDOR_PIN` (stored in an HTTP-only session cookie once unlocked `(suggested)`).
   * **Menu Availability Bar / Section:** Compact list of dishes with a one-tap **Mark Sold Out** / **Available** toggle button.
   * **Paid Orders Feed:** List of `payment_status = 'paid'` orders (newest first) showing Order `#`, time, Customer Name, Delivery Address, ordered items + add-ons, Total Paid, **Message on WhatsApp** button, and **Mark Delivered** button `(suggested)`.

## 11. Look and Feel
* **Brand Reference:** Favycook's logo (`Favycook's` script wordmark with chef hat, spoon, and fork emblem).
* **Color Palette:**
  * Primary Canvas / Background: Crisp White (`#FFFFFF`) with subtle warm off-white surface cards (`#FAF7F2`) `(suggested)`.
  * Primary Brand & Text Ink: Deep Espresso Brown (`#2B140E` — sampled from the Favycook's logo) `(suggested)`.
  * Accent / CTA Color: Warm Terracotta / Roasted Amber (`#C85A17` or `#D97706`) for primary **Add** and **Pay Now** buttons, plus Emerald Green (`#15803D`) for `PAID` badges and WhatsApp action buttons `(suggested)`.
* **Typography `(suggested)`:** Clean modern geometric sans-serif (e.g., `Plus Jakarta Sans` or `Inter`) with tabular numbers (`tabular-nums`) for Naira prices (`₦`) so totals align neatly.
* **Tone of Copy:** Warm, clear, appetizing, and concise—written for mobile shoppers opening the link directly from WhatsApp Status.

## 12. Non-Functional Requirements
* **Mobile & Low-Bandwidth Performance:** Designed mobile-first (`360px–430px` viewport) to render fast inside WhatsApp's in-app browser on cheap Android phones and slow 3G/4G mobile data (compressed images, minimal JavaScript bundle, clear loading states on buttons so buyers don't double-tap Pay).
* **Security & Secret Protection:**
  * `PAYSTACK_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `VENDOR_PIN` must live strictly in server environment variables—never exposed in client-side `NEXT_PUBLIC_*` bundles.
  * Server recalculates all dish prices, add-on prices, delivery fees, and Paystack fees from Supabase during `POST /api/checkout` (never trusting client-submitted totals).
  * `POST /api/webhooks/paystack` must validate the HMAC SHA-512 `x-paystack-signature` header before updating any order.
* **Data Access Isolation:**
  * Public buyers can only read `menu_items` and `store_settings`, and view only their specific order confirmation via unique `paystack_reference`.
  * Full order lists (names, phone numbers, delivery addresses) and `is_available` mutations are accessible only after valid `VENDOR_PIN` verification on `/orders`.

## 13. Success
Version one is successful if, within **7 days of launch**:
1. Favycook's shares the live storefront link on her WhatsApp Status and **at least 5 real customers** complete real paid orders through the app without you sitting next to her.
2. She uses the `/orders` page independently to check paid orders, message buyers on WhatsApp, and toggle sold-out dishes.
3. She asks you to add or update dishes in Supabase for her next cooking day.

## 14. Open Questions
* What are the exact 6–10 initial dishes, fixed prices, and optional extra add-ons for launch day?
* What is the exact flat delivery fee amount in Naira (e.g., `₦1,000` or `₦1,500`)?
* Has she completed her Paystack business/bank payout verification so live API keys are ready for launch day?
* Should `/orders` play a subtle notification sound or require a manual refresh button while she is cooking `(suggested)`?