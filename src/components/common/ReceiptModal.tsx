import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Order, Payment } from '../../types';
import { usePOS } from '../../context/POSContext';
import { formatCurrency, generateUpiUrl } from '../../utils/upi';
import { Printer, X, CheckCircle, Download } from 'lucide-react';

interface ReceiptModalProps {
  order: Order;
  payment?: Payment;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ order, payment, onClose }) => {
  const { settings } = usePOS();

  const handlePrint = () => {
    window.print();
  };

  const isSettled = order.status === 'paid' || payment?.status === 'verified';
  const effectivePayment = payment || order.payment;

  const upiPayload = generateUpiUrl({
    pa: settings.upiVpa,
    pn: settings.upiPayeeName,
    am: order.totalAmount,
    tn: `Table ${order.tableNumber} Order #${order.orderNumber}`,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-slate-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
              <Printer className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Thermal Bill / Tax Invoice</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Thermal Paper Container */}
        <div className="p-6 overflow-y-auto bg-slate-50 flex justify-center">
          <div
            id="printable-receipt"
            className="bg-white text-slate-900 p-6 rounded-2xl w-full max-w-[340px] font-mono text-xs shadow-md border border-slate-200 relative"
            style={{ fontFamily: "'Courier New', Courier, monospace" }}
          >
            {/* Stamp if paid */}
            {isSettled && (
              <div className="absolute top-12 right-4 border-2 border-emerald-600 text-emerald-700 font-bold px-2 py-0.5 rounded rotate-12 text-[10px] uppercase tracking-wider">
                PAID & SETTLED
              </div>
            )}

            {/* Restaurant Header */}
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              <h2 className="font-bold text-base tracking-wider text-slate-950 uppercase">{settings.name}</h2>
              <p className="text-[11px] text-slate-600 mt-0.5">{settings.tagline}</p>
              <p className="text-[10px] text-slate-600 mt-0.5">{settings.address}</p>
              <p className="text-[10px] text-slate-600">Ph: {settings.phone}</p>
              <p className="text-[10px] font-bold text-slate-700 mt-1">GSTIN: {settings.gstin}</p>
            </div>

            {/* Bill Meta */}
            <div className="py-2.5 border-b border-dashed border-slate-300 text-[11px] space-y-1">
              <div className="flex justify-between">
                <span>INVOICE #: <strong>INV-{order.orderNumber}</strong></span>
                <span>TABLE: <strong className="text-sm">T-{order.tableNumber}</strong></span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>DATE: {new Date(order.createdAt).toLocaleDateString()}</span>
                <span>TIME: {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>WAITER: {order.waiterName || 'Staff'}</span>
                <span>GUESTS: {order.guestCount}</span>
              </div>
            </div>

            {/* Itemized list */}
            <div className="py-2.5 border-b border-dashed border-slate-300">
              <div className="flex justify-between font-bold text-[11px] pb-1 border-b border-slate-200">
                <span className="w-1/2">ITEM</span>
                <span className="w-1/6 text-center">QTY</span>
                <span className="w-1/3 text-right">AMT</span>
              </div>
              <div className="space-y-1.5 pt-1.5">
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-[11px] leading-tight">
                    <div className="w-1/2 pr-1">
                      <div>{item.name}</div>
                      {item.notes && <div className="text-[9px] text-slate-500 italic">*{item.notes}</div>}
                    </div>
                    <div className="w-1/6 text-center font-semibold">{item.quantity}</div>
                    <div className="w-1/3 text-right font-medium">{formatCurrency(item.price * item.quantity)}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Calculations & Taxes */}
            <div className="py-2.5 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
              <div className="flex justify-between text-slate-700">
                <span>SUBTOTAL:</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>CGST (2.5%):</span>
                <span>{formatCurrency(order.gstAmount / 2)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>SGST (2.5%):</span>
                <span>{formatCurrency(order.gstAmount / 2)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>SERVICE CHARGE (5%):</span>
                <span>{formatCurrency(order.serviceChargeAmount)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>DISCOUNT:</span>
                  <span>-{formatCurrency(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm pt-2 border-t border-slate-900 text-slate-950">
                <span>GRAND TOTAL:</span>
                <span>{formatCurrency(order.totalAmount)}</span>
              </div>
            </div>

            {/* Payment Details / Settlement Proof */}
            <div className="py-2.5 border-b border-dashed border-slate-300 text-[11px] space-y-1">
              <div className="flex justify-between">
                <span>PAYMENT MODE:</span>
                <strong className="uppercase">{effectivePayment?.paymentMethod || 'PENDING'}</strong>
              </div>
              {effectivePayment?.paymentMethod === 'CASH' && (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>TENDERED CASH:</span>
                    <span>{formatCurrency(effectivePayment.cashTendered || order.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>CHANGE RETURNED:</span>
                    <span>{formatCurrency(effectivePayment.changeGiven || 0)}</span>
                  </div>
                </>
              )}
              {effectivePayment?.transactionRef && (
                <div className="flex justify-between text-slate-600 text-[10px]">
                  <span>REF / TXN:</span>
                  <span className="font-mono">{effectivePayment.transactionRef}</span>
                </div>
              )}
              {effectivePayment?.cashierName && (
                <div className="flex justify-between text-slate-600 text-[10px]">
                  <span>VERIFIED BY:</span>
                  <span>{effectivePayment.cashierName}</span>
                </div>
              )}
            </div>

            {/* QR Code section if pending UPI or for fast bill pay */}
            {!isSettled && (
              <div className="py-3 text-center flex flex-col items-center justify-center">
                <p className="text-[10px] font-bold text-slate-700 mb-1.5">SCAN UPI TO PAY EXACT {formatCurrency(order.totalAmount)}</p>
                <div className="bg-white p-2 rounded-xl border border-slate-300 shadow-xs">
                  <QRCodeSVG value={upiPayload} size={110} level="M" />
                </div>
                <p className="text-[9px] text-slate-500 mt-1 font-mono">{settings.upiVpa}</p>
              </div>
            )}

            {/* Footer Greeting */}
            <div className="pt-3 text-center text-[10px] text-slate-600 space-y-0.5">
              <p className="font-bold uppercase tracking-wider">Thank You For Dining With Us!</p>
              <p>Please Visit Again</p>
              <p className="text-[9px] text-slate-400">Powered by DineFlow POS</p>
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
};
