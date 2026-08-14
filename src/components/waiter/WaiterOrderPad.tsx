import React, { useState, useMemo } from 'react';
import { usePOS } from '../../context/POSContext';
import { RestaurantTable, MenuItem, MenuCategory, DietaryType, OrderItem } from '../../types';
import { formatCurrency } from '../../utils/upi';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ChefHat,
  Send,
  Receipt,
  ArrowLeft,
  Flame,
  Leaf,
  Drumstick,
  CheckCircle2,
  Clock,
  Sparkles,
  MessageSquare,
} from 'lucide-react';

interface WaiterOrderPadProps {
  table: RestaurantTable;
  onBack: () => void;
  onProceedToBilling: () => void;
}

export const WaiterOrderPad: React.FC<WaiterOrderPadProps> = ({
  table,
  onBack,
  onProceedToBilling,
}) => {
  const {
    menuItems,
    getActiveOrderForTable,
    createOrder,
    addItemsToOrder,
    settings,
    waiterName,
  } = usePOS();

  const activeOrder = getActiveOrderForTable(table.id);

  // New items added during this active ordering session
  const [cart, setCart] = useState<{ menuItem: MenuItem; quantity: number; notes: string }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | 'All'>('All');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [guestCount, setGuestCount] = useState<number>(activeOrder?.guestCount || table.capacity || 2);
  const [editingNotesItemId, setEditingNotesItemId] = useState<string | null>(null);

  const categories: (MenuCategory | 'All')[] = [
    'All',
    'Starters & Tandoor',
    'Main Course',
    'Breads & Rice',
    'Beverages & Mocktails',
    'Desserts',
    'Chef Specials',
  ];

  const filteredMenuItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchDietary = dietaryFilter === 'all' || item.dietary === dietaryFilter;
      const matchSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchDietary && matchSearch;
    });
  }, [menuItems, selectedCategory, dietaryFilter, searchQuery]);

  const addToCart = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.menuItem.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.menuItem.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { menuItem: item, quantity: 1, notes: '' }];
    });
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart((prev) => {
      return prev
        .map((i) => {
          if (i.menuItem.id === itemId) {
            const nextQty = i.quantity + delta;
            return nextQty > 0 ? { ...i, quantity: nextQty } : null;
          }
          return i;
        })
        .filter(Boolean) as { menuItem: MenuItem; quantity: number; notes: string }[];
    });
  };

  const updateNotes = (itemId: string, notes: string) => {
    setCart((prev) =>
      prev.map((i) => (i.menuItem.id === itemId ? { ...i, notes } : i))
    );
  };

  const cartSubtotal = cart.reduce((sum, i) => sum + i.menuItem.price * i.quantity, 0);
  const existingSubtotal = activeOrder?.subtotal || 0;
  const combinedSubtotal = existingSubtotal + cartSubtotal;
  const estimatedGst = Math.round(combinedSubtotal * (settings.gstPercent / 100));
  const estimatedTotal = combinedSubtotal + estimatedGst + Math.round(combinedSubtotal * (settings.serviceChargePercent / 100));

  const handleSendToKitchen = () => {
    if (cart.length === 0) return;

    if (!activeOrder) {
      // Create new order
      createOrder(table.id, cart, guestCount);
    } else {
      // Add items to existing active order
      addItemsToOrder(activeOrder.id, cart);
    }

    // Clear draft cart
    setCart([]);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      {/* LEFT / MAIN: Menu Catalog */}
      <div className="flex-1 w-full space-y-4">
        {/* Header Navigation & Table Info */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              title="Return to floor plan"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-black text-blue-600 font-mono">TABLE {table.tableNumber}</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium">
                  {table.section}
                </span>
                {activeOrder && (
                  <span className="text-xs font-mono text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Order #{activeOrder.orderNumber}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Server: <strong className="text-slate-800">{waiterName}</strong>
              </p>
            </div>
          </div>

          {/* Guest counter */}
          {!activeOrder && (
            <div className="flex items-center gap-2 text-xs text-slate-700 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <span className="font-medium text-slate-500">Guests:</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setGuestCount(Math.max(1, guestCount - 1))}
                  className="w-6 h-6 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700"
                >
                  -
                </button>
                <span className="font-bold font-mono px-1 text-blue-600 text-sm">{guestCount}</span>
                <button
                  onClick={() => setGuestCount(guestCount + 1)}
                  className="w-6 h-6 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700"
                >
                  +
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Filters & Search */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes, drinks, appetizers..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 shadow-xs transition"
              />
            </div>

            {/* Dietary Type Pills */}
            <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-xs self-start">
              <button
                onClick={() => setDietaryFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  dietaryFilter === 'all'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setDietaryFilter('veg')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  dietaryFilter === 'veg'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-emerald-700'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Veg
              </button>
              <button
                onClick={() => setDietaryFilter('non-veg')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  dietaryFilter === 'non-veg'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-rose-700'
                }`}
              >
                <Drumstick className="w-3 h-3" />
                Non-Veg
              </button>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                    : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMenuItems.map((item) => {
            const inCart = cart.find((c) => c.menuItem.id === item.id);

            return (
              <div
                key={item.id}
                id={`menu-item-${item.id}`}
                className={`p-4 rounded-2xl bg-white border transition-all flex flex-col justify-between shadow-xs hover:shadow-md ${
                  !item.isAvailable
                    ? 'opacity-50 border-slate-200'
                    : inCart
                    ? 'border-blue-500 ring-2 ring-blue-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {item.dietary === 'veg' && (
                        <span className="w-4 h-4 border border-emerald-600 flex items-center justify-center p-0.5 rounded shrink-0">
                          <span className="w-2 h-2 rounded-full bg-emerald-600" />
                        </span>
                      )}
                      {item.dietary === 'non-veg' && (
                        <span className="w-4 h-4 border border-rose-600 flex items-center justify-center p-0.5 rounded shrink-0">
                          <span className="w-2 h-2 rounded-full bg-rose-600" />
                        </span>
                      )}
                      {item.dietary === 'vegan' && (
                        <span className="w-4 h-4 border border-teal-600 flex items-center justify-center p-0.5 rounded shrink-0">
                          <Leaf className="w-2.5 h-2.5 text-teal-600" />
                        </span>
                      )}
                      <h4 className="font-bold text-sm text-slate-900 leading-tight">
                        {item.name}
                      </h4>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>

                  <div className="flex items-center gap-3 mt-2.5 text-xs text-slate-500">
                    <span className="font-black text-blue-600 text-sm font-mono">
                      {formatCurrency(item.price)}
                    </span>
                    {item.spiciness !== undefined && item.spiciness > 0 && (
                      <span className="flex items-center gap-0.5 text-orange-500">
                        {Array.from({ length: item.spiciness }).map((_, i) => (
                          <Flame key={i} className="w-3 h-3 fill-orange-500" />
                        ))}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-slate-400">
                      <Clock className="w-3 h-3" />
                      {item.preparationTimeMinutes}m
                    </span>
                  </div>
                </div>

                {/* Add / Quantity Control */}
                <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between">
                  {!item.isAvailable ? (
                    <span className="text-xs font-bold text-rose-500 uppercase tracking-wider">
                      86 / Sold Out
                    </span>
                  ) : inCart ? (
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-6 h-6 rounded-lg bg-white hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold shadow-xs"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono font-bold text-blue-600 text-sm px-1.5">
                          {inCart.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-6 h-6 rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center font-bold shadow-xs"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        </button>
                      </div>

                      <button
                        onClick={() =>
                          setEditingNotesItemId(editingNotesItemId === item.id ? null : item.id)
                        }
                        className={`p-1.5 rounded-lg text-xs transition ${
                          inCart.notes
                            ? 'bg-blue-50 text-blue-600 border border-blue-200'
                            : 'text-slate-400 hover:text-slate-700'
                        }`}
                        title="Add cooking notes"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToCart(item)}
                      className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                      Add to KOT
                    </button>
                  )}
                </div>

                {/* Notes Input Drawer if open */}
                {editingNotesItemId === item.id && inCart && (
                  <div className="mt-2.5 pt-2 border-t border-slate-100">
                    <input
                      type="text"
                      value={inCart.notes}
                      onChange={(e) => updateNotes(item.id, e.target.value)}
                      placeholder="e.g. Extra crisp, less spicy, no onion..."
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                      autoFocus
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT: Active Order Cart & Submitted Items */}
      <div className="w-full lg:w-96 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm sticky top-20 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
              <ChefHat className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Table {table.tableNumber} Order Cart</h3>
          </div>
          {activeOrder && (
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
              Active Dining
            </span>
          )}
        </div>

        {/* Existing Submitted Items */}
        {activeOrder && activeOrder.items.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
              <span>Already In Kitchen ({activeOrder.items.length})</span>
              <span className="text-emerald-600 font-mono">{formatCurrency(activeOrder.subtotal)}</span>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
              {activeOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-medium text-slate-800 flex items-center gap-1.5">
                      <span className="font-bold text-blue-600">{item.quantity}x</span>
                      <span>{item.name}</span>
                    </div>
                    {item.notes && <p className="text-[11px] text-amber-600 italic">*{item.notes}</p>}
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-slate-800 font-mono">{formatCurrency(item.price * item.quantity)}</span>
                    <div>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase ${
                          item.status === 'served'
                            ? 'bg-emerald-100 text-emerald-700'
                            : item.status === 'ready'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Draft Items in Current Cart */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-blue-600 uppercase tracking-wider">
            <span>New Items for Kitchen ({cart.length})</span>
            {cart.length > 0 && (
              <button
                onClick={() => setCart([])}
                className="text-xs text-slate-400 hover:text-rose-600 flex items-center gap-1 transition font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="py-6 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50">
              <p className="text-xs text-slate-500 font-medium">No new items selected yet.</p>
              <p className="text-xs text-slate-400 mt-1">Select dishes from the menu to prepare KOT.</p>
            </div>
          ) : (
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {cart.map((cartItem) => (
                <div
                  key={cartItem.menuItem.id}
                  className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 flex items-center justify-between gap-2"
                >
                  <div className="flex-1">
                    <h5 className="font-bold text-xs text-slate-900">{cartItem.menuItem.name}</h5>
                    <p className="text-xs text-blue-600 font-mono font-bold mt-0.5">
                      {formatCurrency(cartItem.menuItem.price * cartItem.quantity)}
                    </p>
                    {cartItem.notes && (
                      <p className="text-[10px] text-slate-500 italic mt-0.5">*{cartItem.notes}</p>
                    )}
                  </div>

                  {/* Qty actions */}
                  <div className="flex items-center gap-1.5 bg-white px-2 py-1 rounded-lg border border-slate-200 shadow-xs">
                    <button
                      onClick={() => updateQuantity(cartItem.menuItem.id, -1)}
                      className="text-slate-500 hover:text-slate-900 p-0.5"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-bold text-xs font-mono px-1 text-slate-800">{cartItem.quantity}</span>
                    <button
                      onClick={() => updateQuantity(cartItem.menuItem.id, 1)}
                      className="text-blue-600 hover:text-blue-700 p-0.5"
                    >
                      <Plus className="w-3 h-3 stroke-[2.5]" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bill Calculations Summary */}
        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-2 text-xs text-slate-600">
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span className="font-mono font-semibold text-slate-800">{formatCurrency(combinedSubtotal)}</span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>GST ({settings.gstPercent}%):</span>
            <span className="font-mono">{formatCurrency(estimatedGst)}</span>
          </div>
          <div className="flex justify-between font-black text-base text-slate-900 pt-2 border-t border-slate-200">
            <span>Total Payable:</span>
            <span className="text-blue-600 font-mono">{formatCurrency(estimatedTotal)}</span>
          </div>
        </div>

        {/* Cart Action Buttons */}
        <div className="space-y-2.5 pt-1">
          <button
            id="send-kot-btn"
            disabled={cart.length === 0}
            onClick={handleSendToKitchen}
            className={`w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition active:scale-95 ${
              cart.length > 0
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Send className="w-4 h-4" />
            Send KOT to Kitchen ({cart.reduce((s, i) => s + i.quantity, 0)} items)
          </button>

          {activeOrder && (
            <button
              id="proceed-to-bill-btn"
              onClick={onProceedToBilling}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 border border-slate-200 transition"
            >
              <Receipt className="w-4 h-4 text-emerald-600" />
              Settle Bill / Checkout
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
