// ─────────────────────────────────────────────────────────────
// Invoice List Page + Record Payment Modal
// ─────────────────────────────────────────────────────────────
import { useState } from 'react';
import { Link }     from 'react-router-dom';
import { useInvoices, useRecordPayment } from './hooks/useSales';
import type { SalesInvoice } from '../../types/sales.types';

function fmtINR(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

type PaymentStatus = 'unpaid' | 'partial' | 'paid';
const STATUS_STYLE: Record<PaymentStatus, string> = {
  paid:    'badge-success',
  partial: 'badge-warning',
  unpaid:  'badge-danger',
};

// ── Record Payment Modal ──────────────────────────────────────
function PaymentModal({
  invoice,
  onClose,
}: { invoice: SalesInvoice; onClose: () => void }) {
  const recordMut = useRecordPayment();
  const [amount, setAmount]         = useState(invoice.outstanding_amount);
  const [mode, setMode]             = useState<'cash' | 'upi' | 'bank_transfer' | 'cheque'>('cash');
  const [payDate, setPayDate]       = useState(new Date().toISOString().slice(0, 10));
  const [refNo, setRefNo]           = useState('');
  const [notes, setNotes]           = useState('');
  const [error, setError]           = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (amount <= 0 || amount > invoice.outstanding_amount) {
      setError(`Amount must be between ₹1 and ${fmtINR(invoice.outstanding_amount)}`);
      return;
    }
    setError('');
    await recordMut.mutateAsync({
      invoice_id:   invoice.id,
      amount,
      payment_mode: mode,
      payment_date: payDate,
      reference_no: refNo || undefined,
      notes:        notes || undefined,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Record payment</h2>
            <p className="text-sm text-gray-500">{invoice.invoice_number} · {invoice.customer_name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-3 flex justify-between text-sm">
            <span className="text-amber-700 dark:text-amber-300">Outstanding balance</span>
            <span className="font-bold text-amber-700 dark:text-amber-300">{fmtINR(invoice.outstanding_amount)}</span>
          </div>

          <div>
            <label className="form-label">Payment amount (₹) *</label>
            <input
              type="number" min={1} step={0.01}
              max={invoice.outstanding_amount}
              className="form-input text-lg font-semibold"
              value={amount}
              onChange={e => setAmount(Number(e.target.value))}
            />
            {error && <p className="form-error">{error}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Payment mode *</label>
              <select className="form-input" value={mode} onChange={e => setMode(e.target.value as never)}>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank transfer</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>
            <div>
              <label className="form-label">Payment date *</label>
              <input
                type="date" className="form-input"
                value={payDate}
                onChange={e => setPayDate(e.target.value)}
              />
            </div>
          </div>

          {mode !== 'cash' && (
            <div>
              <label className="form-label">Reference / UTR / Cheque no.</label>
              <input
                className="form-input"
                value={refNo}
                onChange={e => setRefNo(e.target.value)}
                placeholder="Transaction reference"
              />
            </div>
          )}

          <div>
            <label className="form-label">Notes</label>
            <input className="form-input" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional" />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
            <button type="submit" disabled={recordMut.isPending} className="btn btn-primary min-w-[120px]">
              {recordMut.isPending ? 'Saving…' : 'Record payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Invoice List Page ─────────────────────────────────────────
export function InvoiceListPage() {
  const [page, setPage]           = useState(1);
  const [statusFilter, setStatus] = useState('');
  const [fromDate, setFromDate]   = useState('');
  const [toDate, setToDate]       = useState('');
  const [paying, setPaying]       = useState<SalesInvoice | null>(null);

  const { data: invoices = [], isLoading } = useInvoices({
    page, limit: 20,
    payment_status: statusFilter || undefined,
    from_date: fromDate || undefined,
    to_date:   toDate   || undefined,
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Invoices</h1>
        <Link to="/sales/invoices/new" className="btn btn-primary">+ New invoice</Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          className="form-input w-auto"
          value={statusFilter}
          onChange={e => { setStatus(e.target.value); setPage(1); }}
        >
          <option value="">All statuses</option>
          <option value="unpaid">Unpaid</option>
          <option value="partial">Partial</option>
          <option value="paid">Paid</option>
        </select>
        <input type="date" className="form-input w-auto" value={fromDate}
          onChange={e => { setFromDate(e.target.value); setPage(1); }} />
        <input type="date" className="form-input w-auto" value={toDate}
          onChange={e => { setToDate(e.target.value); setPage(1); }} />
        {(statusFilter || fromDate || toDate) && (
          <button className="btn btn-outline btn-sm" onClick={() => { setStatus(''); setFromDate(''); setToDate(''); }}>
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
              <th className="px-5 py-3 font-medium text-gray-500">Invoice #</th>
              <th className="px-5 py-3 font-medium text-gray-500">Customer</th>
              <th className="px-5 py-3 font-medium text-gray-500">Date</th>
              <th className="px-5 py-3 font-medium text-gray-500">Due date</th>
              <th className="px-5 py-3 font-medium text-gray-500 text-right">Amount</th>
              <th className="px-5 py-3 font-medium text-gray-500 text-right">Outstanding</th>
              <th className="px-5 py-3 font-medium text-gray-500">Status</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
            {isLoading
              ? [...Array(5)].map((_, i) => (
                  <tr key={i}><td colSpan={8} className="px-5 py-3">
                    <div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                  </td></tr>
                ))
              : invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="px-5 py-3 font-mono text-xs text-pepsi-blue">{inv.invoice_number}</td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-gray-900 dark:text-white">{inv.customer_name}</p>
                      <p className="text-xs text-gray-400">{inv.customer_phone}</p>
                    </td>
                    <td className="px-5 py-3 text-gray-600 dark:text-gray-300">{fmtDate(inv.invoice_date)}</td>
                    <td className="px-5 py-3 text-gray-600 dark:text-gray-300">{fmtDate(inv.due_date)}</td>
                    <td className="px-5 py-3 text-right font-medium text-gray-900 dark:text-white">
                      {fmtINR(inv.total_amount)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className={inv.outstanding_amount > 0 ? 'font-semibold text-amber-600' : 'text-gray-400'}>
                        {fmtINR(inv.outstanding_amount)}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`badge ${STATUS_STYLE[inv.payment_status as PaymentStatus]}`}>
                        {inv.payment_status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Link to={`/sales/invoices/${inv.id}`} className="text-pepsi-blue hover:underline text-xs">
                          View
                        </Link>
                        {inv.payment_status !== 'paid' && (
                          <button
                            onClick={() => setPaying(inv)}
                            className="text-green-600 hover:underline text-xs"
                          >
                            Pay
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            {!isLoading && invoices.length === 0 && (
              <tr><td colSpan={8} className="px-5 py-10 text-center text-gray-400">No invoices found</td></tr>
            )}
          </tbody>
        </table>

        <div className="px-5 py-3 border-t border-gray-50 dark:border-gray-700 flex justify-end gap-2">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn btn-outline btn-sm">← Prev</button>
          <span className="btn btn-outline btn-sm pointer-events-none">Page {page}</span>
          <button disabled={invoices.length < 20} onClick={() => setPage(p => p + 1)} className="btn btn-outline btn-sm">Next →</button>
        </div>
      </div>

      {paying && <PaymentModal invoice={paying} onClose={() => setPaying(null)} />}
    </div>
  );
}
