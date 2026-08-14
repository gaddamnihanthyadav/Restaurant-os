import React, { useState } from 'react';
import { usePOS } from '../context/POSContext';
import { UserRole } from '../types';
import {
  UtensilsCrossed,
  ChefHat,
  Receipt,
  BarChart3,
  Volume2,
  VolumeX,
  PlusCircle,
  Bell,
  RefreshCw,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const {
    currentRole,
    setCurrentRole,
    soundEnabled,
    setSoundEnabled,
    notifications,
    pendingCashOrdersCount,
    getKots,
    simulateLiveCustomerOrder,
    resetDemoData,
    dismissNotification,
    clearAllNotifications,
    waiterName,
    cashierName,
    settings,
  } = usePOS();

  const [showNotifications, setShowNotifications] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

  React.useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const activeKotsCount = getKots().filter((k) => k.items.some((i) => i.status !== 'served' && i.status !== 'cancelled')).length;
  const unreadNotifsCount = notifications.filter((n) => !n.read).length;

  const roles: { id: UserRole; label: string; icon: React.ReactNode; badge?: number; badgeColor?: string }[] = [
    {
      id: 'waiter',
      label: 'Waiter Tablet',
      icon: <UtensilsCrossed className="w-4 h-4" />,
    },
    {
      id: 'kitchen',
      label: 'Kitchen KDS',
      icon: <ChefHat className="w-4 h-4" />,
      badge: activeKotsCount > 0 ? activeKotsCount : undefined,
      badgeColor: 'bg-amber-500 text-white',
    },
    {
      id: 'cashier',
      label: 'Cashier Console',
      icon: <Receipt className="w-4 h-4" />,
      badge: pendingCashOrdersCount > 0 ? pendingCashOrdersCount : undefined,
      badgeColor: 'bg-rose-500 text-white animate-pulse',
    },
    {
      id: 'owner',
      label: 'Owner Dashboard',
      icon: <BarChart3 className="w-4 h-4" />,
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-slate-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
        {/* Brand & Live status */}
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-sm shadow-blue-600/30">
            D
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-base tracking-tight text-white">{settings.name}</span>
              <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                SYSTEM ONLINE
              </span>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-2">
              <span className="hidden sm:inline">{settings.tagline}</span>
              <span className="hidden sm:inline text-slate-600">•</span>
              <span className="flex items-center gap-1 font-mono text-slate-300">
                <Clock className="w-3 h-3 text-blue-400" />
                {currentTime}
              </span>
            </p>
          </div>
        </div>

        {/* Role Selector Tabs */}
        <nav className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 shadow-inner overflow-x-auto max-w-full">
          {roles.map((r) => {
            const isActive = currentRole === r.id;
            return (
              <button
                key={r.id}
                id={`role-btn-${r.id}`}
                onClick={() => setCurrentRole(r.id)}
                className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-600 text-white font-semibold shadow-md shadow-blue-900/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {r.icon}
                <span>{r.label}</span>
                {r.badge !== undefined && (
                  <span
                    className={`inline-flex items-center justify-center text-[10px] font-bold px-1.5 py-0.2 rounded-full min-w-4 h-4 ${
                      r.badgeColor || 'bg-amber-500 text-white'
                    }`}
                  >
                    {r.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right utility controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Quick simulator button */}
          <button
            id="sim-order-btn"
            onClick={simulateLiveCustomerOrder}
            title="Simulate incoming guest order on an available table"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-blue-400 border border-slate-700 transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-400 animate-spin" />
            <span className="hidden lg:inline">+ Sim Order</span>
          </button>

          {/* Sound Toggle */}
          <button
            id="sound-toggle-btn"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-xl text-xs border transition ${
              soundEnabled
                ? 'bg-slate-800 text-blue-400 border-slate-700 hover:bg-slate-700'
                : 'bg-slate-800 text-slate-500 border-slate-800 hover:bg-slate-700'
            }`}
            title={soundEnabled ? 'Audio alerts enabled' : 'Audio muted'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Notifications button */}
          <div className="relative">
            <button
              id="notifs-toggle-btn"
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-xl text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
              title="Recent alerts & logs"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white rounded-full text-[10px] flex items-center justify-center font-bold shadow-xs">
                  {Math.min(notifications.length, 9)}
                </span>
              )}
            </button>

            {/* Notifications Dropdown Drawer */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 p-4 overflow-hidden text-slate-900 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Live Activity Feed</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={clearAllNotifications}
                      className="text-xs text-slate-400 hover:text-slate-600 transition font-medium"
                    >
                      Clear
                    </button>
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">No active alerts right now</div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-3 rounded-xl text-xs border transition ${
                          n.type === 'alert'
                            ? 'bg-rose-50 border-rose-200 text-rose-900'
                            : n.type === 'success'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : n.type === 'warning'
                            ? 'bg-amber-50 border-amber-200 text-amber-900'
                            : 'bg-slate-50 border-slate-200 text-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <div className="font-bold text-xs flex items-center gap-1.5">
                            {n.type === 'alert' && <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                            {n.type === 'success' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                            {n.title}
                          </div>
                          <button
                            onClick={() => dismissNotification(n.id)}
                            className="text-slate-400 hover:text-slate-600 p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                        <p className="mt-1 text-xs opacity-90 leading-relaxed">{n.message}</p>
                        <div className="mt-2 text-[10px] text-slate-400 flex items-center justify-between">
                          <span>{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                          {n.tableNumber && <span className="font-mono font-bold">Table #{n.tableNumber}</span>}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Reset Demo button */}
          <button
            id="reset-demo-btn"
            onClick={resetDemoData}
            title="Reset system to fresh starter data"
            className="p-2 rounded-xl text-xs bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 transition"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
