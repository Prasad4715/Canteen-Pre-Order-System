import { create } from 'zustand'
import { MenuItem } from '@/lib/types'

export interface CartItem extends MenuItem {
  quantity: number;
}

interface CartState {
  canteenId: string | null;
  items: CartItem[];
  addItem: (item: MenuItem, canteen_id: string) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  canteenId: null,
  items: [],
  addItem: (item, canteen_id) => set((state) => {
    if (state.canteenId && state.canteenId !== canteen_id) {
      // Different canteen - reset cart
      return { canteenId: canteen_id, items: [{ ...item, quantity: 1 }] };
    }
    const existing = state.items.find(i => i.id === item.id);
    if (existing) {
      return {
        canteenId: canteen_id,
        items: state.items.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i)
      };
    }
    return { canteenId: canteen_id, items: [...state.items, { ...item, quantity: 1 }] };
  }),
  removeItem: (itemId) => set((state) => {
    const newItems = state.items.filter(i => i.id !== itemId);
    return {
      items: newItems,
      canteenId: newItems.length === 0 ? null : state.canteenId
    };
  }),
  updateQuantity: (itemId, quantity) => set((state) => ({
    items: quantity <= 0 
      ? state.items.filter(i => i.id !== itemId) 
      : state.items.map(i => i.id === itemId ? { ...i, quantity } : i)
  })),
  clearCart: () => set({ items: [], canteenId: null }),
  getTotal: () => get().items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
}));
