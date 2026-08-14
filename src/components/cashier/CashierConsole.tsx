import React, { useState } from 'react';
import { usePOS } from '../../context/POSContext';
import { Order, Payment } from '../../types';
import { formatCurrency } from '../../utils/upi';
import { ReceiptModal } from '../common/ReceiptModal';
import {
  Receipt,
  Banknote,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Printer,
  ShieldCheck,
  CreditCard,
  QrCode,
  Building2,
  Wallet,
  XCircle,
  Sparkles,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

export const CashierConsole: React.FC = () => {
  const {
    orders,
    completedPayments,
    confirmCashSettlement,
    confirmDigitalPayment,
    rejectPayment,
    cashierName,
    setCashierName,
    settings,
  } = usePOS();

  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<Order | null>(null);
  const [rejectDialogOrderId, setRejectDialogOrderId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('Short cash tendered or counterfeit note check required');

  // Orders awaiting Cashier verification
  const pendingCashOrders = orders.filter(
    (o) =>
      o.status === 'awaiting_cash' ||
      (o.payment?.paymentMethod === 'CASH' && o.payment?.status === 'awaiting_verification')
  );

  // Orders in digital billing or active checkout
  const activeBillingOrders = orders.filter(
    (o) => o.status === 'bill_requested' && o.payment?.paymentMethod !== 'CASH'
  );

  // Cash Drawer calculation
  const openingFloat = 10000;
  const cashPayments = completedPayments.filter((p) => p.paymentMethod === 'CASH' && p.status === 'verified');
  const totalCashCollected = cashPayments.reduce((sum, p) => sum + (p.cashTendered || p.amount), 0);
  const totalChangeGiven = cashPayments.reduce((sum, p) => sum + (p.changeGiven || 0), 0);
  const netCashInDrawer = openingFloat + totalCashCollected - totalChangeGiven;

  const handleConfirmCash = (orderId: string) => {
    confirmCashSettlement(orderId);
  };

  const handleReject = (orderId: string) => {
    rejectPayment(orderId, rejectReason);
    setRejectDialogOrderId(null);
  };

  return (
    <div className="space-y-6">
      {/* Cashier Bar & Cash Drawer Balance Summary */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 font-bold text-lg">
            💵
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900">Cashier Billing & Settlement Console</h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-rose-600 border border-slate-200 font-semibold font-mono">
                Cash Gate Active
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
              <span>Duty Cashier:</span>
              <input
                type="text"
                value={cashierName}
                onChange={(e) => setCashierName(e.target.value)}
                className="bg-slate-50 border border-slate-300 px-2 py-0.5 rounded-lg text-blue-600 font-medium focus:outline-none focus:border-blue-500 text-xs w-32 sm:w-40"
              />
            </div>
          </div>
        </div>

        {/* Real-time Cash Drawer Reconciliation Widget */}
        <div className="flex flex-wrap items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs w-full lg:w-auto">
          <div className="flex items-center gap-2 pr-3 border-r border-slate-200">
            <Wallet className="w-4 h-4 text-emerald-600" />
            <div>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Opening Float</span>
              <span className="font-mono font-bold text-slate-800">{formatCurrency(openingFloat)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 pr-3 border-r border-slate-200">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            <div>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Cash Collected</span>
              <span className="font-mono font-bold text-emerald-600">+{formatCurrency(totalCashCollected)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Drawer Balance</span>
              <span className="font-mono font-black text-blue-600 text-sm">{formatCurrency(netCashInDrawer)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* CASH SETTLEMENT GATE: High Priority Alert Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
            <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider">
              Cash Settlement Gate — Awaiting Verification ({pendingCashOrders.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Tables cannot be cleared until Cash is confirmed received
          </span>
        </div>

        {pendingCashOrders.length === 0 ? (
          <div className="p-6 bg-white border border-slate-200 rounded-2xl text-center space-y-1 shadow-xs">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <p className="font-bold text-xs text-slate-800">No Pending Cash Verifications</p>
            <p className="text-xs text-slate-500">All cash transactions have been reconciled with the physical drawer.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingCashOrders.map((order) => {
              const payment = order.payment;
              const tendered = payment?.cashTendered || order.totalAmount;
              const change = payment?.changeGiven || Math.max(0, tendered - order.totalAmount);

              return (
                <div
                  key={order.id}
                  id={`cash-gate-card-${order.tableNumber}`}
                  className="rounded-2xl bg-white border-2 border-rose-400 p-5 shadow-lg space-y-4 animate-in fade-in zoom-in-95 duration-200"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-2xl text-rose-600 font-mono">
                          TABLE {order.tableNumber}
                        </span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-200">
                          Cash Clearance Required
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        Order #{order.orderNumber} • Waiter: <strong className="text-slate-900">{order.waiterName}</strong>
                      </p>
                    </div>

                    <button
                      onClick={() => setSelectedReceiptOrder(order)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                      title="View invoice"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Cash breakdown figures */}
                  <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-center">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Payable Bill</span>
                      <span className="font-mono font-black text-sm text-slate-900">{formatCurrency(order.totalAmount)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Cash Tendered</span>
                      <span className="font-mono font-black text-sm text-blue-600">{formatCurrency(tendered)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Change Return</span>
                      <span className="font-mono font-black text-sm text-emerald-600">{formatCurrency(change)}</span>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      id={`confirm-cash-btn-${order.tableNumber}`}
                      onClick={() => handleConfirmCash(order.id)}
                      className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20 active:scale-95 transition"
                    >
                      <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                      [Confirm Cash Received]
                    </button>

                    <button
                      onClick={() => setRejectDialogOrderId(order.id)}
                      className="py-3 px-3.5 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 text-xs font-semibold border border-slate-200 transition"
                      title="Reject or recount cash"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {rejectDialogOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 max-w-md w-full space-y-4 shadow-xl">
            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Reject / Recount Cash Settlement
            </h4>
            <p className="text-xs text-slate-500">
              State the reason for rejecting the cash confirmation. The waiter tablet will be notified.
            </p>
            <input
              type="text"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-rose-500"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRejectDialogOrderId(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(rejectDialogOrderId)}
                className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs"
              >
                Submit Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Digital & Active Billing Stream */}
      <div className="space-y-3">
        <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-blue-600" />
          Active Digital Billing Stream ({activeBillingOrders.length})
        </h3>

        {activeBillingOrders.length === 0 ? (
          <div className="p-5 bg-white border border-slate-200 rounded-2xl text-center text-xs text-slate-500 shadow-xs">
            No pending digital checkout sessions right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeBillingOrders.map((ord) => (
              <div
                key={ord.id}
                className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs hover:shadow-md transition"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-bold text-base text-blue-600">TABLE {ord.tableNumber}</span>
                    <p className="text-xs text-slate-500">Order #{ord.orderNumber} • {ord.waiterName}</p>
                  </div>
                  <span className="font-black text-sm text-slate-900 font-mono">
                    {formatCurrency(ord.totalAmount)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    onClick={() => setSelectedReceiptOrder(ord)}
                    className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium"
                  >
                    <Printer className="w-3.5 h-3.5" /> Invoice
                  </button>

                  <button
                    onClick={() => confirmDigitalPayment(ord.id)}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs"
                  >
                    Verify & Settle
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Completed Transactions Stream */}
      <div className="space-y-3">
        <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <Receipt className="w-4 h-4 text-emerald-600" />
          Recent Verified Settlements ({completedPayments.length})
        </h3>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Table</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Txn / Ref</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {completedPayments.slice(0, 10).map((pay) => (
                  <tr key={pay.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {new Date(pay.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">Table {pay.tableNumber}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                        {pay.paymentMethod === 'UPI' && <QrCode className="w-3 h-3 text-emerald-600" />}
                        {pay.paymentMethod === 'CASH' && <Banknote className="w-3 h-3 text-amber-600" />}
                        {pay.paymentMethod === 'CARD' && <CreditCard className="w-3 h-3 text-blue-600" />}
                        {pay.paymentMethod === 'NET_BANKING' && <Building2 className="w-3 h-3 text-purple-600" />}
                        {pay.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                      {pay.transactionRef || (pay.paymentMethod === 'CASH' ? `Cash Tend. ${formatCurrency(pay.cashTendered || pay.amount)}` : 'Verified')}
                    </td>
                    <td className="py-3 px-4 font-mono font-black text-blue-600">
                      {formatCurrency(pay.amount)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Settled
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {orders.find((o) => o.id === pay.orderId) && (
                        <button
                          onClick={() => setSelectedReceiptOrder(orders.find((o) => o.id === pay.orderId) || null)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium inline-flex items-center gap-1 border border-slate-200"
                        >
                          <Printer className="w-3 h-3" /> Reprint
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Printable Receipt Modal */}
      {selectedReceiptOrder && (
        <ReceiptModal
          order={selectedReceiptOrder}
          onClose={() => setSelectedReceiptOrder(null)}
        />
      )}
    </div>
  );
};
