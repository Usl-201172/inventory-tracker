export type PaymentMethod = 'bit' | 'paybox' | 'cash';

export interface Product {
  id: string;
  name: string;
  unit: string;
  default_price: number;
  weight_kg: number | null;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  is_one_time: boolean;
  created_at: string;
}

export interface Order {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  payment_method: PaymentMethod;
  total: number;
  arrived: boolean;
  paid: boolean;
  notes: string | null;
  created_at: string;
  order_items?: OrderItem[];
}

export interface WarehouseEntry {
  id: string;
  product_id: string | null;
  name: string;
  quantity: number;
  weight_kg: number | null;
  cost_per_unit: number;
  sell_price_per_unit: number;
  total_cost: number;
  created_at: string;
}

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  bit: 'ביט',
  paybox: 'פייבוקס',
  cash: 'מזומן',
};
