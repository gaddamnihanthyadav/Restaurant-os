import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { usePOS } from '../../context/POSContext';
import { RestaurantTable, Order, PaymentMethod } from '../../types';
import { formatCurrency, generateUpiUrl } from '../../utils/upi';
import { ReceiptModal } from '../common/ReceiptModal';
import {
  X,
  Receipt,
  QrCode,
  Banknote,
  CreditCard,
  Building2,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Copy,
  Check,
  Clock,
  ShieldCheck,
} from 'lucide-react';

interface WaiterBillingModalProps {
  table: RestaurantTable;
  onClose: () => void;
}

export const WaiterBillingModal: React.FC<WaiterBillingModalProps> = ({ table, onClose }) => {
  const {
    getActiveOrderForTable,
    initiatePayment,
    confirmDigitalPayment,
    settings,
    requestBill,
  } = usePOS();

  const order = getActiveOrderForTable(table.id);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [cashTendered, setCashTendered] = useState<number>(order ? Math.ceil(order.totalAmount / 100) * 100 : 0);
  const [cardRef, setCardRef] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [showReceipt, setShowReceipt] = useState<boolean>(false);

  if (!order) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full text-center space-y-4 shadow-xl">
          <Receipt className="w-10 h-10 text-blue-600 mx-auto" />
          <h3 className="font-bold text-slate-900 text-sm">No Active Order for Table {table.tableNumber}</h3>
          <p className="text-xs text-slate-500">Please take an order from the floor plan first.</p>
          <button
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const changeDue = Math.max(0, (cashTendered || 0) - order.totalAmount);
  const isAwaitingCash = order.status === 'awaiting_cash' || (order.payment?.paymentMethod === 'CASH' && order.payment?.status === 'awaiting_verification');

  const upiUrl = generateUpiUrl({
    pa: settings.upiVpa,
    pn: settings.upiPayeeName,
    am: order.totalAmount,
    tn: `Table ${order.tableNumber} Bill`,
  });

  const handleCopyUpiLink = () => {
    navigator.clipboard.writeText(upiUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleInitiateCash = () => {
    initiatePayment(order.id, 'CASH', {
      cashTendered,
      changeGiven: changeDue,
    });
  };

  const handleCompleteDigital = () => {
    initiatePayment(order.id, paymentMethod, {
      transactionRef: cardRef || undefined,
    });
    // Complete digital directly or simulate auto-clear
    confirmDigitalPayment(order.id);
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
        <div className="bg-white border border-slate-200 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[95vh] text-slate-900">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 font-bold">
                💳
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-base text-slate-900">
                    Table {order.tableNumber} Checkout
                  </h3>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono font-medium">
                    Order #{order.orderNumber}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {order.guestCount} Guests • Waiter: {order.waiterName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowReceipt(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                View Invoice
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Main Body */}
          <div className="p-6 overflow-y-auto space-y-6">
            {/* Bill Calculation Breakdown */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Items Subtotal ({order.items.length} dishes):</span>
                <span className="font-mono text-slate-800 font-medium">{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>CGST + SGST ({settings.gstPercent}%):</span>
                <span className="font-mono text-slate-800 font-medium">{formatCurrency(order.gstAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Service Charge ({settings.serviceChargePercent}%):</span>
                <span className="font-mono text-slate-800 font-medium">{formatCurrency(order.serviceChargeAmount)}</span>
              </div>
              <div className="flex justify-between font-black text-lg text-slate-900 pt-2.5 border-t border-slate-200">
                <span>Grand Total Amount:</span>
                <span className="text-blue-600 font-mono">{formatCurrency(order.totalAmount)}</span>
              </div>
            </div>

            {/* If table is already awaiting cash confirmation from Cashier */}
            {isAwaitingCash ? (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-rose-900">
                    Awaiting Cashier Settlement Approval
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto leading-relaxed">
                    Cash payment of <strong>{formatCurrency(order.totalAmount)}</strong> has been tendered.
                    The Cashier console must click <strong>[Confirm Cash Received]</strong> to reconcile the cash drawer and release this table.
                  </p>
                </div>
                <div className="text-xs font-mono text-rose-700 font-semibold flex items-center justify-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Cashier Settlement Gate Active</span>
                </div>
              </div>
            ) : (
              /* Payment Method Selection */
              <div className="space-y-4">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                  Select Customer Payment Mode
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    id="pay-method-upi"
                    onClick={() => setPaymentMethod('UPI')}
                    className={`p-3.5 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 ${
                      paymentMethod === 'UPI'
                        ? 'bg-blue-600 text-white font-bold border-blue-600 shadow-md shadow-blue-500/20'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <QrCode className="w-5 h-5" />
                    <span className="text-xs">UPI QR</span>
                  </button>

                  <button
                    id="pay-method-cash"
                    onClick={() => setPaymentMethod('CASH')}
                    className={`p-3.5 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 ${
                      paymentMethod === 'CASH'
                        ? 'bg-blue-600 text-white font-bold border-blue-600 shadow-md shadow-blue-500/20'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <Banknote className="w-5 h-5" />
                    <span className="text-xs">Cash</span>
                  </button>

                  <button
                    id="pay-method-card"
                    onClick={() => setPaymentMethod('CARD')}
                    className={`p-3.5 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 ${
                      paymentMethod === 'CARD'
                        ? 'bg-blue-600 text-white font-bold border-blue-600 shadow-md shadow-blue-500/20'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <CreditCard className="w-5 h-5" />
                    <span className="text-xs">Card (POS)</span>
                  </button>

                  <button
                    id="pay-method-netbanking"
                    onClick={() => setPaymentMethod('NET_BANKING')}
                    className={`p-3.5 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 ${
                      paymentMethod === 'NET_BANKING'
                        ? 'bg-blue-600 text-white font-bold border-blue-600 shadow-md shadow-blue-500/20'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <Building2 className="w-5 h-5" />
                    <span className="text-xs">Net Banking</span>
                  </button>
                </div>

                {/* UPI QR Code Interface */}
                {paymentMethod === 'UPI' && (
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-5">
                    <div className="bg-white p-3 rounded-xl border border-dashed border-blue-300 shadow-sm shrink-0">
                      <QRCodeSVG value={upiUrl} size={150} level="H" />
                    </div>
                    <div className="space-y-3 text-center sm:text-left flex-1">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                          Dynamic Instant UPI QR
                        </span>
                        <h4 className="font-extrabold text-base text-slate-900 mt-0.5">
                          Scan to Pay {formatCurrency(order.totalAmount)}
                        </h4>
                        <p className="text-xs text-slate-500 mt-1">
                          Supported by GPay, PhonePe, Paytm, CRED, BHIM & any UPI banking app.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
                        <button
                          onClick={handleCopyUpiLink}
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 border border-slate-300 shadow-xs"
                        >
                          {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedLink ? 'Copied URI' : 'Copy UPI Link'}
                        </button>

                        <button
                          onClick={handleCompleteDigital}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Simulate Payment Received
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* CASH Calculator Interface */}
                {paymentMethod === 'CASH' && (
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                    <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                      <span>
                        <strong>Cash Gate Rule:</strong> Once submitted, the table will enter <strong>Awaiting Cash Verification</strong>. Cashier must approve before the table can be reset.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Tendered Input */}
                      <div>
                        <label className="text-xs text-slate-600 font-medium block mb-1">
                          Cash Tendered by Customer (₹)
                        </label>
                        <input
                          type="number"
                          value={cashTendered}
                          onChange={(e) => setCashTendered(Number(e.target.value))}
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-blue-600 font-mono font-bold text-base focus:outline-none focus:border-blue-500 shadow-xs"
                        />
                        {/* Quick Denominations */}
                        <div className="flex items-center gap-1.5 mt-2">
                          {[order.totalAmount, 500, 1000, 2000, 5000].map((amt) => (
                            <button
                              key={amt}
                              onClick={() => setCashTendered(amt)}
                              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-mono font-semibold"
                            >
                              ₹{amt}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Change Due Box */}
                      <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
                        <span className="text-xs text-slate-500 font-medium">Change to Return:</span>
                        <div className="font-mono font-black text-xl text-emerald-600 mt-1">
                          {formatCurrency(changeDue)}
                        </div>
                        <span className="text-xs text-slate-400">
                          {cashTendered < order.totalAmount ? '⚠️ Less than total bill' : 'Exact or surplus'}
                        </span>
                      </div>
                    </div>

                    <button
                      id="submit-cash-bill-btn"
                      disabled={cashTendered < order.totalAmount}
                      onClick={handleInitiateCash}
                      className={`w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition ${
                        cashTendered >= order.totalAmount
                          ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Banknote className="w-4 h-4" />
                      Submit Cash to Cashier Gate ({formatCurrency(order.totalAmount)})
                    </button>
                  </div>
                )}

                {/* CARD / NET BANKING Form */}
                {(paymentMethod === 'CARD' || paymentMethod === 'NET_BANKING') && (
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                    <div>
                      <label className="text-xs text-slate-600 font-medium block mb-1">
                        {paymentMethod === 'CARD' ? 'Card Swipe Machine Txn Reference' : 'Bank Reference Number'}
                      </label>
                      <input
                        type="text"
                        value={cardRef}
                        onChange={(e) => setCardRef(e.target.value)}
                        placeholder="e.g. POS-AUTH-94812"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono text-xs focus:outline-none focus:border-blue-500 shadow-xs"
                      />
                    </div>

                    <button
                      onClick={handleCompleteDigital}
                      className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Confirm {paymentMethod} Payment ({formatCurrency(order.totalAmount)})
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Table Status: <strong className="text-slate-800 capitalize">{table.status}</strong>
            </span>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
            >
              Done / Close
            </button>
          </div>
        </div>
      </div>

      {showReceipt && (
        <ReceiptModal
          order={order}
          onClose={() => setShowReceipt(false)}
        />
      )}
    </>
  );
};
