// ─────────────────────────────────────────────────────────────
// Create / Edit Sales Order Page
// Handles: customer selection, product line items, GST calc,
//          discount, running totals, submit to API
// ─────────────────────────────────────────────────────────────
import { useState, useCallback } from 'react';
import { useNavigate }           from 'react-router-dom';
import { useCreateOrder }        from './hooks/useSales';
import { useCustomers }          from './hooks/useSales';
import type { OrderItem, CreateOrderPayload } from '../../types/sales.types';

// ── Mock products — replace with useQuery from /api/products ──
const MOCK_PRODUCTS = [
  { id: 'p1', name: 'Pepsi 250ml (24 pack)', sku: 'PEP-250-24', unit_of_measure: 'Case', sale_price: 480,  cgst_pct: 14, sgst_pct: 14, igst_pct: 0, stock_qty: 120 },
  { id: 'p2', name: 'Pepsi 600ml (24 pack)', sku: 'PEP-600-24', unit_of_measure: 'Case', sale_price: 840,  cgst_pct: 14, sgst_pct: 14, igst_pct: 0, stock_qty: 80  },
  { id: 'p3', name: 'Pepsi 2L (12 pack)',    sku: 'PEP-2L-12',  unit_of_measure: 'Case', sale_price: 720,  cgst_pct: 14, sgst_pct: 14, igst_pct: 0, stock_qty: 60  },
  { id: 'p4', name: '7UP 250ml (24 pack)',   sku: '7UP-250-24', unit_of_measure: 'Case', sale_price: 480,  cgst_pct: 14, sgst_pct: 14, igst_pct: 0, stock_qty: 95  },
  { id: 'p5', name: 'Mirinda 600ml (24pk)',  sku: 'MIR-600-24', unit_of_measure: 'Case', sale_price: 840,  cgst_pct: 14, sgst_pct: 14, igst_pct: 0, stock_qty: 45  },
  { id: 'p6', name: 'Mountain Dew 600ml',    sku: 'DEW-600-24', unit_of_measure: 'Case', sale_price: 840,  cgst_pct: 14, sgst_pct: 14, igst_pct: 0, stock_qty: 55  },
];

// ── Line total calculator ─────────────────────────────────────
function calcLine(item: Partial<OrderItem>): number {
  const qty  = item.quantity    ?? 0;
  const p    = item.unit_price  ?? 0;
  const disc = item.discount_pct ?? 0;
  const cgst = item.cgst_pct    ?? 0;
  const sgst = item.sgst_pct    ?? 0;
  const igst = item.igst_pct    ?? 0;
  const base = qty * p;
  const after = base - (base * disc) / 100;
  return parseFloat((after + after * (cgst + sgst + igst) / 100).toFixed(2));
}

type LineItem = OrderItem & { _key: number };

// ── Empty line factory ────────────────────────────────────────
let _keyCounter = 0;
function newLine(): LineItem {
  return {
    _key: ++_keyCounter,
    product_id: '', quantity: 1, unit_price: 0,
    discount_pct: 0, cgst_pct: 14, sgst_pct: 14, igst_pct: 0,
    line_total: 0,
  };
}

function fmtINR(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);
}

// ── Main Component ────────────────────────────────────────────
export function CreateOrderPage() {
  const navigate  = useNavigate();
  const createMut = useCreateOrder();
  const { data: custsData } = useCustomers({ limit: 200 });
  const customers = custsData?.data ?? [];

  const [customerId, setCustomerId] = useState('');
  const [orderDate, setOrderDate]   = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes]           = useState('');
  const [lines, setLines]           = useState<LineItem[]>([newLine()]);
  const [errors, setErrors]         = useState<string[]>([]);

  // ── Line item handlers ─────────────────────────────────────
  const updateLine = useCallback((key: number, field: keyof OrderItem, value: unknown) => {
    setLines(prev => prev.map(l => {
      if (l._key !== key) return l;
      const updated = { ...l, [field]: value };

      // Auto-fill product fields when product selected
      if (field === 'product_id') {
        const prod = MOCK_PRODUCTS.find(p => p.id === value);
        if (prod) {
          updated.unit_price = prod.sale_price;
          updated.cgst_pct   = prod.cgst_pct;
          updated.sgst_pct   = prod.sgst_pct;
          updated.igst_pct   = prod.igst_pct;
        }
      }
      updated.line_total = calcLine(updated);
      return updated;
    }));
  }, []);

  const addLine    = () => setLines(p => [...p, newLine()]);
  const removeLine = (key: number) => setLines(p => p.filter(l => l._key !== key));

  // ── Totals ─────────────────────────────────────────────────
  const subtotal       = lines.reduce((s, l) => s + l.quantity * l.unit_price, 0);
  const discountTotal  = lines.reduce((s, l) => s + (l.quantity * l.unit_price * l.discount_pct) / 100, 0);
  const afterDisc      = subtotal - discountTotal;
  const cgstTotal      = lines.reduce((s, l) => {
    const ad = l.quantity * l.unit_price * (1 - l.discount_pct / 100);
    return s + ad * l.cgst_pct / 100;
  }, 0);
  const sgstTotal      = lines.reduce((s, l) => {
    const ad = l.quantity * l.unit_price * (1 - l.discount_pct / 100);
    return s + ad * l.sgst_pct / 100;
  }, 0);
  const grandTotal     = afterDisc + cgstTotal + sgstTotal;

  // ── Submit ─────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs: string[] = [];
    if (!customerId) errs.push('Please select a customer');
    if (lines.every(l => !l.product_id)) errs.push('Add at least one product');
    lines.forEach((l, i) => {
      if (l.product_id && l.quantity <= 0) errs.push(`Row ${i + 1}: Quantity must be > 0`);
    });
    if (errs.length) { setErrors(errs); return; }
    setErrors([]);

    const payload: CreateOrderPayload = {
      customer_id: customerId,
      order_date:  orderDate,
      notes:       notes || undefined,
      items: lines
        .filter(l => l.product_id)
        .map(l => ({
          product_id:   l.product_id,
          quantity:     l.quantity,
          unit_price:   l.unit_price,
          discount_pct: l.discount_pct,
          cgst_pct:     l.cgst_pct,
          sgst_pct:     l.sgst_pct,
          igst_pct:     l.igst_pct,
          line_total:   l.line_total,
        })),
    };

    const order = await createMut.mutateAsync(payload);
    navigate(`/sales/orders/${order.id}`);
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-12">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-gray-600 text-lg">←</button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">New sales order</h1>
          <p className="text-sm text-gray-500">Fill in customer and products, then submit</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Customer + Date row */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Order details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="form-label">Customer *</label>
              <select
                className="form-input"
                value={customerId}
                onChange={e => setCustomerId(e.target.value)}
              >
                <option value="">— Select customer —</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Order date *</label>
              <input
                type="date"
                className="form-input"
                value={orderDate}
                onChange={e => setOrderDate(e.target.value)}
              />
            </div>
            <div className="sm:col-span-3">
              <label className="form-label">Notes</label>
              <input
                className="form-input"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Optional delivery notes, route, etc."
              />
            </div>
          </div>
        </div>

        {/* Line items */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Products</h2>
            <button type="button" onClick={addLine} className="btn btn-outline btn-sm">
              + Add row
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                  <th className="px-4 py-3 font-medium text-gray-500 w-64">Product</th>
                  <th className="px-4 py-3 font-medium text-gray-500 w-20">Qty</th>
                  <th className="px-4 py-3 font-medium text-gray-500 w-28">Unit price</th>
                  <th className="px-4 py-3 font-medium text-gray-500 w-20">Disc %</th>
                  <th className="px-4 py-3 font-medium text-gray-500 w-20">CGST %</th>
                  <th className="px-4 py-3 font-medium text-gray-500 w-20">SGST %</th>
                  <th className="px-4 py-3 font-medium text-gray-500 text-right w-32">Line total</th>
                  <th className="px-4 py-3 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
                {lines.map(line => (
                  <tr key={line._key}>
                    <td className="px-4 py-2">
                      <select
                        className="form-input text-sm"
                        value={line.product_id}
                        onChange={e => updateLine(line._key, 'product_id', e.target.value)}
                      >
                        <option value="">— Select —</option>
                        {MOCK_PRODUCTS.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number" min={1} className="form-input text-sm w-16"
                        value={line.quantity}
                        onChange={e => updateLine(line._key, 'quantity', Number(e.target.value))}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number" min={0} step={0.01} className="form-input text-sm w-24"
                        value={line.unit_price}
                        onChange={e => updateLine(line._key, 'unit_price', Number(e.target.value))}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number" min={0} max={100} step={0.5} className="form-input text-sm w-16"
                        value={line.discount_pct}
                        onChange={e => updateLine(line._key, 'discount_pct', Number(e.target.value))}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number" min={0} step={0.5} className="form-input text-sm w-16"
                        value={line.cgst_pct}
                        onChange={e => updateLine(line._key, 'cgst_pct', Number(e.target.value))}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number" min={0} step={0.5} className="form-input text-sm w-16"
                        value={line.sgst_pct}
                        onChange={e => updateLine(line._key, 'sgst_pct', Number(e.target.value))}
                      />
                    </td>
                    <td className="px-4 py-2 text-right font-semibold text-gray-900 dark:text-white">
                      {fmtINR(line.line_total)}
                    </td>
                    <td className="px-4 py-2 text-center">
                      {lines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLine(line._key)}
                          className="text-red-400 hover:text-red-600 text-lg leading-none"
                        >
                          ✕
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals footer */}
          <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/30">
            <div className="flex flex-col items-end gap-1 text-sm">
              <div className="flex gap-8">
                <span className="text-gray-500">Subtotal</span>
                <span className="w-32 text-right text-gray-700 dark:text-gray-300">{fmtINR(subtotal)}</span>
              </div>
              <div className="flex gap-8 text-red-500">
                <span>Discount</span>
                <span className="w-32 text-right">— {fmtINR(discountTotal)}</span>
              </div>
              <div className="flex gap-8">
                <span className="text-gray-500">CGST</span>
                <span className="w-32 text-right text-gray-700 dark:text-gray-300">{fmtINR(cgstTotal)}</span>
              </div>
              <div className="flex gap-8">
                <span className="text-gray-500">SGST</span>
                <span className="w-32 text-right text-gray-700 dark:text-gray-300">{fmtINR(sgstTotal)}</span>
              </div>
              <div className="flex gap-8 pt-2 border-t border-gray-200 dark:border-gray-600 mt-1">
                <span className="font-bold text-gray-900 dark:text-white text-base">Grand total</span>
                <span className="w-32 text-right font-bold text-pepsi-blue text-base">{fmtINR(grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Errors */}
        {errors.length > 0 && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl p-4">
            <ul className="list-disc list-inside text-red-600 dark:text-red-400 text-sm space-y-1">
              {errors.map((err, i) => <li key={i}>{err}</li>)}
            </ul>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate(-1)} className="btn btn-outline">
            Cancel
          </button>
          <button
            type="submit"
            disabled={createMut.isPending}
            className="btn btn-primary min-w-[140px]"
          >
            {createMut.isPending ? 'Creating…' : 'Create order'}
          </button>
        </div>
      </form>
    </div>
  );
}
