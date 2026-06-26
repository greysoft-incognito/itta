import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';

/** A cart line as the server sees it (live price/availability resolved). */
export interface ServerCartItem {
  id: string;
  listingId: string;
  quantity: number;
  variant: Record<string, unknown> | null;
  name: string | null;
  price: number;
  kind: string | null;
  sellerLocation: string | null;
  available: boolean;
  stock: number | null;
  lineTotal: number;
}

export interface ServerCart {
  items: ServerCartItem[];
  subtotal: number;
  count: number;
}

// Mutations are named so the GET cart auto-invalidates its cache via `hitSource`.
const CART_MUTATION = 'cart:mutate';

export const cartApi = {
  // GET /me/cart — the persisted cart with live pricing/availability.
  get: () =>
    alova.Get<ServerCart, ApiResponse<ServerCart>>('/me/cart', {
      transform: (r) => r.data,
      hitSource: CART_MUTATION,
    }),

  // POST /me/cart/items — add a listing (increments if present). Returns the cart.
  addItem: (listingId: string, quantity: number, variant: Record<string, unknown> | null) =>
    alova.Post<ServerCart, ApiResponse<ServerCart>>(
      '/me/cart/items',
      { listingId, quantity, variant },
      { transform: (r) => r.data, name: CART_MUTATION },
    ),

  // PATCH /me/cart/items/:id — set a line's quantity (0 removes).
  updateItem: (id: string, quantity: number) =>
    alova.Patch<ServerCart, ApiResponse<ServerCart>>(
      `/me/cart/items/${id}`,
      { quantity },
      { transform: (r) => r.data, name: CART_MUTATION },
    ),

  // DELETE /me/cart/items/:id — remove a line.
  removeItem: (id: string) =>
    alova.Delete<ServerCart, ApiResponse<ServerCart>>(`/me/cart/items/${id}`, undefined, {
      transform: (r) => r.data,
      name: CART_MUTATION,
    }),

  // DELETE /me/cart — empty the cart.
  clear: () =>
    alova.Delete<ServerCart, ApiResponse<ServerCart>>('/me/cart', undefined, {
      transform: (r) => r.data,
      name: CART_MUTATION,
    }),
};
