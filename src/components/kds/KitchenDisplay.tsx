import React, { useState, useEffect } from 'react';
import { usePOS } from '../../context/POSContext';
import { OrderItemStatus, KitchenTicket } from '../../types';
import {
  ChefHat,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Utensils,
  BellRing,
  Filter,
  CheckCheck,
} from 'lucide-react';

export const KitchenDisplay: React.FC = () => {
  const { orders, updateOrderItemStatus, updateEntireKotStatus, getKots } = usePOS();

  const [activeFilter, setActiveFilter] = useState<'all' | 'preparing' | 'ready' | 'served'>('all');
  const [nowTimestamp, setNowTimestamp] = useState(Date.now());

  // Update clock ticker every 10 seconds for real-time elapsed minutes
  useEffect(() => {
    const timer = setInterval(() => setNowTimestamp(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  const allKots = getKots();

  const filteredKots = allKots.filter((kot) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'preparing') {
      return kot.items.some((i) => i.status === 'received' || i.status === 'preparing');
    }
    if (activeFilter === 'ready') {
      return kot.items.some((i) => i.status === 'ready');
    }
    if (activeFilter === 'served') {
      return kot.items.every((i) => i.status === 'served' || i.status === 'cancelled');
    }
    return true;
  });

  const getKotElapsedMinutes = (createdAt: string) => {
    const diffMs = nowTimestamp - new Date(createdAt).getTime();
    return Math.max(0, Math.floor(diffMs / (1000 * 60)));
  };

  const getStatusBadge = (status: OrderItemStatus) => {
    switch (status) {
      case 'received':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'preparing':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'ready':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200 animate-pulse';
      case 'served':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'cancelled':
        return 'bg-rose-100 text-rose-800 border-rose-200';
    }
  };

  const getNextStatus = (current: OrderItemStatus): OrderItemStatus => {
    switch (current) {
      case 'received':
        return 'preparing';
      case 'preparing':
        return 'ready';
      case 'ready':
        return 'served';
      default:
        return current;
    }
  };

  const getNextStatusLabel = (current: OrderItemStatus): string => {
    switch (current) {
      case 'received':
        return 'Start Cooking';
      case 'preparing':
        return 'Mark Ready 🔔';
      case 'ready':
        return 'Serve to Table';
      case 'served':
        return 'Served ✓';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-6">
      {/* KDS Header Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg">
            👨‍🍳
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900">Kitchen Display System (KDS)</h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-blue-600 border border-slate-200 font-semibold font-mono">
                Live Station
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Real-time ticket routing & food preparation pipeline
            </p>
          </div>
        </div>

        {/* Filter Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
              activeFilter === 'all'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            All KOTs ({allKots.length})
          </button>
          <button
            onClick={() => setActiveFilter('preparing')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
              activeFilter === 'preparing'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-white text-slate-600 hover:text-amber-700 border border-slate-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            Active Cooking
          </button>
          <button
            onClick={() => setActiveFilter('ready')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
              activeFilter === 'ready'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-white text-slate-600 hover:text-emerald-700 border border-slate-200'
            }`}
          >
            <BellRing className="w-3.5 h-3.5 text-emerald-500" />
            Ready for Pickup
          </button>
        </div>
      </div>

      {/* KOT Grid */}
      {filteredKots.length === 0 ? (
        <div className="py-16 text-center bg-white border border-dashed border-slate-200 rounded-2xl space-y-2 shadow-xs">
          <ChefHat className="w-12 h-12 text-slate-400 mx-auto" />
          <h3 className="font-bold text-slate-800 text-sm">All Kitchen Orders Clear!</h3>
          <p className="text-xs text-slate-500">No pending tickets in this category right now.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredKots.map((kot) => {
            const elapsed = getKotElapsedMinutes(kot.createdAt);
            const isDelayed = elapsed > 15;
            const isWarning = elapsed > 10 && elapsed <= 15;
            const allReady = kot.items.every((i) => i.status === 'ready' || i.status === 'served');
            const allServed = kot.items.every((i) => i.status === 'served');

            let headerBg = 'bg-slate-50/80 border-slate-100';
            if (isDelayed && !allServed) {
              headerBg = 'bg-rose-50 border-rose-200 ring-1 ring-rose-300';
            } else if (isWarning && !allServed) {
              headerBg = 'bg-amber-50 border-amber-200';
            }

            return (
              <div
                key={`${kot.orderId}-${kot.kotNumber}`}
                id={`kot-ticket-${kot.kotNumber}`}
                className={`rounded-2xl bg-white border flex flex-col justify-between shadow-xs hover:shadow-md transition-all ${
                  isDelayed && !allServed ? 'border-rose-400' : 'border-slate-200'
                }`}
              >
                <div>
                  {/* KOT Header */}
                  <div className={`p-4 rounded-t-2xl border-b flex items-start justify-between ${headerBg}`}>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-xl text-blue-600 font-mono tracking-tight">
                          TABLE {kot.tableNumber}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono font-medium border border-slate-200">
                          KOT #{kot.kotNumber}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Waiter: <strong className="text-slate-800">{kot.waiterName}</strong>
                      </p>
                    </div>

                    {/* Timer */}
                    <div
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-mono font-bold border ${
                        isDelayed && !allServed
                          ? 'bg-rose-600 text-white border-rose-500 animate-pulse shadow-xs'
                          : isWarning && !allServed
                          ? 'bg-amber-500 text-white border-amber-400 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 shadow-xs'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{elapsed}m ago</span>
                    </div>
                  </div>

                  {/* KOT Items Checklist */}
                  <div className="p-4 space-y-2.5">
                    {kot.items.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm text-blue-600 font-mono">
                              {item.quantity}x
                            </span>
                            <h5 className="font-bold text-xs sm:text-sm text-slate-900">
                              {item.name}
                            </h5>
                          </div>
                          {item.notes && (
                            <p className="text-[11px] font-medium text-amber-900 italic mt-1 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                              *{item.notes}
                            </p>
                          )}
                          <div className="mt-2">
                            <span
                              className={`inline-flex text-[10px] uppercase font-bold px-2 py-0.5 rounded-md border ${getStatusBadge(
                                item.status
                              )}`}
                            >
                              {item.status}
                            </span>
                          </div>
                        </div>

                        {/* Individual Item Status Trigger */}
                        {item.status !== 'served' && item.status !== 'cancelled' && (
                          <button
                            onClick={() =>
                              updateOrderItemStatus(kot.orderId, item.id, getNextStatus(item.status))
                            }
                            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-[11px] font-bold transition active:scale-95 whitespace-nowrap shadow-xs"
                          >
                            {getNextStatusLabel(item.status)}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ticket Bottom Actions */}
                <div className="p-4 pt-2 border-t border-slate-100 space-y-2">
                  {!allReady && !allServed && (
                    <button
                      onClick={() => updateEntireKotStatus(kot.orderId, kot.kotNumber, 'ready')}
                      className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition"
                    >
                      <BellRing className="w-3.5 h-3.5" />
                      Mark Entire Ticket Ready
                    </button>
                  )}

                  {allReady && !allServed && (
                    <button
                      onClick={() => updateEntireKotStatus(kot.orderId, kot.kotNumber, 'served')}
                      className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark All Served to Table {kot.tableNumber}
                    </button>
                  )}

                  {allServed && (
                    <div className="text-center py-2 text-xs text-emerald-600 font-bold flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> All Dishes Served to Table {kot.tableNumber}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
