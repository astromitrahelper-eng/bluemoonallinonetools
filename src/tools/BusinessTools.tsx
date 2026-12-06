import React, { useState } from 'react';
import { Plus, Printer, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CopyButton, DownloadTextButton, ProcessResetBar, ToolError } from '../components/ToolActions';

interface LineItem {
  id: string;
  desc: string;
  hsn: string;
  qty: number;
  rate: number;
  gstPct: number;
}

interface ExpenseRow {
  id: string;
  date: string;
  category: string;
  description: string;
  mode: string;
  amount: number;
}

interface SalesRow {
  id: string;
  date: string;
  orderNo: string;
  customer: string;
  product: string;
  qty: number;
  unitPrice: number;
  status: 'Paid' | 'Pending';
}

export function BusinessTools({ slug }: { slug: string }) {
  const { recordToolUse } = useApp();

  // Document builders (Invoice / Receipt / Quotation / GST Invoice)
  const [sellerName, setSellerName] = useState('BLUEMOON CK ENTERPRISES');
  const [sellerAddress, setSellerAddress] = useState('Hojai, Assam, India – 782428');
  const [sellerGstin, setSellerGstin] = useState('18ABCDE1234F1Z5');
  const [clientName, setClientName] = useState('Brahmaputra Traders');
  const [clientAddress, setClientAddress] = useState('Nagaon, Assam – 782001');
  const [clientGstin, setClientGstin] = useState('');
  const [docNumber, setDocNumber] = useState('BMCK-2026-001');
  const [docDate, setDocDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [validUntil, setValidUntil] = useState('30 Days');
  const [paymentMode, setPaymentMode] = useState('UPI / Bank Transfer');
  const [discountPct, setDiscountPct] = useState(0);
  const [interState, setInterState] = useState(false);
  const [notes, setNotes] = useState('Thank you for your business.');
  const [items, setItems] = useState<LineItem[]>([
    { id: '1', desc: 'Digital Consulting & Web Setup', hsn: '998314', qty: 1, rate: 5000, gstPct: 18 },
  ]);

  // Profit / Loss / Product Pricing
  const [costPrice, setCostPrice] = useState('1200');
  const [sellPrice, setSellPrice] = useState('1650');
  const [overhead, setOverhead] = useState('100');
  const [qtyUnits, setQtyUnits] = useState('10');
  const [platformFeePct, setPlatformFeePct] = useState('5');
  const [targetMarginPct, setTargetMarginPct] = useState('25');

  // Business Name Generator
  const [bizPrompt, setBizPrompt] = useState('');
  const [bizNames, setBizNames] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Expense Tracker
  const [expenses, setExpenses] = useState<ExpenseRow[]>([
    { id: 'e1', date: new Date().toISOString().slice(0, 10), category: 'Utilities', description: 'Fiber Internet', mode: 'UPI', amount: 999 },
  ]);
  const [expDesc, setExpDesc] = useState('');
  const [expCat, setExpCat] = useState('Operations');
  const [expMode, setExpMode] = useState('UPI');
  const [expAmt, setExpAmt] = useState('');

  // Sales Record Manager
  const [sales, setSales] = useState<SalesRow[]>([
    { id: 's1', date: new Date().toISOString().slice(0, 10), orderNo: 'ORD-101', customer: 'A. Kalita', product: 'Web Package', qty: 1, unitPrice: 4500, status: 'Paid' },
  ]);
  const [saleCustomer, setSaleCustomer] = useState('');
  const [saleProduct, setSaleProduct] = useState('');
  const [saleQty, setSaleQty] = useState('1');
  const [salePrice, setSalePrice] = useState('');

  // 81, 82, 83, 84: Document Builders
  if (['invoice-generator', 'receipt-generator', 'quotation-generator', 'gst-invoice-template'].includes(slug)) {
    const isGst = slug === 'gst-invoice-template';
    const isReceipt = slug === 'receipt-generator';
    const isQuote = slug === 'quotation-generator';
    const docHeading = isGst ? 'TAX INVOICE (GST)' : isReceipt ? 'PAYMENT RECEIPT' : isQuote ? 'PRICE QUOTATION' : 'INVOICE';

    const subtotal = items.reduce((s, it) => s + it.qty * it.rate, 0);
    const discountAmt = (subtotal * Math.max(0, discountPct)) / 100;
    const taxableTotal = Math.max(0, subtotal - discountAmt);
    const totalTax = items.reduce((s, it) => {
      const lineBase = it.qty * it.rate * (1 - Math.max(0, discountPct) / 100);
      return s + (lineBase * (isReceipt ? 0 : it.gstPct)) / 100;
    }, 0);
    const grandTotal = taxableTotal + totalTax;

    return (
      <div className="space-y-6">
        {/* Form Controls (hidden on print) */}
        <div className="space-y-4 no-print">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Business Name</label>
              <input type="text" value={sellerName} onChange={(e) => setSellerName(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Business Address</label>
              <input type="text" value={sellerAddress} onChange={(e) => setSellerAddress(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isGst ? 'Seller GSTIN' : 'Document #'}</label>
              {isGst ? (
                <input type="text" value={sellerGstin} onChange={(e) => setSellerGstin(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
              ) : (
                <input type="text" value={docNumber} onChange={(e) => setDocNumber(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">{isReceipt ? 'Received From' : 'Client / Bill To'}</label>
              <input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Client Address</label>
              <input type="text" value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Date</label>
              <input type="date" value={docDate} onChange={(e) => setDocDate(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>

            {isGst && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1">Invoice #</label>
                  <input type="text" value={docNumber} onChange={(e) => setDocNumber(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Buyer GSTIN (Optional)</label>
                  <input type="text" value={clientGstin} onChange={(e) => setClientGstin(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
                </div>
                <label className="inline-flex items-center gap-2 pt-5 text-xs cursor-pointer">
                  <input type="checkbox" checked={interState} onChange={(e) => setInterState(e.target.checked)} />
                  <span>Inter-state (IGST)</span>
                </label>
              </>
            )}

            {isReceipt && (
              <div>
                <label className="block text-xs font-semibold mb-1">Payment Mode</label>
                <input type="text" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
            )}

            {isQuote && (
              <div>
                <label className="block text-xs font-semibold mb-1">Validity</label>
                <input type="text" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
            )}
          </div>

          {/* Line Items Editor */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Line Items</span>
              <button
                type="button"
                onClick={() =>
                  setItems((p) => [...p, { id: String(Date.now()), desc: 'Service / Item', hsn: '9983', qty: 1, rate: 1000, gstPct: 18 }])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>
            {items.map((it) => (
              <div key={it.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={it.desc}
                  onChange={(e) => setItems((p) => p.map((x) => (x.id === it.id ? { ...x, desc: e.target.value } : x)))}
                  placeholder="Description"
                  className="col-span-12 sm:col-span-5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                />
                {isGst && (
                  <input
                    type="text"
                    value={it.hsn}
                    onChange={(e) => setItems((p) => p.map((x) => (x.id === it.id ? { ...x, hsn: e.target.value } : x)))}
                    placeholder="HSN"
                    className="col-span-3 sm:col-span-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs font-mono"
                  />
                )}
                <input
                  type="number"
                  value={it.qty}
                  onChange={(e) => setItems((p) => p.map((x) => (x.id === it.id ? { ...x, qty: Number(e.target.value) } : x)))}
                  placeholder="Qty"
                  className="col-span-3 sm:col-span-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs tabular-nums"
                />
                <input
                  type="number"
                  value={it.rate}
                  onChange={(e) => setItems((p) => p.map((x) => (x.id === it.id ? { ...x, rate: Number(e.target.value) } : x)))}
                  placeholder="Rate"
                  className="col-span-4 sm:col-span-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs tabular-nums"
                />
                {!isReceipt && (
                  <input
                    type="number"
                    value={it.gstPct}
                    onChange={(e) => setItems((p) => p.map((x) => (x.id === it.id ? { ...x, gstPct: Number(e.target.value) } : x)))}
                    placeholder="Tax %"
                    className="col-span-3 sm:col-span-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs tabular-nums"
                  />
                )}
                <button
                  type="button"
                  onClick={() => items.length > 1 && setItems((p) => p.filter((x) => x.id !== it.id))}
                  className="col-span-2 sm:col-span-1 p-1.5 text-slate-500 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 mx-auto" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Discount (%)</label>
              <input type="number" min={0} max={100} value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Notes / Terms</label>
              <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                recordToolUse(slug, `Printed ${docHeading} ${docNumber}`);
                window.print();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save as PDF
            </button>
          </div>
        </div>

        {/* Print-Ready Document Preview */}
        <div className="rounded-xl border border-slate-300 bg-white text-slate-900 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#0B1528]">{sellerName}</h2>
              <p className="text-xs text-slate-600 mt-1">{sellerAddress}</p>
              {isGst && sellerGstin && <p className="text-xs font-mono mt-1">GSTIN: {sellerGstin}</p>}
            </div>
            <div className="sm:text-right">
              <p className="text-lg font-extrabold text-blue-700">{docHeading}</p>
              <p className="text-xs font-mono mt-1">No: {docNumber}</p>
              <p className="text-xs mt-0.5">Date: {docDate}</p>
              {isQuote && <p className="text-xs mt-0.5">Valid For: {validUntil}</p>}
              {isReceipt && <p className="text-xs mt-0.5">Paid via: {paymentMode}</p>}
            </div>
          </div>

          <div className="py-4 border-b border-slate-200 text-xs">
            <p className="font-semibold text-slate-500 uppercase">{isReceipt ? 'Received From' : 'Bill To'}</p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">{clientName}</p>
            <p className="text-slate-600">{clientAddress}</p>
            {isGst && clientGstin && <p className="font-mono mt-0.5">Buyer GSTIN: {clientGstin}</p>}
          </div>

          <table className="w-full text-xs mt-4 tabular-nums">
            <thead>
              <tr className="border-b border-slate-300 text-slate-600">
                <th className="py-2 text-left">Description</th>
                {isGst && <th className="py-2 text-left">HSN/SAC</th>}
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Rate (₹)</th>
                {!isReceipt && <th className="py-2 text-right">Tax %</th>}
                <th className="py-2 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {items.map((it) => (
                <tr key={it.id}>
                  <td className="py-2.5 font-medium">{it.desc}</td>
                  {isGst && <td className="py-2.5 font-mono">{it.hsn}</td>}
                  <td className="py-2.5 text-right">{it.qty}</td>
                  <td className="py-2.5 text-right">{it.rate.toFixed(2)}</td>
                  {!isReceipt && <td className="py-2.5 text-right">{it.gstPct}%</td>}
                  <td className="py-2.5 text-right font-semibold">{(it.qty * it.rate).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-6 flex justify-end">
            <div className="w-64 space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              {discountAmt > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({discountPct}%)</span>
                  <span>-₹{discountAmt.toFixed(2)}</span>
                </div>
              )}
              {!isReceipt && (
                isGst && !interState ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-600">CGST</span>
                      <span>₹{(totalTax / 2).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">SGST</span>
                      <span>₹{(totalTax / 2).toFixed(2)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between">
                    <span className="text-slate-600">{isGst ? 'IGST' : 'Tax'}</span>
                    <span>₹{totalTax.toFixed(2)}</span>
                  </div>
                )
              )}
              <div className="flex justify-between pt-2 border-t border-slate-300 text-sm font-bold text-slate-900">
                <span>Grand Total</span>
                <span>₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <p className="mt-8 pt-4 border-t border-slate-200 text-xs text-slate-500">{notes}</p>
        </div>
      </div>
    );
  }

  // 85, 86, 88: Profit, Loss, Product Price Calculators
  if (slug === 'profit-calculator' || slug === 'loss-calculator' || slug === 'product-price-calculator') {
    const cp = Math.max(0, Number(costPrice) || 0);
    const sp = Math.max(0, Number(sellPrice) || 0);
    const ov = Math.max(0, Number(overhead) || 0);
    const qty = Math.max(1, Number(qtyUnits) || 1);
    const totalCost = cp * qty + ov;
    const totalRev = sp * qty;
    const netDiff = totalRev - totalCost;

    const feePct = Math.max(0, Math.min(80, Number(platformFeePct) || 0));
    const marginPct = Math.max(0, Math.min(90, Number(targetMarginPct) || 0));
    const unitBaseCost = cp + ov / qty;
    const denom = 1 - (feePct + marginPct) / 100;
    const recommendedPrice = denom > 0 ? unitBaseCost / denom : 0;

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Unit Cost Price (₹)</label>
            <input type="number" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
          {slug !== 'product-price-calculator' ? (
            <div>
              <label className="block text-xs font-semibold mb-1">Unit Selling Price (₹)</label>
              <input type="number" value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold mb-1">Platform / Gateway Fee (%)</label>
              <input type="number" value={platformFeePct} onChange={(e) => setPlatformFeePct(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold mb-1">Overhead / Shipping (₹)</label>
            <input type="number" value={overhead} onChange={(e) => setOverhead(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
          {slug === 'product-price-calculator' ? (
            <div>
              <label className="block text-xs font-semibold mb-1">Target Profit Margin (%)</label>
              <input type="number" value={targetMarginPct} onChange={(e) => setTargetMarginPct(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold mb-1">Quantity (Units)</label>
              <input type="number" min={1} value={qtyUnits} onChange={(e) => setQtyUnits(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
            </div>
          )}
        </div>

        {slug === 'product-price-calculator' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4">
              <p className="text-xs text-slate-600 dark:text-slate-300">Recommended Retail Price</p>
              <p className="text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-300 mt-1">₹{recommendedPrice.toFixed(2)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Unit Profit</p>
              <p className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">₹{((recommendedPrice * marginPct) / 100).toFixed(2)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Platform Fee</p>
              <p className="text-2xl font-bold tabular-nums mt-1">₹{((recommendedPrice * feePct) / 100).toFixed(2)}</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Total Cost</p>
              <p className="text-xl font-bold tabular-nums mt-1">₹{totalCost.toFixed(2)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Total Revenue</p>
              <p className="text-xl font-bold tabular-nums mt-1">₹{totalRev.toFixed(2)}</p>
            </div>
            <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4">
              <p className="text-xs text-slate-600 dark:text-slate-300">{netDiff >= 0 ? 'Net Profit' : 'Net Loss'}</p>
              <p className={`text-2xl font-bold tabular-nums mt-1 ${netDiff >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                ₹{Math.abs(netDiff).toFixed(2)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">{slug === 'loss-calculator' ? 'Break-even Unit Price' : 'Profit Margin'}</p>
              <p className="text-xl font-bold tabular-nums mt-1">
                {slug === 'loss-calculator'
                  ? `₹${(totalCost / qty).toFixed(2)}`
                  : `${totalRev > 0 ? ((netDiff / totalRev) * 100).toFixed(1) : '0.0'}%`}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 87: Business Name Generator (Gemini AI)
  if (slug === 'business-name-generator') {
    const runBizGen = async () => {
      if (!bizPrompt.trim()) return setError('Describe your industry, keywords, or location.');
      setError(null);
      setLoading(true);
      try {
        const res = await fetch('/api/ai/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ toolSlug: slug, input: bizPrompt }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to generate business names.');
        setBizNames(data.output || '');
        recordToolUse(slug, bizPrompt.slice(0, 60));
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Unable to reach AI service.');
      } finally {
        setLoading(false);
      }
    };

    return (
      <div className="space-y-5">
        <textarea
          rows={4}
          value={bizPrompt}
          onChange={(e) => setBizPrompt(e.target.value)}
          placeholder="Describe your business idea, niche, and style (e.g., Organic Assam tea brand in Hojai, modern & memorable)..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-3 text-sm"
        />
        <ToolError message={error} />
        <ProcessResetBar
          onProcess={runBizGen}
          onReset={() => { setBizPrompt(''); setBizNames(''); setError(null); }}
          loading={loading}
          extraActions={<CopyButton text={bizNames} />}
        />
        <textarea rows={9} readOnly value={bizNames} placeholder="Generated business names & taglines will appear here..." className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081020] px-3.5 py-3 text-sm" />
      </div>
    );
  }

  // 89: Expense Tracker
  if (slug === 'expense-tracker') {
    const totalExp = expenses.reduce((s, r) => s + r.amount, 0);
    const csv = ['Date,Category,Description,Payment Mode,Amount', ...expenses.map((r) => `"${r.date}","${r.category}","${r.description}","${r.mode}",${r.amount}`)].join('\n');

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Description</label>
            <input type="text" value={expDesc} onChange={(e) => setExpDesc(e.target.value)} placeholder="e.g. Office Supplies" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Category</label>
            <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
              {['Operations', 'Utilities', 'Inventory', 'Marketing', 'Travel', 'Salary'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Amount (₹)</label>
            <input type="number" value={expAmt} onChange={(e) => setExpAmt(e.target.value)} placeholder="500" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
          <button
            type="button"
            onClick={() => {
              const amt = Number(expAmt);
              if (!expDesc.trim() || !amt) return;
              setExpenses((p) => [{ id: String(Date.now()), date: new Date().toISOString().slice(0, 10), category: expCat, description: expDesc.trim(), mode: expMode, amount: amt }, ...p]);
              setExpDesc('');
              setExpAmt('');
              recordToolUse(slug, `Logged expense ₹${amt}`);
            }}
            className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            Add Expense
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-lg font-bold tabular-nums">Total Expenses: <span className="text-blue-700 dark:text-blue-400">₹{totalExp.toFixed(2)}</span></p>
          <DownloadTextButton text={csv} filename="expenses.csv" mimeType="text/csv" label="Export CSV" />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-xs sm:text-sm tabular-nums">
            <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5 text-left">Date</th>
                <th className="px-4 py-2.5 text-left">Category</th>
                <th className="px-4 py-2.5 text-left">Description</th>
                <th className="px-4 py-2.5 text-right">Amount</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {expenses.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-mono">{r.date}</td>
                  <td className="px-4 py-2.5">{r.category}</td>
                  <td className="px-4 py-2.5 font-medium">{r.description}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">₹{r.amount.toFixed(2)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button type="button" onClick={() => setExpenses((p) => p.filter((x) => x.id !== r.id))} className="text-slate-500 hover:text-red-600 cursor-pointer"><Trash2 className="w-4 h-4 inline" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 90: Sales Record Manager
  const totalSalesRev = sales.reduce((s, r) => s + r.qty * r.unitPrice, 0);
  const totalUnits = sales.reduce((s, r) => s + r.qty, 0);
  const salesCsv = ['Date,Order No,Customer,Product,Qty,Unit Price,Total,Status', ...sales.map((r) => `"${r.date}","${r.orderNo}","${r.customer}","${r.product}",${r.qty},${r.unitPrice},${r.qty * r.unitPrice},"${r.status}"`)].join('\n');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold mb-1">Customer</label>
          <input type="text" value={saleCustomer} onChange={(e) => setSaleCustomer(e.target.value)} placeholder="Customer name" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Product / Service</label>
          <input type="text" value={saleProduct} onChange={(e) => setSaleProduct(e.target.value)} placeholder="Item name" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Qty</label>
          <input type="number" min={1} value={saleQty} onChange={(e) => setSaleQty(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Unit Price (₹)</label>
          <input type="number" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} placeholder="1500" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
        </div>
        <button
          type="button"
          onClick={() => {
            const p = Number(salePrice);
            const q = Math.max(1, Number(saleQty) || 1);
            if (!saleCustomer.trim() || !saleProduct.trim() || !p) return;
            setSales((prev) => [
              { id: String(Date.now()), date: new Date().toISOString().slice(0, 10), orderNo: `ORD-${100 + prev.length + 1}`, customer: saleCustomer.trim(), product: saleProduct.trim(), qty: q, unitPrice: p, status: 'Paid' },
              ...prev,
            ]);
            setSaleCustomer('');
            setSaleProduct('');
            setSalePrice('');
            recordToolUse(slug, `Recorded sale ₹${q * p}`);
          }}
          className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
        >
          Add Sale
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-6 text-sm tabular-nums">
          <span>Total Orders: <strong>{sales.length}</strong></span>
          <span>Units Sold: <strong>{totalUnits}</strong></span>
          <span>Total Revenue: <strong className="text-blue-700 dark:text-blue-400">₹{totalSalesRev.toFixed(2)}</strong></span>
        </div>
        <DownloadTextButton text={salesCsv} filename="sales-records.csv" mimeType="text/csv" label="Export CSV" />
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-xs sm:text-sm tabular-nums">
          <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
            <tr>
              <th className="px-4 py-2.5 text-left">Order #</th>
              <th className="px-4 py-2.5 text-left">Customer</th>
              <th className="px-4 py-2.5 text-left">Product</th>
              <th className="px-4 py-2.5 text-right">Qty</th>
              <th className="px-4 py-2.5 text-right">Total</th>
              <th className="px-4 py-2.5 text-left">Status</th>
              <th className="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {sales.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2.5 font-mono">{r.orderNo}</td>
                <td className="px-4 py-2.5">{r.customer}</td>
                <td className="px-4 py-2.5">{r.product}</td>
                <td className="px-4 py-2.5 text-right">{r.qty}</td>
                <td className="px-4 py-2.5 text-right font-semibold">₹{(r.qty * r.unitPrice).toFixed(2)}</td>
                <td className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => setSales((p) => p.map((x) => (x.id === r.id ? { ...x, status: x.status === 'Paid' ? 'Pending' : 'Paid' } : x)))}
                    className={`text-xs font-semibold cursor-pointer ${r.status === 'Paid' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}
                  >
                    {r.status}
                  </button>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <button type="button" onClick={() => setSales((p) => p.filter((x) => x.id !== r.id))} className="text-slate-500 hover:text-red-600 cursor-pointer"><Trash2 className="w-4 h-4 inline" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
