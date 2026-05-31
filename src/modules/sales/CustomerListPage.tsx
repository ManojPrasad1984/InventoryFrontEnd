// ─────────────────────────────────────────────────────────────
// Customer List Page
// ─────────────────────────────────────────────────────────────
import { useState } from 'react';
import { useCustomers, useCreateCustomer, useUpdateCustomer } from './hooks/useSales';
import type { Customer, CustomerFormData } from '../../types/sales.types';

function fmtINR(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}

// ── Customer form modal ───────────────────────────────────────
function CustomerModal({
  customer,
  onClose,
}: { customer?: Customer; onClose: () => void }) {
  const createMut = useCreateCustomer();
  const updateMut = useUpdateCustomer(customer?.id ?? '');

  const [form, setForm] = useState<CustomerFormData>({
    name:         customer?.name         ?? '',
    phone:        customer?.phone        ?? '',
    email:        customer?.email        ?? '',
    address:      customer?.address      ?? '',
    gst_number:   customer?.gst_number   ?? '',
    credit_limit: customer?.credit_limit ?? 50000,
    credit_days:  customer?.credit_days  ?? 30,
  });

  const [errors, setErrors] = useState<Partial<Record<keyof CustomerFormData, string>>>({});

  function validate(): boolean {
    const e: typeof errors = {};
    if (!form.name.trim())    e.name    = 'Name is required';
    if (!form.phone.trim())   e.phone   = 'Phone is required';
    if (!/^[6-9]\d{9}$/.test(form.phone)) e.phone = 'Enter valid 10-digit mobile';
    if (!form.address.trim()) e.address = 'Address is required';
    if (form.gst_number && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(form.gst_number)) {
      e.gst_number = 'Invalid GST number format';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    if (customer) {
      await updateMut.mutateAsync(form);
    } else {
      await createMut.mutateAsync(form);
    }
    onClose();
  }

  const isPending = createMut.isPending || updateMut.isPending;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {customer ? 'Edit customer' : 'Add customer'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="form-label">Shop / customer name *</label>
              <input
                className={`form-input ${errors.name ? 'border-red-400' : ''}`}
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Ravi Kirana Store"
              />
              {errors.name && <p className="form-error">{errors.name}</p>}
            </div>

            <div>
              <label className="form-label">Mobile *</label>
              <input
                className={`form-input ${errors.phone ? 'border-red-400' : ''}`}
                value={form.phone}
                onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                placeholder="9876543210"
                maxLength={10}
              />
              {errors.phone && <p className="form-error">{errors.phone}</p>}
            </div>

            <div>
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="optional"
              />
            </div>

            <div className="col-span-2">
              <label className="form-label">Address *</label>
              <textarea
                className={`form-input resize-none ${errors.address ? 'border-red-400' : ''}`}
                rows={2}
                value={form.address}
                onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                placeholder="Shop address"
              />
              {errors.address && <p className="form-error">{errors.address}</p>}
            </div>

            <div>
              <label className="form-label">GST number</label>
              <input
                className={`form-input font-mono text-sm ${errors.gst_number ? 'border-red-400' : ''}`}
                value={form.gst_number}
                onChange={e => setForm(f => ({ ...f, gst_number: e.target.value.toUpperCase() }))}
                placeholder="27AABCU9603R1ZM"
                maxLength={15}
              />
              {errors.gst_number && <p className="form-error">{errors.gst_number}</p>}
            </div>

            <div>
              <label className="form-label">Credit limit (₹)</label>
              <input
                type="number"
                className="form-input"
                value={form.credit_limit}
                onChange={e => setForm(f => ({ ...f, credit_limit: Number(e.target.value) }))}
                min={0}
              />
            </div>

            <div>
              <label className="form-label">Credit days</label>
              <input
                type="number"
                className="form-input"
                value={form.credit_days}
                onChange={e => setForm(f => ({ ...f, credit_days: Number(e.target.value) }))}
                min={0}
                max={180}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={isPending} className="btn btn-primary min-w-[100px]">
              {isPending ? 'Saving…' : customer ? 'Update' : 'Add customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────
export function CustomerListPage() {
  const [search, setSearch]   = useState('');
  const [page, setPage]       = useState(1);
  const [modal, setModal]     = useState<{ open: boolean; customer?: Customer }>({ open: false });

  const { data, isLoading }   = useCustomers({ page, limit: 20, search: search || undefined });
  const customers             = data?.data ?? [];
  const total                 = data?.total ?? 0;
  const totalPages            = data?.totalPages ?? 1;

  function openAdd()                { setModal({ open: true }); }
  function openEdit(c: Customer)    { setModal({ open: true, customer: c }); }
  function closeModal()             { setModal({ open: false }); }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Customers</h1>
          <p className="text-sm text-gray-500">{total} total customers</p>
        </div>
        <button onClick={openAdd} className="btn btn-primary">+ Add customer</button>
      </div>

      {/* Search */}
      <div className="max-w-sm">
        <input
          type="search"
          className="form-input"
          placeholder="Search by name or phone…"
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
        />
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
              <th className="px-5 py-3 font-medium text-gray-500 dark:text-gray-400">Customer</th>
              <th className="px-5 py-3 font-medium text-gray-500 dark:text-gray-400">Phone</th>
              <th className="px-5 py-3 font-medium text-gray-500 dark:text-gray-400">GST</th>
              <th className="px-5 py-3 font-medium text-gray-500 dark:text-gray-400 text-right">Credit limit</th>
              <th className="px-5 py-3 font-medium text-gray-500 dark:text-gray-400 text-right">Outstanding</th>
              <th className="px-5 py-3 font-medium text-gray-500 dark:text-gray-400">Status</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
            {isLoading
              ? [...Array(6)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="px-5 py-3">
                      <div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              : customers.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="px-5 py-3">
                      <p className="font-medium text-gray-900 dark:text-white">{c.name}</p>
                      <p className="text-xs text-gray-400 truncate max-w-[180px]">{c.address}</p>
                    </td>
                    <td className="px-5 py-3 text-gray-600 dark:text-gray-300">{c.phone}</td>
                    <td className="px-5 py-3 font-mono text-xs text-gray-500">{c.gst_number || '—'}</td>
                    <td className="px-5 py-3 text-right text-gray-600 dark:text-gray-300">{fmtINR(c.credit_limit)}</td>
                    <td className="px-5 py-3 text-right">
                      <span className={c.total_outstanding > 0 ? 'font-semibold text-amber-600' : 'text-gray-500'}>
                        {fmtINR(c.total_outstanding)}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`badge ${c.is_active ? 'badge-success' : 'badge-gray'}`}>
                        {c.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => openEdit(c)}
                        className="text-pepsi-blue hover:underline text-xs"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
            {!isLoading && customers.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-gray-400">
                  No customers found
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-gray-50 dark:border-gray-700 flex items-center justify-between text-sm">
            <span className="text-gray-500">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
                className="btn btn-outline btn-sm"
              >
                ← Prev
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(p => p + 1)}
                className="btn btn-outline btn-sm"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {modal.open && (
        <CustomerModal customer={modal.customer} onClose={closeModal} />
      )}
    </div>
  );
}
