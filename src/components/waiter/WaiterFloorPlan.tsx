import React, { useState } from 'react';
import { usePOS } from '../../context/POSContext';
import { TableSection, TableStatus, RestaurantTable } from '../../types';
import { formatCurrency } from '../../utils/upi';
import {
  Users,
  Clock,
  Utensils,
  Receipt,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCcw,
} from 'lucide-react';

interface WaiterFloorPlanProps {
  onSelectTableForOrder: (table: RestaurantTable) => void;
  onOpenBilling: (table: RestaurantTable) => void;
}

export const WaiterFloorPlan: React.FC<WaiterFloorPlanProps> = ({
  onSelectTableForOrder,
  onOpenBilling,
}) => {
  const {
    tables,
    orders,
    setTableStatus,
    resetTable,
    waiterName,
    setWaiterName,
    getActiveOrderForTable,
  } = usePOS();

  const [activeSection, setActiveSection] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const sections: (TableSection | 'All')[] = ['All', 'Main Hall', 'Patio Garden', 'VIP Lounge', 'Rooftop Bar'];

  const filteredTables = tables.filter((t) => {
    const matchesSection = activeSection === 'All' || t.section === activeSection;
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSection && matchesStatus;
  });

  // Calculate quick stats
  const totalCount = tables.length;
  const availableCount = tables.filter((t) => t.status === 'available').length;
  const occupiedCount = tables.filter((t) => t.status === 'occupied').length;
  const billingCount = tables.filter((t) => t.status === 'billing').length;
  const otherCount = totalCount - availableCount - occupiedCount - billingCount;

  const getElapsedMinutes = (timestamp?: string) => {
    if (!timestamp) return null;
    const diffMs = new Date().getTime() - new Date(timestamp).getTime();
    return Math.max(1, Math.floor(diffMs / (1000 * 60)));
  };

  return (
    <div className="space-y-5">
      {/* Waiter Profile & Floor Overview Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg shadow-xs">
            🍽️
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">Waiter Floor Grid</h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium">
                Staff Terminal
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
              <span>Active Server:</span>
              <input
                type="text"
                value={waiterName}
                onChange={(e) => setWaiterName(e.target.value)}
                className="bg-slate-50 border border-slate-300 px-2.5 py-0.5 rounded-lg text-blue-600 font-bold focus:outline-none focus:border-blue-500 text-xs w-32 sm:w-40"
              />
            </div>
          </div>
        </div>

        {/* Color-Coded Status Legend & Quick Counters */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs w-full md:w-auto">
          <button
            onClick={() => setStatusFilter(statusFilter === 'available' ? 'all' : 'available')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition ${
              statusFilter === 'available'
                ? 'bg-emerald-50 border-emerald-500 text-emerald-700 font-semibold'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-emerald-300'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>Available</span>
            <span className="font-bold text-emerald-600 font-mono ml-1">{availableCount}</span>
          </button>

          <button
            onClick={() => setStatusFilter(statusFilter === 'occupied' ? 'all' : 'occupied')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition ${
              statusFilter === 'occupied'
                ? 'bg-amber-50 border-amber-500 text-amber-800 font-semibold'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-amber-300'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span>Occupied</span>
            <span className="font-bold text-amber-600 font-mono ml-1">{occupiedCount}</span>
          </button>

          <button
            onClick={() => setStatusFilter(statusFilter === 'billing' ? 'all' : 'billing')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition ${
              statusFilter === 'billing'
                ? 'bg-rose-50 border-rose-500 text-rose-700 font-semibold'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-rose-300'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span>Bill Pending</span>
            <span className="font-bold text-rose-600 font-mono ml-1">{billingCount}</span>
          </button>

          {otherCount > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-slate-50 border-slate-200 text-slate-500">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
              <span>Cleaning/Res.</span>
              <span className="font-bold text-purple-600 font-mono ml-1">{otherCount}</span>
            </div>
          )}
        </div>
      </div>

      {/* Section Switcher Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {sections.map((sec) => (
          <button
            key={sec}
            id={`sec-tab-${sec.replace(/\s+/g, '-').toLowerCase()}`}
            onClick={() => setActiveSection(sec)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeSection === sec
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {sec}
          </button>
        ))}
      </div>

      {/* Table Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredTables.map((table) => {
          const activeOrder = getActiveOrderForTable(table.id);
          const elapsedMins = getElapsedMinutes(table.occupiedSince);

          // Determine visual styling based on table status
          let statusBorderColor = 'border-2 border-emerald-200 hover:border-emerald-400';
          let statusBadgeBg = 'bg-emerald-100 text-emerald-700';
          let statusDot = 'bg-emerald-500';
          let statusLabel = 'Available';

          if (table.status === 'occupied') {
            statusBorderColor = 'border-2 border-amber-400 shadow-sm';
            statusBadgeBg = 'bg-amber-100 text-amber-700';
            statusDot = 'bg-amber-500';
            statusLabel = 'Dining';
          } else if (table.status === 'billing') {
            statusBorderColor = 'border-2 border-rose-400 shadow-md ring-2 ring-rose-50';
            statusBadgeBg = 'bg-rose-100 text-rose-700';
            statusDot = 'bg-rose-500';
            statusLabel = activeOrder?.status === 'awaiting_cash' ? 'Pending Cash' : 'Billing';
          } else if (table.status === 'cleaning') {
            statusBorderColor = 'border-2 border-purple-200';
            statusBadgeBg = 'bg-purple-100 text-purple-700';
            statusDot = 'bg-purple-500';
            statusLabel = 'Needs Cleaning';
          } else if (table.status === 'reserved') {
            statusBorderColor = 'border-2 border-blue-200';
            statusBadgeBg = 'bg-blue-100 text-blue-700';
            statusDot = 'bg-blue-500';
            statusLabel = 'Reserved';
          }

          return (
            <div
              key={table.id}
              id={`table-card-${table.tableNumber}`}
              className={`rounded-2xl p-5 bg-white border transition-all flex flex-col justify-between group shadow-xs hover:shadow-md ${statusBorderColor}`}
            >
              <div>
                {/* Top Table Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-800 font-black text-xl shadow-xs group-hover:scale-105 transition-transform">
                      {table.tableNumber}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                        <span>{table.label}</span>
                        <span className="text-xs text-slate-400 font-normal">({table.section})</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>Seats {table.capacity}</span>
                        {table.activeGuests && (
                          <span className="text-amber-600 font-semibold">• {table.activeGuests} seated</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Status pill */}
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${statusBadgeBg}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
                    {statusLabel}
                  </span>
                </div>

                {/* Table Body / Order summary if active */}
                {activeOrder ? (
                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-mono">Order #{activeOrder.orderNumber}</span>
                      <span className="font-bold text-slate-900 text-sm">{formatCurrency(activeOrder.totalAmount)}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <div className="flex items-center gap-1">
                        <Utensils className="w-3.5 h-3.5 text-blue-600" />
                        <span className="font-medium text-slate-700">{activeOrder.items.length} items</span>
                      </div>
                      {elapsedMins && (
                        <div className="flex items-center gap-1 text-slate-500 font-mono text-xs">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{elapsedMins}m elapsed</span>
                        </div>
                      )}
                    </div>

                    {table.waiterName && (
                      <div className="text-xs text-slate-500 flex items-center gap-1">
                        <span>Server:</span>
                        <span className="text-slate-800 font-semibold">{table.waiterName}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 pt-3 border-t border-slate-100 text-center py-2">
                    {table.status === 'available' ? (
                      <p className="text-xs text-slate-400 font-medium">Ready for new party</p>
                    ) : table.status === 'cleaning' ? (
                      <button
                        onClick={() => resetTable(table.id)}
                        className="text-xs font-semibold text-purple-600 hover:text-purple-700 flex items-center justify-center gap-1 mx-auto"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Table Clean
                      </button>
                    ) : (
                      <p className="text-xs text-slate-400">Reserved for booking</p>
                    )}
                  </div>
                )}
              </div>

              {/* Action Buttons Footer */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                {table.status === 'available' ? (
                  <button
                    id={`btn-open-order-${table.tableNumber}`}
                    onClick={() => onSelectTableForOrder(table)}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-blue-500/20 transition active:scale-95"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    Take Order
                  </button>
                ) : activeOrder ? (
                  <>
                    <button
                      id={`btn-edit-order-${table.tableNumber}`}
                      onClick={() => onSelectTableForOrder(table)}
                      className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1 border border-slate-200 transition"
                    >
                      <Utensils className="w-3.5 h-3.5 text-blue-600" />
                      View / Add
                    </button>
                    <button
                      id={`btn-bill-table-${table.tableNumber}`}
                      onClick={() => onOpenBilling(table)}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-sm transition"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      Settle Bill
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => resetTable(table.id)}
                    className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <RefreshCcw className="w-3.5 h-3.5 text-slate-400" />
                    Reset to Available
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
