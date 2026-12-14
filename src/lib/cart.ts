import type { MenuAddon } from "./types";

export interface CartItem {
  cartKey: string;
  menuItemId: string;
  name: string;
  /** Base unit price in kobo */
  unitPrice: number;
  addons: MenuAddon[];
  quantity: number;
}

export const CART_STORAGE_KEY = "favycooks_cart_v1";

export function buildCartKey(menuItemId: string, addons: MenuAddon[]): string {
  const sortedIds = [...addons]
    .map((a) => a.id)
    .sort()
    .join(",");
  return `${menuItemId}::${sortedIds}`;
}

export function getCartItemUnitTotal(item: CartItem): number {
  const addonsTotal = item.addons.reduce((sum, a) => sum + a.price, 0);
  return item.unitPrice + addonsTotal;
}

export function getCartSubtotal(items: CartItem[]): number {
  return items.reduce(
    (sum, item) => sum + getCartItemUnitTotal(item) * item.quantity,
    0
  );
}

export function getCartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}
