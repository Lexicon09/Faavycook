export interface MenuAddon {
  id: string;
  name: string;
  /** Price in kobo as a whole integer */
  price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  category?: string | null;
  /** Base price in kobo as a whole integer */
  price: number;
  addons: MenuAddon[];
  image_url: string | null;
  is_available: boolean;
  created_at: string;
}

export interface StoreSettings {
  id: number;
  /** Flat delivery fee in kobo as a whole integer */
  flat_delivery_fee: number;
  is_store_open: boolean;
}

export interface OrderItemSnapshot {
  menu_item_id: string;
  name: string;
  quantity: number;
  /** Base unit price in kobo */
  unit_price: number;
  addons: MenuAddon[];
}

export type PaymentStatus = "pending" | "paid" | "failed";
export type FulfillmentStatus = "new" | "delivered";

export interface Order {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  items: OrderItemSnapshot[];
  /** All money fields in kobo as whole integers */
  subtotal: number;
  delivery_fee: number;
  transaction_fee: number;
  total_amount: number;
  paystack_reference: string;
  payment_status: PaymentStatus;
  fulfillment_status: FulfillmentStatus;
  created_at: string;
}
