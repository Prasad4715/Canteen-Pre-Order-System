export type UserRole = 'student' | 'vendor';
export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';

export interface User {
  id: string;
  role: UserRole;
  full_name: string;
}

export interface Canteen {
  id: string;
  name: string;
  description: string;
  vendor_id: string;
  image_url: string;
  created_at: string;
}

export interface MenuItem {
  id: string;
  canteen_id: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  is_available: boolean;
}

export interface Order {
  id: string;
  user_id: string;
  canteen_id: string;
  status: OrderStatus;
  total_amount: number;
  created_at: string;
  canteen?: Canteen;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  quantity: number;
  price_at_time: number;
  menu_item?: MenuItem;
}
