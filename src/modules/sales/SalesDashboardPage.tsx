// ─────────────────────────────────────────────────────────────
// Sales Dashboard Page
// Shows: KPI cards, monthly trend chart, outstanding dues table,
//        top customers
// ─────────────────────────────────────────────────────────────
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar,
} from 'recharts';
import { Link } from 'react-router-dom';
import {
  useSalesKPI, useSalesTrend, useTopCustomers, useOutstandingDues,
} from './hooks/useSales';

// ── Helpers ───────────────────────────────────────────────────
function fmtINR(n: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(n);
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function OverdueBadge({ days }: { days: number }) {
  if (days <= 0) return <span className="badge badge-success">On time</span>;
  if (days <= 15) return <span className="badge badge-warning">{days}d overdue</span>;
  return <span className="badge badge-danger">{days}d overdue</span>;
}

// ── KPI Card ──────────────────────────────────────────────────
function KPICard({
  title, value, sub, icon, colorClass,
}: {
  title: string; value: string; sub?: string; icon: string; colorClass: string;
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 flex items-start gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl flex-shrink-0 ${colorClass}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────
export function SalesDashboardPage() {
  const { data: kpi,         isLoading: kpiLoading }  = useSalesKPI();
  const { data: trend = [] }                           = useSalesTrend();
  const { data: topCust = [] }                         = useTopCustomers();
  const { data: dues = [] }                            = useOutstandingDues();

  return (
    <div className="space-y-6">

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Sales</h1>
          <p className="text-sm text-gray-500 mt-0.5">Overview of today's business</p>
        </div>
        <div className="flex gap-2">
          <Link to="/sales/orders/new"
            className="btn btn-primary">
            + New Order
          </Link>
          <Link to="/sales/invoices/new"
            className="btn btn-outline">
            + Invoice
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      {kpiLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-gray-100 dark:bg-gray-700 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Today's sales"
            value={fmtINR(kpi?.today_sales ?? 0)}
            icon="💰"
            colorClass="bg-blue-50 text-blue-600"
          />
          <KPICard
            title="Month sales"
            value={fmtINR(kpi?.month_sales ?? 0)}
            icon="📈"
            colorClass="bg-green-50 text-green-600"
          />
          <KPICard
            title="Outstanding"
            value={fmtINR(kpi?.total_outstanding ?? 0)}
            icon="⏳"
            colorClass="bg-amber-50 text-amber-600"
          />
          <KPICard
            title="Overdue invoices"
            value={String(kpi?.overdue_count ?? 0)}
            sub="Need follow-up"
            icon="🔴"
            colorClass="bg-red-50 text-red-600"
          />
        </div>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Monthly trend */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">
            Monthly sales trend
          </h2>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={trend}>
              <defs>
                <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#004B93" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#004B93" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month_label" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [fmtINR(v), 'Sales']} />
              <Area
                type="monotone" dataKey="total_sales"
                stroke="#004B93" strokeWidth={2}
                fill="url(#salesGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Top customers bar chart */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">
            Top customers (last 3 months)
          </h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={topCust.slice(0, 6)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10 }} />
              <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [fmtINR(v), 'Purchases']} />
              <Bar dataKey="total_purchases" fill="#004B93" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Outstanding dues */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Outstanding dues
          </h2>
          <Link to="/sales/outstanding" className="text-sm text-pepsi-blue hover:underline">
            View all →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                <th className="px-5 py-3 font-medium text-gray-500 dark:text-gray-400">Customer</th>
                <th className="px-5 py-3 font-medium text-gray-500 dark:text-gray-400">Invoice</th>
                <th className="px-5 py-3 font-medium text-gray-500 dark:text-gray-400">Invoice date</th>
                <th className="px-5 py-3 font-medium text-gray-500 dark:text-gray-400">Due date</th>
                <th className="px-5 py-3 font-medium text-gray-500 dark:text-gray-400 text-right">Outstanding</th>
                <th className="px-5 py-3 font-medium text-gray-500 dark:text-gray-400">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {dues.slice(0, 8).map((d) => (
                <tr key={d.invoice_number} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className="px-5 py-3">
                    <p className="font-medium text-gray-900 dark:text-white">{d.customer_name}</p>
                    <p className="text-xs text-gray-400">{d.phone}</p>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-gray-600 dark:text-gray-300">{d.invoice_number}</td>
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-300">{fmtDate(d.invoice_date)}</td>
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-300">{fmtDate(d.due_date)}</td>
                  <td className="px-5 py-3 text-right font-semibold text-gray-900 dark:text-white">
                    {fmtINR(d.outstanding_amount)}
                  </td>
                  <td className="px-5 py-3">
                    <OverdueBadge days={d.days_overdue} />
                  </td>
                </tr>
              ))}
              {dues.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-gray-400">
                    No outstanding dues 🎉
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
