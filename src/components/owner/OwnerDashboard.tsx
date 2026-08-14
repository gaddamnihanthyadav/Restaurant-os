import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { usePOS } from '../../context/POSContext';
import { PaymentMethod, AuditLog } from '../../types';
import { formatCurrency } from '../../utils/upi';
import {
  DollarSign,
  TrendingUp,
  Users,
  Clock,
  QrCode,
  Banknote,
  CreditCard,
  Building2,
  CheckCircle2,
  ShieldCheck,
  Search,
  Filter,
  Check,
  ToggleLeft,
  ToggleRight,
  AlertOctagon,
  FileSpreadsheet,
} from 'lucide-react';

export const OwnerDashboard: React.FC = () => {
  const {
    tables,
    orders,
    completedPayments,
    auditLogs,
    menuItems,
    toggleItemAvailability,
    settings,
  } = usePOS();

  const [activeLogFilter, setActiveLogFilter] = useState<string>('all');
  const [logSearchQuery, setLogSearchQuery] = useState<string>('');
  const [menuTab, setMenuTab] = useState<'analytics' | 'menu_manager' | 'audit_logs'>('analytics');

  // Revenue metrics calculations
  const totalGrossRevenue = completedPayments.reduce((sum, p) => sum + p.amount, 0);

  const revenueByMode = useMemo(() => {
    const counts: Record<PaymentMethod, number> = {
      UPI: 0,
      CASH: 0,
      CARD: 0,
      NET_BANKING: 0,
    };
    completedPayments.forEach((p) => {
      if (counts[p.paymentMethod] !== undefined) {
        counts[p.paymentMethod] += p.amount;
      }
    });
    return counts;
  }, [completedPayments]);

  const pieChartData = [
    { name: 'UPI', value: revenueByMode.UPI, color: '#10b981' },
    { name: 'Cash', value: revenueByMode.CASH, color: '#f59e0b' },
    { name: 'Card', value: revenueByMode.CARD, color: '#2563eb' },
    { name: 'Net Banking', value: revenueByMode.NET_BANKING, color: '#8b5cf6' },
  ].filter((d) => d.value > 0);

  // Hourly Revenue Velocity Simulation for Chart
  const hourlyRevenueData = [
    { hour: '12 PM', revenue: 1450, orders: 2 },
    { hour: '01 PM', revenue: 3890, orders: 4 },
    { hour: '02 PM', revenue: 5600, orders: 6 },
    { hour: '03 PM', revenue: 2100, orders: 2 },
    { hour: '04 PM', revenue: 1200, orders: 1 },
    { hour: '05 PM', revenue: 2800, orders: 3 },
    { hour: '06 PM', revenue: 4900, orders: 5 },
    { hour: '07 PM', revenue: 7800, orders: 8 },
    { hour: '08 PM', revenue: 11400, orders: 12 },
    { hour: '09 PM (Now)', revenue: totalGrossRevenue > 25000 ? totalGrossRevenue - 20000 : 8500, orders: completedPayments.length },
  ];

  // Top Selling Dishes Aggregation
  const topSellingDishes = useMemo(() => {
    const itemMap: Record<string, { name: string; count: number; totalRev: number }> = {};

    // From completed and active orders
    orders.forEach((o) => {
      o.items.forEach((it) => {
        if (!itemMap[it.name]) {
          itemMap[it.name] = { name: it.name, count: 0, totalRev: 0 };
        }
        itemMap[it.name].count += it.quantity;
        itemMap[it.name].totalRev += it.price * it.quantity;
      });
    });

    return Object.values(itemMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [orders]);

  // Turnaround time & Occupancy KPIs
  const totalTables = tables.length;
  const occupiedTables = tables.filter((t) => t.status === 'occupied' || t.status === 'billing').length;
  const occupancyPercentage = Math.round((occupiedTables / totalTables) * 100);
  const avgTurnaroundMins = 42; // standard fine-dine benchmark

  // Filtered Audit logs
  const filteredAuditLogs = auditLogs.filter((log) => {
    const matchesFilter = activeLogFilter === 'all' || log.type === activeLogFilter;
    const matchesSearch =
      log.action.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
      log.actor.toLowerCase().includes(logSearchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Top Header & Tab switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg">
            📊
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900">Owner & Admin Master Dashboard</h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                Executive View
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live revenue telemetry, payment reconciliation, table metrics & security audits
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 self-start">
          <button
            onClick={() => setMenuTab('analytics')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              menuTab === 'analytics'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Live Analytics
          </button>
          <button
            onClick={() => setMenuTab('menu_manager')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              menuTab === 'menu_manager'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Menu Stock (86)
          </button>
          <button
            onClick={() => setMenuTab('audit_logs')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              menuTab === 'audit_logs'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Audit Trail ({auditLogs.length})
          </button>
        </div>
      </div>

      {menuTab === 'analytics' && (
        <div className="space-y-6">
          {/* Executive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Gross Revenue */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-2 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Gross Revenue</span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <div className="font-extrabold text-2xl text-slate-900 font-mono">
                {formatCurrency(totalGrossRevenue)}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>+18.4% vs last week</span>
              </div>
            </div>

            {/* Total Orders Settled */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Orders Settled</span>
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="font-extrabold text-2xl text-slate-900 font-mono">
                {completedPayments.length} Tables
              </div>
              <p className="text-xs text-slate-500">Avg ticket: {formatCurrency(Math.round(totalGrossRevenue / Math.max(1, completedPayments.length)))}</p>
            </div>

            {/* Table Occupancy Rate */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Floor Occupancy</span>
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="font-extrabold text-2xl text-slate-900 font-mono">
                {occupancyPercentage}%
              </div>
              <p className="text-xs text-slate-500">{occupiedTables} of {totalTables} tables seated</p>
            </div>

            {/* Average Turnaround Time */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Avg Turnaround</span>
                <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="font-extrabold text-2xl text-slate-900 font-mono">
                {avgTurnaroundMins} mins
              </div>
              <p className="text-xs text-emerald-600 font-medium">Optimal kitchen efficiency</p>
            </div>
          </div>

          {/* Payment Mode Revenue Split Cards */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Revenue Breakdown by Payment Method
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* UPI */}
              <div className="bg-white border border-emerald-200 rounded-2xl p-4 space-y-2 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <QrCode className="w-4 h-4" /> UPI QR Instant
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono font-bold">
                    {Math.round((revenueByMode.UPI / Math.max(1, totalGrossRevenue)) * 100)}%
                  </span>
                </div>
                <div className="font-mono font-black text-xl text-slate-900">
                  {formatCurrency(revenueByMode.UPI)}
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="bg-emerald-500 h-1.5 rounded-full"
                    style={{ width: `${(revenueByMode.UPI / Math.max(1, totalGrossRevenue)) * 100}%` }}
                  />
                </div>
              </div>

              {/* CASH */}
              <div className="bg-white border border-amber-200 rounded-2xl p-4 space-y-2 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-amber-700">
                    <Banknote className="w-4 h-4" /> Cash (Gate Verified)
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono font-bold">
                    {Math.round((revenueByMode.CASH / Math.max(1, totalGrossRevenue)) * 100)}%
                  </span>
                </div>
                <div className="font-mono font-black text-xl text-slate-900">
                  {formatCurrency(revenueByMode.CASH)}
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="bg-amber-500 h-1.5 rounded-full"
                    style={{ width: `${(revenueByMode.CASH / Math.max(1, totalGrossRevenue)) * 100}%` }}
                  />
                </div>
              </div>

              {/* CARD */}
              <div className="bg-white border border-blue-200 rounded-2xl p-4 space-y-2 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-blue-700">
                    <CreditCard className="w-4 h-4" /> Card POS Swiper
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono font-bold">
                    {Math.round((revenueByMode.CARD / Math.max(1, totalGrossRevenue)) * 100)}%
                  </span>
                </div>
                <div className="font-mono font-black text-xl text-slate-900">
                  {formatCurrency(revenueByMode.CARD)}
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full"
                    style={{ width: `${(revenueByMode.CARD / Math.max(1, totalGrossRevenue)) * 100}%` }}
                  />
                </div>
              </div>

              {/* NET BANKING */}
              <div className="bg-white border border-purple-200 rounded-2xl p-4 space-y-2 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-purple-700">
                    <Building2 className="w-4 h-4" /> Net Banking
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono font-bold">
                    {Math.round((revenueByMode.NET_BANKING / Math.max(1, totalGrossRevenue)) * 100)}%
                  </span>
                </div>
                <div className="font-mono font-black text-xl text-slate-900">
                  {formatCurrency(revenueByMode.NET_BANKING)}
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="bg-purple-500 h-1.5 rounded-full"
                    style={{ width: `${(revenueByMode.NET_BANKING / Math.max(1, totalGrossRevenue)) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Sales Velocity Area Chart */}
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Hourly Revenue Velocity</h3>
                  <p className="text-xs text-slate-500">Hourly gross sales distribution</p>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 font-mono font-semibold">
                  Today
                </span>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourlyRevenueData}>
                    <defs>
                      <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="hour" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(val) => `₹${val / 1000}k`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', fontSize: '12px', color: '#0f172a', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      formatter={(val: unknown) => [formatCurrency(Number(val) || 0), 'Revenue']}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2.5} fillOpacity={1} fill="url(#revenueGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Payment Method Distribution Pie Chart */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Payment Modes Share</h3>
                <p className="text-xs text-slate-500">Digital vs Cash settlement split</p>
              </div>

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', fontSize: '12px', color: '#0f172a', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      formatter={(val: unknown) => [formatCurrency(Number(val) || 0), 'Share']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Pie Legends */}
              <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-slate-100">
                {pieChartData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-slate-700 font-medium">{item.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top Selling Dishes Table */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              🔥 Top Selling Menu Items Today
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {topSellingDishes.map((dish, idx) => (
                <div key={dish.name} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-blue-600 font-mono">#{idx + 1} Best Seller</span>
                  <h4 className="font-bold text-xs text-slate-900 line-clamp-1">{dish.name}</h4>
                  <div className="flex items-center justify-between text-xs pt-1 text-slate-500">
                    <span>{dish.count} ordered</span>
                    <span className="font-bold text-slate-900 font-mono">{formatCurrency(dish.totalRev)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Menu Manager Tab (86 Out of Stock Quick Toggle) */}
      {menuTab === 'menu_manager' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Live 86 / Out of Stock Control</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Instantly disable unavailable items across all waiter tablets and KDS in real time.
              </p>
            </div>
            <div className="text-xs text-slate-500">
              Total Items: <strong className="text-slate-900">{menuItems.length}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {menuItems.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition ${
                  item.isAvailable
                    ? 'bg-slate-50 border-slate-200'
                    : 'bg-rose-50/70 border-rose-200'
                }`}
              >
                <div>
                  <h4 className={`font-bold text-xs sm:text-sm ${item.isAvailable ? 'text-slate-900' : 'text-rose-700 line-through'}`}>
                    {item.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {item.category} • {formatCurrency(item.price)}
                  </p>
                </div>

                <button
                  id={`toggle-item-${item.id}`}
                  onClick={() => toggleItemAvailability(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    item.isAvailable
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs'
                  }`}
                >
                  {item.isAvailable ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      In Stock
                    </>
                  ) : (
                    <>
                      <AlertOctagon className="w-3.5 h-3.5" />
                      86 / Sold Out
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Audit Logs Tab */}
      {menuTab === 'audit_logs' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                Immutable System Audit Trail
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Complete forensic record of every order event, kitchen ticket, cash confirmation & discount.
              </p>
            </div>

            {/* Filter pills */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto">
              {['all', 'order', 'kitchen', 'cash', 'billing', 'menu'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setActiveLogFilter(filter)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase tracking-wider transition whitespace-nowrap ${
                    activeLogFilter === filter
                      ? 'bg-blue-600 text-white font-bold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={logSearchQuery}
              onChange={(e) => setLogSearchQuery(e.target.value)}
              placeholder="Search audit trail by actor, action or table #..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          {/* Audit Logs List */}
          <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
            {filteredAuditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{log.action}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-mono font-medium">
                      {log.role}
                    </span>
                    {log.tableNumber && (
                      <span className="text-[10px] font-bold text-blue-600 font-mono">
                        Table #{log.tableNumber}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{log.details}</p>
                </div>

                <div className="text-right shrink-0 sm:self-center">
                  <span className="text-[10px] text-slate-500 block font-mono">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">{log.actor}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
