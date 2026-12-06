import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { CopyButton, ProcessResetBar } from '../components/ToolActions';

function safeEvalMath(expr: string, degMode: boolean): number {
  const sanitized = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'Math.PI')
    .replace(/\be\b/g, 'Math.E')
    .replace(/\^/g, '**')
    .replace(/√\(/g, 'Math.sqrt(')
    .replace(/(\d+)!/g, (_, n) => {
      let f = 1;
      for (let i = 2; i <= Math.min(170, Number(n)); i++) f *= i;
      return String(f);
    });

  const toRad = degMode ? '*(Math.PI/180)' : '';
  const fromRad = degMode ? '*(180/Math.PI)' : '';

  const mapped = sanitized
    .replace(/\bsin\(([^)]+)\)/g, `Math.sin(($1)${toRad})`)
    .replace(/\bcos\(([^)]+)\)/g, `Math.cos(($1)${toRad})`)
    .replace(/\btan\(([^)]+)\)/g, `Math.tan(($1)${toRad})`)
    .replace(/\basin\(([^)]+)\)/g, `(Math.asin($1)${fromRad})`)
    .replace(/\bacos\(([^)]+)\)/g, `(Math.acos($1)${fromRad})`)
    .replace(/\batan\(([^)]+)\)/g, `(Math.atan($1)${fromRad})`)
    .replace(/\blog\(/g, 'Math.log10(')
    .replace(/\bln\(/g, 'Math.log(')
    .replace(/\babs\(/g, 'Math.abs(')
    .replace(/\bexp\(/g, 'Math.exp(');

  if (!/^[0-9+\-*/().,\sMathPIEsqrtincoalgbexp]+$/.test(mapped)) {
    throw new Error('Unsupported expression');
  }
  const fn = new Function(`"use strict"; return (${mapped});`);
  const val = fn();
  if (typeof val !== 'number' || !Number.isFinite(val)) throw new Error('Invalid math result');
  return val;
}

const UNIT_GROUPS: Record<string, { label: string; units: Record<string, { name: string; toBase: (v: number) => number; fromBase: (v: number) => number }> }> = {
  length: {
    label: 'Length',
    units: {
      m: { name: 'Meter (m)', toBase: (v) => v, fromBase: (v) => v },
      km: { name: 'Kilometer (km)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      cm: { name: 'Centimeter (cm)', toBase: (v) => v / 100, fromBase: (v) => v * 100 },
      mm: { name: 'Millimeter (mm)', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      mi: { name: 'Mile (mi)', toBase: (v) => v * 1609.344, fromBase: (v) => v / 1609.344 },
      ft: { name: 'Foot (ft)', toBase: (v) => v * 0.3048, fromBase: (v) => v / 0.3048 },
      in: { name: 'Inch (in)', toBase: (v) => v * 0.0254, fromBase: (v) => v / 0.0254 },
    },
  },
  weight: {
    label: 'Weight / Mass',
    units: {
      kg: { name: 'Kilogram (kg)', toBase: (v) => v, fromBase: (v) => v },
      g: { name: 'Gram (g)', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      mg: { name: 'Milligram (mg)', toBase: (v) => v / 1e6, fromBase: (v) => v * 1e6 },
      lb: { name: 'Pound (lb)', toBase: (v) => v * 0.45359237, fromBase: (v) => v / 0.45359237 },
      oz: { name: 'Ounce (oz)', toBase: (v) => v * 0.0283495, fromBase: (v) => v / 0.0283495 },
      ton: { name: 'Metric Ton (t)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
    },
  },
  temperature: {
    label: 'Temperature',
    units: {
      c: { name: 'Celsius (°C)', toBase: (v) => v, fromBase: (v) => v },
      f: { name: 'Fahrenheit (°F)', toBase: (v) => (v - 32) * (5 / 9), fromBase: (v) => v * (9 / 5) + 32 },
      k: { name: 'Kelvin (K)', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    },
  },
  area: {
    label: 'Area',
    units: {
      sqm: { name: 'Square Meter (m²)', toBase: (v) => v, fromBase: (v) => v },
      sqft: { name: 'Square Foot (ft²)', toBase: (v) => v * 0.092903, fromBase: (v) => v / 0.092903 },
      acre: { name: 'Acre', toBase: (v) => v * 4046.8564, fromBase: (v) => v / 4046.8564 },
      hectare: { name: 'Hectare', toBase: (v) => v * 10000, fromBase: (v) => v / 10000 },
      bigha: { name: 'Bigha (Assam)', toBase: (v) => v * 1337.8038, fromBase: (v) => v / 1337.8038 },
      katha: { name: 'Katha (Assam)', toBase: (v) => v * 267.5608, fromBase: (v) => v / 267.5608 },
    },
  },
  volume: {
    label: 'Volume',
    units: {
      l: { name: 'Liter (L)', toBase: (v) => v, fromBase: (v) => v },
      ml: { name: 'Milliliter (mL)', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      gal: { name: 'US Gallon', toBase: (v) => v * 3.78541, fromBase: (v) => v / 3.78541 },
      cum: { name: 'Cubic Meter (m³)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
    },
  },
  speed: {
    label: 'Speed',
    units: {
      kmh: { name: 'km/h', toBase: (v) => v / 3.6, fromBase: (v) => v * 3.6 },
      ms: { name: 'm/s', toBase: (v) => v, fromBase: (v) => v },
      mph: { name: 'mph', toBase: (v) => v * 0.44704, fromBase: (v) => v / 0.44704 },
      knot: { name: 'Knots', toBase: (v) => v * 0.514444, fromBase: (v) => v / 0.514444 },
    },
  },
};

export function CalculatorTools({ slug }: { slug: string }) {
  const { recordToolUse } = useApp();

  // Basic & Scientific Calculator state
  const [expr, setExpr] = useState('');
  const [calcResult, setCalcResult] = useState('0');
  const [calcHist, setCalcHist] = useState<string[]>([]);
  const [memory, setMemory] = useState(0);
  const [degMode, setDegMode] = useState(true);

  // Percentage state
  const [pctA, setPctA] = useState('18');
  const [pctB, setPctB] = useState('2500');
  const [pctMode, setPctMode] = useState<'of' | 'share' | 'change' | 'add'>('of');

  // GST state
  const [gstAmount, setGstAmount] = useState('10000');
  const [gstRate, setGstRate] = useState(18);
  const [gstType, setGstType] = useState<'exclusive' | 'inclusive'>('exclusive');
  const [gstInterState, setGstInterState] = useState(false);

  // Discount state
  const [discPrice, setDiscPrice] = useState('2499');
  const [discPct, setDiscPct] = useState('20');
  const [discTax, setDiscTax] = useState('0');

  // Age & Date Diff state
  const [dob, setDob] = useState('1998-05-15');
  const [targetDate, setTargetDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));

  // BMI state
  const [bmiSystem, setBmiSystem] = useState<'metric' | 'imperial'>('metric');
  const [weightKg, setWeightKg] = useState('68');
  const [heightCm, setHeightCm] = useState('172');
  const [weightLb, setWeightLb] = useState('150');
  const [heightFt, setHeightFt] = useState('5');
  const [heightIn, setHeightIn] = useState('8');

  // EMI state
  const [loanPrincipal, setLoanPrincipal] = useState('500000');
  const [loanRate, setLoanRate] = useState('9.5');
  const [loanTenure, setLoanTenure] = useState('36');
  const [tenureUnit, setTenureUnit] = useState<'months' | 'years'>('months');

  // Unit Converter state
  const [unitGroup, setUnitGroup] = useState<string>('length');
  const [unitVal, setUnitVal] = useState('1');
  const [unitFrom, setUnitFrom] = useState('km');
  const [unitTo, setUnitTo] = useState('m');

  const evalCalc = () => {
    if (!expr.trim()) return;
    try {
      const val = safeEvalMath(expr, degMode);
      const formatted = Number.isInteger(val) ? String(val) : String(Number(val.toFixed(10)));
      setCalcResult(formatted);
      setCalcHist((prev) => [`${expr} = ${formatted}`, ...prev].slice(0, 8));
      recordToolUse(slug, `${expr} = ${formatted}`);
    } catch {
      setCalcResult('Error');
    }
  };

  if (slug === 'basic-calculator' || slug === 'scientific-calculator') {
    const isSci = slug === 'scientific-calculator';
    const basicKeys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', '.', '(', ')', '+'];
    const sciKeys = ['sin(', 'cos(', 'tan(', 'log(', 'ln(', '√(', '^', 'π', 'e', '!', 'asin(', 'acos('];

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 text-white p-4">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>{isSci ? `Mode: ${degMode ? 'DEG' : 'RAD'}` : `Memory: ${memory}`}</span>
              {isSci && (
                <button
                  type="button"
                  onClick={() => setDegMode((d) => !d)}
                  className="px-2 py-0.5 rounded bg-slate-800 text-blue-300 font-semibold cursor-pointer"
                >
                  Switch to {degMode ? 'RAD' : 'DEG'}
                </button>
              )}
            </div>
            <input
              type="text"
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && evalCalc()}
              placeholder="0"
              className="w-full bg-transparent text-right text-lg font-mono text-slate-300 focus:outline-none"
            />
            <div className="text-right text-3xl font-bold font-mono tabular-nums mt-1">{calcResult}</div>
          </div>

          {!isSci && (
            <div className="grid grid-cols-4 gap-2">
              <button type="button" onClick={() => setMemory(0)} className="py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">MC</button>
              <button type="button" onClick={() => setExpr((e) => e + String(memory))} className="py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">MR</button>
              <button type="button" onClick={() => setMemory((m) => m + (Number(calcResult) || 0))} className="py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">M+</button>
              <button type="button" onClick={() => setMemory((m) => m - (Number(calcResult) || 0))} className="py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">M-</button>
            </div>
          )}

          {isSci && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {sciKeys.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setExpr((e) => e + k)}
                  className="py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-mono font-semibold cursor-pointer"
                >
                  {k}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-4 gap-2">
            <button type="button" onClick={() => { setExpr(''); setCalcResult('0'); }} className="py-3 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-sm font-bold cursor-pointer">AC</button>
            <button type="button" onClick={() => setExpr((e) => e.slice(0, -1))} className="py-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm font-bold cursor-pointer">DEL</button>
            <button type="button" onClick={() => setExpr((e) => e + '%')} className="py-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm font-bold cursor-pointer">%</button>
            <button type="button" onClick={evalCalc} className="py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold cursor-pointer">=</button>
            {basicKeys.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setExpr((e) => e + k)}
                className="py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-base font-mono font-semibold cursor-pointer"
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">History</h3>
            <CopyButton text={calcResult} label="Copy Result" />
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 min-h-[180px] space-y-2 text-xs font-mono">
            {calcHist.length === 0 ? (
              <p className="text-slate-400">Calculations appear here.</p>
            ) : (
              calcHist.map((h, i) => (
                <div key={i} className="py-1 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  {h}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'percentage-calculator') {
    const a = Number(pctA) || 0;
    const b = Number(pctB) || 0;
    let res = 0;
    let label = '';
    if (pctMode === 'of') {
      res = (a / 100) * b;
      label = `${a}% of ${b}`;
    } else if (pctMode === 'share') {
      res = b !== 0 ? (a / b) * 100 : 0;
      label = `${a} is what % of ${b}`;
    } else if (pctMode === 'change') {
      res = a !== 0 ? ((b - a) / a) * 100 : 0;
      label = `% change from ${a} to ${b}`;
    } else {
      res = b + (b * a) / 100;
      label = `${b} + ${a}%`;
    }

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            ['of', 'X% of Y'],
            ['share', 'X is what % of Y'],
            ['change', '% Change (X to Y)'],
            ['add', 'Add X% to Y'],
          ].map(([m, lbl]) => (
            <button
              key={m}
              type="button"
              onClick={() => setPctMode(m as typeof pctMode)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                pctMode === m ? 'bg-blue-700 text-white' : 'border border-slate-200 dark:border-slate-700'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{pctMode === 'change' ? 'Initial Value (X)' : 'Value X'}</label>
            <input type="number" value={pctA} onChange={(e) => setPctA(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{pctMode === 'change' ? 'New Value (Y)' : 'Value Y'}</label>
            <input type="number" value={pctB} onChange={(e) => setPctB(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
        </div>
        <div className="rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/70 dark:bg-blue-950/30 p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-600 dark:text-slate-400">{label}</p>
            <p className="text-3xl font-bold tabular-nums text-blue-700 dark:text-blue-300 mt-1">
              {Number(res.toFixed(4))}{pctMode === 'share' || pctMode === 'change' ? '%' : ''}
            </p>
          </div>
          <CopyButton text={String(Number(res.toFixed(4)))} />
        </div>
      </div>
    );
  }

  if (slug === 'gst-calculator') {
    const amt = Math.max(0, Number(gstAmount) || 0);
    const rate = Math.max(0, Number(gstRate) || 0);
    const netAmount = gstType === 'exclusive' ? amt : amt / (1 + rate / 100);
    const gstTotal = gstType === 'exclusive' ? (amt * rate) / 100 : amt - netAmount;
    const grossTotal = netAmount + gstTotal;

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Amount (₹)</label>
            <input type="number" value={gstAmount} onChange={(e) => setGstAmount(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">GST Rate (%)</label>
            <div className="flex gap-1.5">
              {[5, 12, 18, 28].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setGstRate(r)}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    gstRate === r ? 'bg-blue-700 text-white' : 'border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {r}%
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Tax Mode</label>
            <select value={gstType} onChange={(e) => setGstType(e.target.value as typeof gstType)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
              <option value="exclusive">GST Exclusive (+ Tax)</option>
              <option value="inclusive">GST Inclusive (Extract Tax)</option>
            </select>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={gstInterState} onChange={(e) => setGstInterState(e.target.checked)} />
          <span>Inter-state Supply (IGST instead of CGST + SGST)</span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Base / Net Price</p>
            <p className="text-xl font-bold tabular-nums mt-1">₹{netAmount.toFixed(2)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">{gstInterState ? `IGST (${rate}%)` : `CGST (${rate / 2}%) + SGST (${rate / 2}%)`}</p>
            <p className="text-xl font-bold tabular-nums mt-1">
              {gstInterState ? `₹${gstTotal.toFixed(2)}` : `₹${(gstTotal / 2).toFixed(2)} + ₹${(gstTotal / 2).toFixed(2)}`}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Total GST</p>
            <p className="text-xl font-bold tabular-nums text-blue-700 dark:text-blue-400 mt-1">₹{gstTotal.toFixed(2)}</p>
          </div>
          <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4">
            <p className="text-xs text-slate-600 dark:text-slate-300">Grand Total</p>
            <p className="text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-300 mt-1">₹{grossTotal.toFixed(2)}</p>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'discount-calculator') {
    const p = Math.max(0, Number(discPrice) || 0);
    const d = Math.max(0, Math.min(100, Number(discPct) || 0));
    const tx = Math.max(0, Number(discTax) || 0);
    const saved = (p * d) / 100;
    const afterDisc = p - saved;
    const taxAmt = (afterDisc * tx) / 100;
    const finalPrice = afterDisc + taxAmt;

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Original Price</label>
            <input type="number" value={discPrice} onChange={(e) => setDiscPrice(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Discount (%)</label>
            <input type="number" value={discPct} onChange={(e) => setDiscPct(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Extra Tax / GST (%)</label>
            <input type="number" value={discTax} onChange={(e) => setDiscTax(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">You Save</p>
            <p className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">{saved.toFixed(2)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Tax Amount</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{taxAmt.toFixed(2)}</p>
          </div>
          <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4">
            <p className="text-xs text-slate-600 dark:text-slate-300">Final Payable Price</p>
            <p className="text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-300 mt-1">{finalPrice.toFixed(2)}</p>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'age-calculator' || slug === 'date-difference-calculator') {
    const d1 = new Date(slug === 'age-calculator' ? dob : startDate);
    const d2 = new Date(slug === 'age-calculator' ? targetDate : endDate);
    const valid = !Number.isNaN(d1.getTime()) && !Number.isNaN(d2.getTime());

    let years = 0;
    let months = 0;
    let days = 0;
    let totalDays = 0;
    let weekdays = 0;
    let nextBdayDays = 0;

    if (valid) {
      const from = d1 <= d2 ? d1 : d2;
      const to = d1 <= d2 ? d2 : d1;
      years = to.getFullYear() - from.getFullYear();
      months = to.getMonth() - from.getMonth();
      days = to.getDate() - from.getDate();
      if (days < 0) {
        months -= 1;
        const prevMonth = new Date(to.getFullYear(), to.getMonth(), 0);
        days += prevMonth.getDate();
      }
      if (months < 0) {
        years -= 1;
        months += 12;
      }
      totalDays = Math.round((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
      if (slug === 'date-difference-calculator' && totalDays <= 50000) {
        const cur = new Date(from);
        for (let i = 0; i <= totalDays; i++) {
          const day = cur.getDay();
          if (day !== 0 && day !== 6) weekdays++;
          cur.setDate(cur.getDate() + 1);
        }
      }
      if (slug === 'age-calculator') {
        const next = new Date(d2.getFullYear(), d1.getMonth(), d1.getDate());
        if (next < d2) next.setFullYear(next.getFullYear() + 1);
        nextBdayDays = Math.ceil((next.getTime() - d2.getTime()) / (1000 * 60 * 60 * 24));
      }
    }

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{slug === 'age-calculator' ? 'Date of Birth' : 'Start Date'}</label>
            <input
              type="date"
              value={slug === 'age-calculator' ? dob : startDate}
              onChange={(e) => (slug === 'age-calculator' ? setDob(e.target.value) : setStartDate(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{slug === 'age-calculator' ? 'Age at Date' : 'End Date'}</label>
            <input
              type="date"
              value={slug === 'age-calculator' ? targetDate : endDate}
              onChange={(e) => (slug === 'age-calculator' ? setTargetDate(e.target.value) : setEndDate(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
          </div>
        </div>
        {valid && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4 col-span-2">
              <p className="text-xs text-slate-600 dark:text-slate-300">Exact Duration</p>
              <p className="text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-300 mt-1">
                {years} yrs · {months} mos · {days} days
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">Total Days</p>
              <p className="text-2xl font-bold tabular-nums mt-1">{totalDays.toLocaleString()}</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">{slug === 'age-calculator' ? 'Next Birthday' : 'Business Days'}</p>
              <p className="text-2xl font-bold tabular-nums mt-1">
                {slug === 'age-calculator' ? `${nextBdayDays} days` : weekdays.toLocaleString()}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (slug === 'bmi-calculator') {
    const kg = bmiSystem === 'metric' ? Number(weightKg) || 0 : (Number(weightLb) || 0) * 0.453592;
    const meters =
      bmiSystem === 'metric'
        ? (Number(heightCm) || 0) / 100
        : ((Number(heightFt) || 0) * 12 + (Number(heightIn) || 0)) * 0.0254;
    const bmi = meters > 0 ? kg / (meters * meters) : 0;
    const category =
      bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal Weight' : bmi < 30 ? 'Overweight' : 'Obesity';
    const healthyMin = 18.5 * meters * meters;
    const healthyMax = 24.9 * meters * meters;

    return (
      <div className="space-y-6">
        <div className="flex gap-2">
          <button type="button" onClick={() => setBmiSystem('metric')} className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${bmiSystem === 'metric' ? 'bg-blue-700 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>
            Metric (kg / cm)
          </button>
          <button type="button" onClick={() => setBmiSystem('imperial')} className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${bmiSystem === 'imperial' ? 'bg-blue-700 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>
            Imperial (lb / ft-in)
          </button>
        </div>

        {bmiSystem === 'metric' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Weight (kg)</label>
              <input type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Height (cm)</label>
              <input type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Weight (lb)</label>
              <input type="number" value={weightLb} onChange={(e) => setWeightLb(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Height (ft)</label>
              <input type="number" value={heightFt} onChange={(e) => setHeightFt(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Height (in)</label>
              <input type="number" value={heightIn} onChange={(e) => setHeightIn(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4">
            <p className="text-xs text-slate-600 dark:text-slate-300">Your BMI</p>
            <p className="text-3xl font-bold tabular-nums text-blue-700 dark:text-blue-300 mt-1">{bmi.toFixed(1)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Category</p>
            <p className="text-xl font-bold mt-1">{category}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Healthy Weight Range</p>
            <p className="text-xl font-bold tabular-nums mt-1">{healthyMin.toFixed(1)} – {healthyMax.toFixed(1)} kg</p>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'emi-calculator') {
    const P = Math.max(0, Number(loanPrincipal) || 0);
    const annualR = Math.max(0, Number(loanRate) || 0);
    const r = annualR / 12 / 100;
    const n = Math.max(1, (Number(loanTenure) || 1) * (tenureUnit === 'years' ? 12 : 1));
    const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPay = emi * n;
    const totalInterest = totalPay - P;

    const schedule: { year: number; principalPaid: number; interestPaid: number; balance: number }[] = [];
    let bal = P;
    for (let y = 1; y <= Math.ceil(n / 12); y++) {
      let yPrin = 0;
      let yInt = 0;
      const monthsInYear = Math.min(12, n - (y - 1) * 12);
      for (let m = 0; m < monthsInYear; m++) {
        const interest = bal * r;
        const principal = emi - interest;
        yInt += interest;
        yPrin += principal;
        bal = Math.max(0, bal - principal);
      }
      schedule.push({ year: y, principalPaid: yPrin, interestPaid: yInt, balance: bal });
    }

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Loan Amount (₹)</label>
            <input type="number" value={loanPrincipal} onChange={(e) => setLoanPrincipal(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Interest Rate (% p.a.)</label>
            <input type="number" step="0.1" value={loanRate} onChange={(e) => setLoanRate(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Tenure</label>
            <div className="flex gap-2">
              <input type="number" value={loanTenure} onChange={(e) => setLoanTenure(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
              <select value={tenureUnit} onChange={(e) => setTenureUnit(e.target.value as typeof tenureUnit)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs">
                <option value="months">Months</option>
                <option value="years">Years</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4">
            <p className="text-xs text-slate-600 dark:text-slate-300">Monthly EMI</p>
            <p className="text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-300 mt-1">₹{emi.toFixed(2)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Total Interest</p>
            <p className="text-2xl font-bold tabular-nums mt-1">₹{totalInterest.toFixed(2)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Total Payment</p>
            <p className="text-2xl font-bold tabular-nums mt-1">₹{totalPay.toFixed(2)}</p>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-xs tabular-nums">
            <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5 text-left">Year</th>
                <th className="px-4 py-2.5 text-right">Principal Paid</th>
                <th className="px-4 py-2.5 text-right">Interest Paid</th>
                <th className="px-4 py-2.5 text-right">Remaining Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {schedule.map((row) => (
                <tr key={row.year}>
                  <td className="px-4 py-2 font-semibold">Year {row.year}</td>
                  <td className="px-4 py-2 text-right">₹{row.principalPaid.toFixed(2)}</td>
                  <td className="px-4 py-2 text-right">₹{row.interestPaid.toFixed(2)}</td>
                  <td className="px-4 py-2 text-right font-semibold">₹{row.balance.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Unit Converter (#60)
  const group = UNIT_GROUPS[unitGroup] || UNIT_GROUPS.length;
  const unitKeys = Object.keys(group.units);
  const safeFrom = group.units[unitFrom] ? unitFrom : unitKeys[0];
  const safeTo = group.units[unitTo] ? unitTo : unitKeys[1] || unitKeys[0];
  const convertedVal = useMemo(() => {
    const v = Number(unitVal);
    if (Number.isNaN(v)) return 0;
    const base = group.units[safeFrom].toBase(v);
    return group.units[safeTo].fromBase(base);
  }, [unitVal, group, safeFrom, safeTo]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {Object.entries(UNIT_GROUPS).map(([k, g]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setUnitGroup(k);
              const keys = Object.keys(g.units);
              setUnitFrom(keys[0]);
              setUnitTo(keys[1] || keys[0]);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              unitGroup === k ? 'bg-blue-700 text-white' : 'border border-slate-200 dark:border-slate-700'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold mb-1">Value</label>
          <input type="number" value={unitVal} onChange={(e) => setUnitVal(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">From</label>
          <select value={safeFrom} onChange={(e) => setUnitFrom(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
            {unitKeys.map((uk) => (
              <option key={uk} value={uk}>{group.units[uk].name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">To</label>
          <select value={safeTo} onChange={(e) => setUnitTo(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
            {unitKeys.map((uk) => (
              <option key={uk} value={uk}>{group.units[uk].name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-5 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-600 dark:text-slate-300">Converted Result</p>
          <p className="text-3xl font-bold tabular-nums text-blue-700 dark:text-blue-300 mt-1">
            {Number(convertedVal.toFixed(6))} <span className="text-base font-medium">{group.units[safeTo].name}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CopyButton text={String(Number(convertedVal.toFixed(6)))} />
          <ProcessResetBar onReset={() => setUnitVal('1')} />
        </div>
      </div>
    </div>
  );
}
