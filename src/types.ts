export type UserRole = 'waiter' | 'kitchen' | 'cashier' | 'owner';

export type TableStatus = 'available' | 'occupied' | 'billing' | 'cleaning' | 'reserved';

export type TableSection = 'Main Hall' | 'Patio Garden' | 'VIP Lounge' | 'Rooftop Bar';

export interface RestaurantTable {
  id: string;
  tableNumber: number;
  label: string;
  capacity: number;
  section: TableSection;
  status: TableStatus;
  currentOrderId?: string;
  activeGuests?: number;
  waiterName?: string;
  occupiedSince?: string;
}

export type MenuCategory = 
  | 'Starters & Tandoor'
  | 'Main Course'
  | 'Breads & Rice'
  | 'Beverages & Mocktails'
  | 'Desserts'
  | 'Chef Specials';

export type DietaryType = 'veg' | 'non-veg' | 'vegan';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  description: string;
  dietary: DietaryType;
  spiciness?: 0 | 1 | 2 | 3; // 0=mild, 3=extra spicy
  isAvailable: boolean;
  preparationTimeMinutes: number;
  image?: string;
}

export type OrderItemStatus = 'received' | 'preparing' | 'ready' | 'served' | 'cancelled';

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
  status: OrderItemStatus;
  addedAt: string;
  servedAt?: string;
}

export type OrderStatus = 
  | 'received' 
  | 'preparing' 
  | 'served' 
  | 'bill_requested' 
  | 'awaiting_cash' 
  | 'paid' 
  | 'cancelled';

export interface KitchenTicket {
  kotNumber: number;
  orderId: string;
  tableNumber: number;
  tableId: string;
  waiterName: string;
  items: OrderItem[];
  createdAt: string;
  specialInstructions?: string;
}

export type PaymentMethod = 'UPI' | 'CASH' | 'CARD' | 'NET_BANKING';

export type PaymentStatus = 'pending' | 'awaiting_verification' | 'verified' | 'failed';

export interface Payment {
  id: string;
  orderId: string;
  tableNumber: number;
  amount: number;
  subtotal: number;
  gstAmount: number;
  serviceChargeAmount: number;
  discountAmount: number;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  verifiedByCashier: boolean;
  transactionRef?: string;
  cashTendered?: number;
  changeGiven?: number;
  timestamp: string;
  verifiedAt?: string;
  cashierName?: string;
}

export interface Order {
  id: string;
  orderNumber: number;
  tableId: string;
  tableNumber: number;
  waiterId: string;
  waiterName: string;
  status: OrderStatus;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
  guestCount: number;
  subtotal: number;
  gstRate: number; // 0.05 default
  gstAmount: number;
  serviceChargeRate: number; // 0.05 default
  serviceChargeAmount: number;
  discountAmount: number;
  totalAmount: number;
  payment?: Payment;
  kots: KitchenTicket[];
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole;
  action: string;
  details: string;
  tableNumber?: number;
  orderId?: string;
  type: 'order' | 'kitchen' | 'billing' | 'cash' | 'system' | 'menu';
}

export interface RestaurantSettings {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  gstin: string;
  upiVpa: string;
  upiPayeeName: string;
  gstPercent: number;
  serviceChargePercent: number;
  currencySymbol: string;
}
