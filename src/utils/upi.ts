// UPI Payment String and QR helper

export interface UpiParams {
  pa: string; // Payee VPA / UPI ID
  pn: string; // Payee Name
  am: number; // Amount in INR
  cu?: string; // Currency, default INR
  tn?: string; // Transaction Note / Ref (e.g. Table 12 Order #104)
  tr?: string; // Transaction ID
}

export function generateUpiUrl(params: UpiParams): string {
  const { pa, pn, am, cu = 'INR', tn = 'DineFlow Restaurant Bill', tr } = params;
  
  const encodedPn = encodeURIComponent(pn);
  const encodedTn = encodeURIComponent(tn);
  const formattedAm = am.toFixed(2);
  
  let url = `upi://pay?pa=${pa}&pn=${encodedPn}&am=${formattedAm}&cu=${cu}&tn=${encodedTn}`;
  if (tr) {
    url += `&tr=${encodeURIComponent(tr)}`;
  }
  return url;
}

export function formatCurrency(amount: number, symbol = '₹'): string {
  return `${symbol}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
