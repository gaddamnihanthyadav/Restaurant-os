import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  UserRole,
  RestaurantTable,
  MenuItem,
  Order,
  OrderItem,
  OrderItemStatus,
  OrderStatus,
  Payment,
  PaymentMethod,
  AuditLog,
  KitchenTicket,
  RestaurantSettings,
} from '../types';
import {
  INITIAL_SETTINGS,
  INITIAL_TABLES,
  INITIAL_MENU_ITEMS,
  INITIAL_ORDERS,
  INITIAL_AUDIT_LOGS,
  HISTORICAL_COMPLETED_PAYMENTS,
} from '../mockData';
import { soundFx } from '../utils/audio';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'alert';
  timestamp: string;
  read: boolean;
  tableNumber?: number;
  orderId?: string;
}

interface POSContextType {
  // Current user & role
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  waiterName: string;
  setWaiterName: (name: string) => void;
  cashierName: string;
  setCashierName: (name: string) => void;

  // Data
  tables: RestaurantTable[];
  menuItems: MenuItem[];
  orders: Order[];
  completedPayments: Payment[];
  auditLogs: AuditLog[];
  settings: RestaurantSettings;
  notifications: NotificationItem[];
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;

  // Selected Table & Drawer states
  selectedTableId: string | null;
  setSelectedTableId: (id: string | null) => void;

  // Waiter Actions
  createOrder: (tableId: string, items: { menuItem: MenuItem; quantity: number; notes?: string }[], guestCount: number) => Order | null;
  addItemsToOrder: (orderId: string, items: { menuItem: MenuItem; quantity: number; notes?: string }[]) => boolean;
  requestBill: (tableId: string) => void;
  initiatePayment: (orderId: string, method: PaymentMethod, meta?: { cashTendered?: number; changeGiven?: number; transactionRef?: string }) => void;
  
  // Kitchen Actions
  updateOrderItemStatus: (orderId: string, itemId: string, newStatus: OrderItemStatus) => void;
  updateEntireKotStatus: (orderId: string, kotNumber: number, newStatus: OrderItemStatus) => void;
  
  // Cashier Actions
  confirmCashSettlement: (orderId: string) => void;
  confirmDigitalPayment: (orderId: string) => void;
  rejectPayment: (orderId: string, reason: string) => void;

  // Table Management Actions
  setTableStatus: (tableId: string, status: RestaurantTable['status']) => void;
  resetTable: (tableId: string) => void;

  // Menu Management
  toggleItemAvailability: (itemId: string) => void;
  updateMenuItem: (item: MenuItem) => void;
  addMenuItem: (item: Omit<MenuItem, 'id'>) => void;

  // Settings & Utilities
  updateSettings: (newSettings: Partial<RestaurantSettings>) => void;
  dismissNotification: (id: string) => void;
  clearAllNotifications: () => void;
  simulateLiveCustomerOrder: () => void;
  resetDemoData: () => void;

  // Quick Getters
  getActiveOrderForTable: (tableId: string) => Order | undefined;
  getKots: () => KitchenTicket[];
  pendingCashOrdersCount: number;
}

const POSContext = createContext<POSContextType | undefined>(undefined);

const STORAGE_KEYS = {
  TABLES: 'dineflow_tables_v1',
  MENU: 'dineflow_menu_v1',
  ORDERS: 'dineflow_orders_v1',
  PAYMENTS: 'dineflow_payments_v1',
  LOGS: 'dineflow_logs_v1',
  SETTINGS: 'dineflow_settings_v1',
  NOTIFS: 'dineflow_notifs_v1',
};

export const POSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentRole, setCurrentRole] = useState<UserRole>('waiter');
  const [waiterName, setWaiterName] = useState<string>('Rahul Verma');
  const [cashierName, setCashierName] = useState<string>('Priya Sharma');
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(true);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);

  // Initialize state from LocalStorage or Defaults
  const [tables, setTables] = useState<RestaurantTable[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TABLES);
      return saved ? JSON.parse(saved) : INITIAL_TABLES;
    } catch {
      return INITIAL_TABLES;
    }
  });

  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MENU);
      return saved ? JSON.parse(saved) : INITIAL_MENU_ITEMS;
    } catch {
      return INITIAL_MENU_ITEMS;
    }
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ORDERS);
      return saved ? JSON.parse(saved) : INITIAL_ORDERS;
    } catch {
      return INITIAL_ORDERS;
    }
  });

  const [completedPayments, setCompletedPayments] = useState<Payment[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PAYMENTS);
      return saved ? JSON.parse(saved) : HISTORICAL_COMPLETED_PAYMENTS.map((p, idx) => ({
        ...p,
        subtotal: p.amount * 0.9,
        gstAmount: p.amount * 0.05,
        serviceChargeAmount: p.amount * 0.05,
        discountAmount: 0,
      }));
    } catch {
      return [];
    }
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LOGS);
      return saved ? JSON.parse(saved) : INITIAL_AUDIT_LOGS;
    } catch {
      return INITIAL_AUDIT_LOGS;
    }
  });

  const [settings, setSettings] = useState<RestaurantSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return saved ? JSON.parse(saved) : INITIAL_SETTINGS;
    } catch {
      return INITIAL_SETTINGS;
    }
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'notif-init',
      title: 'Cashier Attention Required',
      message: 'Table 12 is awaiting Cash settlement approval of ₹3,938.',
      type: 'alert',
      timestamp: new Date().toISOString(),
      read: false,
      tableNumber: 12,
      orderId: 'ord-104',
    }
  ]);

  const setSoundEnabled = (enabled: boolean) => {
    setSoundEnabledState(enabled);
    soundFx.soundEnabled = enabled;
  };

  // Sync to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(tables));
      localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(menuItems));
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
      localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(completedPayments));
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(auditLogs));
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.warn('Storage sync failed', e);
    }
  }, [tables, menuItems, orders, completedPayments, auditLogs, settings]);

  // Real-time broadcast channel across browser tabs
  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
    const channel = new BroadcastChannel('dineflow_pos_realtime_sync');

    channel.onmessage = (event) => {
      const { type, payload } = event.data;
      if (type === 'STATE_UPDATE') {
        if (payload.tables) setTables(payload.tables);
        if (payload.orders) setOrders(payload.orders);
        if (payload.completedPayments) setCompletedPayments(payload.completedPayments);
        if (payload.auditLogs) setAuditLogs(payload.auditLogs);
        if (payload.menuItems) setMenuItems(payload.menuItems);
      } else if (type === 'NOTIFICATION') {
        setNotifications((prev) => [payload, ...prev]);
        if (payload.type === 'alert') {
          soundFx.playAlert();
        }
      }
    };

    return () => {
      channel.close();
    };
  }, []);

  const broadcastState = useCallback((partialState: Record<string, unknown>) => {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        const channel = new BroadcastChannel('dineflow_pos_realtime_sync');
        channel.postMessage({ type: 'STATE_UPDATE', payload: partialState });
        channel.close();
      } catch {
        // Safe fallback
      }
    }
  }, []);

  const addNotification = useCallback((title: string, message: string, type: 'info' | 'success' | 'warning' | 'alert', meta?: { tableNumber?: number; orderId?: string }) => {
    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title,
      message,
      type,
      timestamp: new Date().toISOString(),
      read: false,
      ...meta,
    };
    setNotifications((prev) => [newNotif, ...prev.slice(0, 40)]);

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        const channel = new BroadcastChannel('dineflow_pos_realtime_sync');
        channel.postMessage({ type: 'NOTIFICATION', payload: newNotif });
        channel.close();
      } catch {
        // Safe fallback
      }
    }
  }, []);

  const logAudit = useCallback((action: string, details: string, type: AuditLog['type'], meta?: { tableNumber?: number; orderId?: string }) => {
    const newLog: AuditLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toISOString(),
      actor: currentRole === 'waiter' ? waiterName : currentRole === 'cashier' ? cashierName : currentRole === 'kitchen' ? 'Kitchen Station' : 'Admin',
      role: currentRole,
      action,
      details,
      type,
      ...meta,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  }, [currentRole, waiterName, cashierName]);

  // Find active order for a table
  const getActiveOrderForTable = useCallback((tableId: string): Order | undefined => {
    const table = tables.find((t) => t.id === tableId);
    if (!table || !table.currentOrderId) return undefined;
    return orders.find((o) => o.id === table.currentOrderId && o.status !== 'paid' && o.status !== 'cancelled');
  }, [tables, orders]);

  // Aggregate all Kitchen Tickets
  const getKots = useCallback((): KitchenTicket[] => {
    const allKots: KitchenTicket[] = [];
    orders.forEach((order) => {
      if (order.status !== 'paid' && order.status !== 'cancelled' && order.kots) {
        order.kots.forEach((kot) => allKots.push(kot));
      }
    });
    return allKots.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders]);

  // Create new order on table
  const createOrder = useCallback((tableId: string, items: { menuItem: MenuItem; quantity: number; notes?: string }[], guestCount: number): Order | null => {
    const table = tables.find((t) => t.id === tableId);
    if (!table) return null;

    const orderNumber = 100 + orders.length + 1;
    const kotNumber = 1000 + (orders.flatMap((o) => o.kots || []).length + 1);
    const orderId = `ord-${orderNumber}`;
    const now = new Date().toISOString();

    const orderItems: OrderItem[] = items.map((it, idx) => ({
      id: `oi-${Date.now()}-${idx}`,
      menuItemId: it.menuItem.id,
      name: it.menuItem.name,
      price: it.menuItem.price,
      quantity: it.quantity,
      notes: it.notes,
      status: 'received',
      addedAt: now,
    }));

    const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const gstAmount = Math.round(subtotal * (settings.gstPercent / 100));
    const serviceChargeAmount = Math.round(subtotal * (settings.serviceChargePercent / 100));
    const totalAmount = subtotal + gstAmount + serviceChargeAmount;

    const newKot: KitchenTicket = {
      kotNumber,
      orderId,
      tableNumber: table.tableNumber,
      tableId: table.id,
      waiterName,
      items: orderItems,
      createdAt: now,
    };

    const newOrder: Order = {
      id: orderId,
      orderNumber,
      tableId: table.id,
      tableNumber: table.tableNumber,
      waiterId: 'w-active',
      waiterName,
      status: 'received',
      items: orderItems,
      guestCount: guestCount || table.capacity,
      subtotal,
      gstRate: settings.gstPercent / 100,
      gstAmount,
      serviceChargeRate: settings.serviceChargePercent / 100,
      serviceChargeAmount,
      discountAmount: 0,
      totalAmount,
      createdAt: now,
      updatedAt: now,
      kots: [newKot],
    };

    const updatedTables = tables.map((t) =>
      t.id === tableId
        ? {
            ...t,
            status: 'occupied' as const,
            currentOrderId: orderId,
            activeGuests: guestCount,
            waiterName,
            occupiedSince: now,
          }
        : t
    );

    const updatedOrders = [newOrder, ...orders];

    setTables(updatedTables);
    setOrders(updatedOrders);

    soundFx.playOrderPlaced();
    logAudit('Order Created & KOT Sent', `Order #${orderNumber} for Table ${table.tableNumber} (${guestCount} guests). Total: ₹${totalAmount}`, 'order', {
      tableNumber: table.tableNumber,
      orderId,
    });

    addNotification(
      `New KOT #${kotNumber} ➔ Table ${table.tableNumber}`,
      `${waiterName} sent ${orderItems.length} items to kitchen`,
      'info',
      { tableNumber: table.tableNumber, orderId }
    );

    broadcastState({ tables: updatedTables, orders: updatedOrders });
    return newOrder;
  }, [tables, orders, settings, waiterName, logAudit, addNotification, broadcastState]);

  // Add more items to an existing active order
  const addItemsToOrder = useCallback((orderId: string, items: { menuItem: MenuItem; quantity: number; notes?: string }[]): boolean => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return false;

    const now = new Date().toISOString();
    const kotNumber = 1000 + (orders.flatMap((o) => o.kots || []).length + 1);

    const newOrderItems: OrderItem[] = items.map((it, idx) => ({
      id: `oi-${Date.now()}-${idx}`,
      menuItemId: it.menuItem.id,
      name: it.menuItem.name,
      price: it.menuItem.price,
      quantity: it.quantity,
      notes: it.notes,
      status: 'received',
      addedAt: now,
    }));

    const mergedItems = [...order.items, ...newOrderItems];
    const subtotal = mergedItems.reduce((sum, item) => (item.status !== 'cancelled' ? sum + item.price * item.quantity : sum), 0);
    const gstAmount = Math.round(subtotal * order.gstRate);
    const serviceChargeAmount = Math.round(subtotal * order.serviceChargeRate);
    const totalAmount = subtotal + gstAmount + serviceChargeAmount - order.discountAmount;

    const incrementalKot: KitchenTicket = {
      kotNumber,
      orderId: order.id,
      tableNumber: order.tableNumber,
      tableId: order.tableId,
      waiterName: order.waiterName || waiterName,
      items: newOrderItems,
      createdAt: now,
    };

    const updatedOrder: Order = {
      ...order,
      items: mergedItems,
      subtotal,
      gstAmount,
      serviceChargeAmount,
      totalAmount,
      updatedAt: now,
      kots: [...(order.kots || []), incrementalKot],
    };

    const updatedOrders = orders.map((o) => (o.id === orderId ? updatedOrder : o));
    setOrders(updatedOrders);

    soundFx.playOrderPlaced();
    logAudit('Added Items to Order', `KOT #${kotNumber} added to Order #${order.orderNumber} (Table ${order.tableNumber})`, 'order', {
      tableNumber: order.tableNumber,
      orderId: order.id,
    });

    addNotification(
      `Running KOT #${kotNumber} ➔ Table ${order.tableNumber}`,
      `Added ${newOrderItems.length} items to order #${order.orderNumber}`,
      'info',
      { tableNumber: order.tableNumber, orderId: order.id }
    );

    broadcastState({ orders: updatedOrders });
    return true;
  }, [orders, waiterName, logAudit, addNotification, broadcastState]);

  // Update order item status in KDS (received -> preparing -> ready -> served)
  const updateOrderItemStatus = useCallback((orderId: string, itemId: string, newStatus: OrderItemStatus) => {
    setOrders((prevOrders) => {
      const updated = prevOrders.map((ord) => {
        if (ord.id !== orderId) return ord;

        const updatedItems = ord.items.map((it) => {
          if (it.id === itemId) {
            return {
              ...it,
              status: newStatus,
              servedAt: newStatus === 'served' ? new Date().toISOString() : it.servedAt,
            };
          }
          return it;
        });

        // Determine overall order status
        const allServed = updatedItems.every((i) => i.status === 'served' || i.status === 'cancelled');
        const anyReady = updatedItems.some((i) => i.status === 'ready');
        const anyPreparing = updatedItems.some((i) => i.status === 'preparing');

        let nextOrderStatus: OrderStatus = ord.status;
        if (ord.status !== 'bill_requested' && ord.status !== 'awaiting_cash' && ord.status !== 'paid') {
          if (allServed) nextOrderStatus = 'served';
          else if (anyReady) nextOrderStatus = 'preparing';
          else if (anyPreparing) nextOrderStatus = 'preparing';
        }

        // Also update items inside KOT tickets
        const updatedKots = (ord.kots || []).map((kot) => ({
          ...kot,
          items: kot.items.map((ki) => (ki.id === itemId ? { ...ki, status: newStatus } : ki)),
        }));

        return {
          ...ord,
          items: updatedItems,
          status: nextOrderStatus,
          kots: updatedKots,
          updatedAt: new Date().toISOString(),
        };
      });

      broadcastState({ orders: updated });
      return updated;
    });

    if (newStatus === 'ready') {
      soundFx.playKitchenBell();
      const ord = orders.find((o) => o.id === orderId);
      if (ord) {
        addNotification(
          `Dish Ready to Serve! 🔔`,
          `Items ready for Table ${ord.tableNumber}`,
          'success',
          { tableNumber: ord.tableNumber, orderId }
        );
      }
    }
  }, [orders, broadcastState, addNotification]);

  // Update entire KOT ticket at once
  const updateEntireKotStatus = useCallback((orderId: string, kotNumber: number, newStatus: OrderItemStatus) => {
    setOrders((prevOrders) => {
      const updated = prevOrders.map((ord) => {
        if (ord.id !== orderId) return ord;

        const kot = ord.kots?.find((k) => k.kotNumber === kotNumber);
        const itemIdsInKot = new Set(kot?.items.map((i) => i.id) || []);

        const updatedItems = ord.items.map((it) => {
          if (itemIdsInKot.has(it.id)) {
            return {
              ...it,
              status: newStatus,
              servedAt: newStatus === 'served' ? new Date().toISOString() : it.servedAt,
            };
          }
          return it;
        });

        const updatedKots = (ord.kots || []).map((k) => {
          if (k.kotNumber === kotNumber) {
            return {
              ...k,
              items: k.items.map((ki) => ({ ...ki, status: newStatus })),
            };
          }
          return k;
        });

        return {
          ...ord,
          items: updatedItems,
          kots: updatedKots,
          updatedAt: new Date().toISOString(),
        };
      });

      broadcastState({ orders: updated });
      return updated;
    });

    if (newStatus === 'ready') {
      soundFx.playKitchenBell();
    }
  }, [broadcastState]);

  // Waiter requests bill for table
  const requestBill = useCallback((tableId: string) => {
    const table = tables.find((t) => t.id === tableId);
    if (!table || !table.currentOrderId) return;

    const updatedTables = tables.map((t) => (t.id === tableId ? { ...t, status: 'billing' as const } : t));
    const updatedOrders = orders.map((o) => (o.id === table.currentOrderId ? { ...o, status: 'bill_requested' as const } : o));

    setTables(updatedTables);
    setOrders(updatedOrders);

    logAudit('Bill Requested', `Bill requested for Table ${table.tableNumber}`, 'billing', {
      tableNumber: table.tableNumber,
      orderId: table.currentOrderId,
    });

    addNotification(
      `Bill Requested: Table ${table.tableNumber}`,
      `Customer requested bill total of ₹${orders.find(o => o.id === table.currentOrderId)?.totalAmount || 0}`,
      'warning',
      { tableNumber: table.tableNumber, orderId: table.currentOrderId }
    );

    broadcastState({ tables: updatedTables, orders: updatedOrders });
  }, [tables, orders, logAudit, addNotification, broadcastState]);

  // Initiate Payment from Waiter Tablet
  const initiatePayment = useCallback((
    orderId: string,
    method: PaymentMethod,
    meta?: { cashTendered?: number; changeGiven?: number; transactionRef?: string }
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    const paymentId = `pay-${Date.now()}`;
    const now = new Date().toISOString();

    const isCash = method === 'CASH';

    const paymentObj: Payment = {
      id: paymentId,
      orderId: order.id,
      tableNumber: order.tableNumber,
      amount: order.totalAmount,
      subtotal: order.subtotal,
      gstAmount: order.gstAmount,
      serviceChargeAmount: order.serviceChargeAmount,
      discountAmount: order.discountAmount,
      paymentMethod: method,
      status: isCash ? 'awaiting_verification' : 'pending',
      verifiedByCashier: false,
      transactionRef: meta?.transactionRef || (method === 'UPI' ? `UPI-${Math.floor(10000000 + Math.random() * 90000000)}` : undefined),
      cashTendered: meta?.cashTendered,
      changeGiven: meta?.changeGiven,
      timestamp: now,
    };

    const nextOrderStatus: OrderStatus = isCash ? 'awaiting_cash' : 'bill_requested';

    const updatedOrders = orders.map((o) =>
      o.id === orderId
        ? {
            ...o,
            status: nextOrderStatus,
            payment: paymentObj,
            updatedAt: now,
          }
        : o
    );

    const updatedTables = tables.map((t) => (t.id === order.tableId ? { ...t, status: 'billing' as const } : t));

    setOrders(updatedOrders);
    setTables(updatedTables);

    if (isCash) {
      soundFx.playAlert();
      logAudit(
        'Cash Payment Initiated 💵',
        `Cash ₹${order.totalAmount} tendered for Table ${order.tableNumber}. Awaiting Cashier confirmation.`,
        'cash',
        { tableNumber: order.tableNumber, orderId }
      );
      addNotification(
        `🚨 Awaiting Cash Confirmation: Table ${order.tableNumber}`,
        `Amount ₹${order.totalAmount} tendered (Cashier approval required)`,
        'alert',
        { tableNumber: order.tableNumber, orderId }
      );
    } else {
      logAudit(
        `${method} Payment Initiated`,
        `Method: ${method}, Amount: ₹${order.totalAmount} for Table ${order.tableNumber}`,
        'billing',
        { tableNumber: order.tableNumber, orderId }
      );
    }

    broadcastState({ orders: updatedOrders, tables: updatedTables });
  }, [orders, tables, logAudit, addNotification, broadcastState]);

  // Cashier Confirms Cash Payment (CASH SETTLEMENT GATE)
  const confirmCashSettlement = useCallback((orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order || !order.payment) return;

    const now = new Date().toISOString();
    const verifiedPayment: Payment = {
      ...order.payment,
      status: 'verified',
      verifiedByCashier: true,
      verifiedAt: now,
      cashierName,
    };

    const updatedOrder: Order = {
      ...order,
      status: 'paid',
      payment: verifiedPayment,
      updatedAt: now,
    };

    const updatedOrders = orders.map((o) => (o.id === orderId ? updatedOrder : o));
    const updatedPayments = [verifiedPayment, ...completedPayments];

    // Reset table back to available / cleaned
    const updatedTables = tables.map((t) =>
      t.id === order.tableId
        ? {
            ...t,
            status: 'available' as const,
            currentOrderId: undefined,
            activeGuests: undefined,
            waiterName: undefined,
            occupiedSince: undefined,
          }
        : t
    );

    setOrders(updatedOrders);
    setCompletedPayments(updatedPayments);
    setTables(updatedTables);

    soundFx.playCashRegister();
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {
      // Ignore
    }

    logAudit(
      'Cash Received & Verified ✅',
      `Cashier ${cashierName} confirmed Cash ₹${order.totalAmount} for Table ${order.tableNumber}. Order settled.`,
      'cash',
      { tableNumber: order.tableNumber, orderId }
    );

    addNotification(
      `Payment Settled: Table ${order.tableNumber}`,
      `Cashier confirmed ₹${order.totalAmount} (Cash). Table is now Available.`,
      'success',
      { tableNumber: order.tableNumber, orderId }
    );

    broadcastState({
      orders: updatedOrders,
      tables: updatedTables,
      completedPayments: updatedPayments,
    });
  }, [orders, tables, completedPayments, cashierName, logAudit, addNotification, broadcastState]);

  // Cashier Confirms Digital Payment (UPI / Card / Net Banking)
  const confirmDigitalPayment = useCallback((orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    const now = new Date().toISOString();
    const payment = order.payment || {
      id: `pay-${Date.now()}`,
      orderId: order.id,
      tableNumber: order.tableNumber,
      amount: order.totalAmount,
      subtotal: order.subtotal,
      gstAmount: order.gstAmount,
      serviceChargeAmount: order.serviceChargeAmount,
      discountAmount: order.discountAmount,
      paymentMethod: 'UPI' as const,
      status: 'verified' as const,
      verifiedByCashier: true,
      transactionRef: `UPI-${Math.floor(10000000 + Math.random() * 90000000)}`,
      timestamp: now,
    };

    const verifiedPayment: Payment = {
      ...payment,
      status: 'verified',
      verifiedByCashier: true,
      verifiedAt: now,
      cashierName,
    };

    const updatedOrder: Order = {
      ...order,
      status: 'paid',
      payment: verifiedPayment,
      updatedAt: now,
    };

    const updatedOrders = orders.map((o) => (o.id === orderId ? updatedOrder : o));
    const updatedPayments = [verifiedPayment, ...completedPayments];

    const updatedTables = tables.map((t) =>
      t.id === order.tableId
        ? {
            ...t,
            status: 'available' as const,
            currentOrderId: undefined,
            activeGuests: undefined,
            waiterName: undefined,
            occupiedSince: undefined,
          }
        : t
    );

    setOrders(updatedOrders);
    setCompletedPayments(updatedPayments);
    setTables(updatedTables);

    soundFx.playCashRegister();
    try {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    } catch {
      // Ignore
    }

    logAudit(
      `${verifiedPayment.paymentMethod} Payment Verified ✅`,
      `Payment of ₹${order.totalAmount} verified for Table ${order.tableNumber}.`,
      'billing',
      { tableNumber: order.tableNumber, orderId }
    );

    addNotification(
      `Table ${order.tableNumber} Paid & Cleared`,
      `Verified ${verifiedPayment.paymentMethod} ₹${order.totalAmount}`,
      'success',
      { tableNumber: order.tableNumber, orderId }
    );

    broadcastState({
      orders: updatedOrders,
      tables: updatedTables,
      completedPayments: updatedPayments,
    });
  }, [orders, tables, completedPayments, cashierName, logAudit, addNotification, broadcastState]);

  // Reject payment attempt
  const rejectPayment = useCallback((orderId: string, reason: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    const updatedOrders = orders.map((o) =>
      o.id === orderId
        ? {
            ...o,
            status: 'bill_requested' as const,
            payment: o.payment ? { ...o.payment, status: 'failed' as const } : undefined,
          }
        : o
    );

    setOrders(updatedOrders);
    logAudit('Payment Rejected ❌', `Cashier rejected payment for Table ${order.tableNumber}: ${reason}`, 'billing', {
      tableNumber: order.tableNumber,
      orderId,
    });

    addNotification(
      `Payment Verification Failed: Table ${order.tableNumber}`,
      `Reason: ${reason}`,
      'alert',
      { tableNumber: order.tableNumber, orderId }
    );

    broadcastState({ orders: updatedOrders });
  }, [orders, logAudit, addNotification, broadcastState]);

  // Table Status change
  const setTableStatus = useCallback((tableId: string, status: RestaurantTable['status']) => {
    setTables((prev) => {
      const updated = prev.map((t) => (t.id === tableId ? { ...t, status } : t));
      broadcastState({ tables: updated });
      return updated;
    });
  }, [broadcastState]);

  // Reset table directly
  const resetTable = useCallback((tableId: string) => {
    const table = tables.find((t) => t.id === tableId);
    if (!table) return;

    const updatedTables = tables.map((t) =>
      t.id === tableId
        ? {
            ...t,
            status: 'available' as const,
            currentOrderId: undefined,
            activeGuests: undefined,
            waiterName: undefined,
            occupiedSince: undefined,
          }
        : t
    );

    setTables(updatedTables);
    logAudit('Table Reset', `Table ${table.tableNumber} reset to Available`, 'system', { tableNumber: table.tableNumber });
    broadcastState({ tables: updatedTables });
  }, [tables, logAudit, broadcastState]);

  // Toggle item 86 availability
  const toggleItemAvailability = useCallback((itemId: string) => {
    setMenuItems((prev) => {
      const updated = prev.map((m) => {
        if (m.id === itemId) {
          const nextVal = !m.isAvailable;
          logAudit(
            nextVal ? 'Item Restocked' : 'Item 86ed / Out of Stock',
            `${m.name} marked ${nextVal ? 'Available' : 'Unavailable'}`,
            'menu'
          );
          return { ...m, isAvailable: nextVal };
        }
        return m;
      });
      broadcastState({ menuItems: updated });
      return updated;
    });
  }, [logAudit, broadcastState]);

  const updateMenuItem = useCallback((item: MenuItem) => {
    setMenuItems((prev) => {
      const updated = prev.map((m) => (m.id === item.id ? item : m));
      broadcastState({ menuItems: updated });
      return updated;
    });
    logAudit('Menu Item Updated', `Updated details for ${item.name}`, 'menu');
  }, [logAudit, broadcastState]);

  const addMenuItem = useCallback((item: Omit<MenuItem, 'id'>) => {
    const newItem: MenuItem = {
      ...item,
      id: `m-${Date.now()}`,
    };
    setMenuItems((prev) => {
      const updated = [...prev, newItem];
      broadcastState({ menuItems: updated });
      return updated;
    });
    logAudit('New Menu Item Added', `Added ${newItem.name} to ${newItem.category}`, 'menu');
  }, [logAudit, broadcastState]);

  const updateSettings = useCallback((newSettings: Partial<RestaurantSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      broadcastState({ settings: updated });
      return updated;
    });
    logAudit('Settings Updated', 'Restaurant profile and tax configuration modified', 'system');
  }, [logAudit, broadcastState]);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  // Simulate live incoming order for showcase
  const simulateLiveCustomerOrder = useCallback(() => {
    const availTable = tables.find((t) => t.status === 'available');
    if (!availTable) {
      addNotification('Simulator Note', 'All tables currently occupied. Reset or clear a table first.', 'info');
      return;
    }

    // Pick 2-3 random available menu items
    const availableItems = menuItems.filter((m) => m.isAvailable);
    const selectedItems = [
      availableItems[Math.floor(Math.random() * availableItems.length)],
      availableItems[Math.floor(Math.random() * availableItems.length)],
    ].filter(Boolean);

    const itemsPayload = selectedItems.map((item) => ({
      menuItem: item,
      quantity: Math.floor(Math.random() * 2) + 1,
      notes: Math.random() > 0.5 ? 'Chef recommendation spice' : undefined,
    }));

    createOrder(availTable.id, itemsPayload, Math.floor(Math.random() * availTable.capacity) + 1);
  }, [tables, menuItems, createOrder, addNotification]);

  // Reset to default demo data
  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.TABLES);
    localStorage.removeItem(STORAGE_KEYS.MENU);
    localStorage.removeItem(STORAGE_KEYS.ORDERS);
    localStorage.removeItem(STORAGE_KEYS.PAYMENTS);
    localStorage.removeItem(STORAGE_KEYS.LOGS);
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);

    setTables(INITIAL_TABLES);
    setMenuItems(INITIAL_MENU_ITEMS);
    setOrders(INITIAL_ORDERS);
    setCompletedPayments(HISTORICAL_COMPLETED_PAYMENTS.map((p) => ({
      ...p,
      subtotal: p.amount * 0.9,
      gstAmount: p.amount * 0.05,
      serviceChargeAmount: p.amount * 0.05,
      discountAmount: 0,
    })));
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setSettings(INITIAL_SETTINGS);
    setSelectedTableId(null);

    addNotification('Demo Data Reset', 'Reset all tables, orders, and logs to initial state.', 'info');
  }, [addNotification]);

  const pendingCashOrdersCount = useMemo(() => {
    return orders.filter((o) => o.status === 'awaiting_cash' || (o.payment?.paymentMethod === 'CASH' && o.payment?.status === 'awaiting_verification')).length;
  }, [orders]);

  const value = useMemo(
    () => ({
      currentRole,
      setCurrentRole,
      waiterName,
      setWaiterName,
      cashierName,
      setCashierName,
      tables,
      menuItems,
      orders,
      completedPayments,
      auditLogs,
      settings,
      notifications,
      soundEnabled,
      setSoundEnabled,
      selectedTableId,
      setSelectedTableId,
      createOrder,
      addItemsToOrder,
      requestBill,
      initiatePayment,
      updateOrderItemStatus,
      updateEntireKotStatus,
      confirmCashSettlement,
      confirmDigitalPayment,
      rejectPayment,
      setTableStatus,
      resetTable,
      toggleItemAvailability,
      updateMenuItem,
      addMenuItem,
      updateSettings,
      dismissNotification,
      clearAllNotifications,
      simulateLiveCustomerOrder,
      resetDemoData,
      getActiveOrderForTable,
      getKots,
      pendingCashOrdersCount,
    }),
    [
      currentRole,
      waiterName,
      cashierName,
      tables,
      menuItems,
      orders,
      completedPayments,
      auditLogs,
      settings,
      notifications,
      soundEnabled,
      selectedTableId,
      createOrder,
      addItemsToOrder,
      requestBill,
      initiatePayment,
      updateOrderItemStatus,
      updateEntireKotStatus,
      confirmCashSettlement,
      confirmDigitalPayment,
      rejectPayment,
      setTableStatus,
      resetTable,
      toggleItemAvailability,
      updateMenuItem,
      addMenuItem,
      updateSettings,
      dismissNotification,
      clearAllNotifications,
      simulateLiveCustomerOrder,
      resetDemoData,
      getActiveOrderForTable,
      getKots,
      pendingCashOrdersCount,
    ]
  );

  return <POSContext.Provider value={value}>{children}</POSContext.Provider>;
};

export const usePOS = (): POSContextType => {
  const context = useContext(POSContext);
  if (!context) {
    throw new Error('usePOS must be used within a POSProvider');
  }
  return context;
};
