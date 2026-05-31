// ─────────────────────────────────────────────────────────────
// Sales module routes
// Import this into your main Router.tsx
// ─────────────────────────────────────────────────────────────
import { Route } from 'react-router-dom';
import { SalesDashboardPage } from './SalesDashboardPage';
import { CustomerListPage }   from './CustomerListPage';
import { CreateOrderPage }    from './CreateOrderPage';
import { InvoiceListPage }    from './InvoiceListPage';

// Lazy imports for less-frequently-visited pages
import { lazy, Suspense } from 'react';
const OrderListPage    = lazy(() => import('./OrderListPage').then(m => ({ default: m.OrderListPage })));
const OrderDetailPage  = lazy(() => import('./OrderDetailPage').then(m => ({ default: m.OrderDetailPage })));
const InvoiceDetail    = lazy(() => import('./InvoiceDetailPage').then(m => ({ default: m.InvoiceDetailPage })));
const ReturnsPage      = lazy(() => import('./SalesReturnPage').then(m => ({ default: m.SalesReturnPage })));
const OutstandingPage  = lazy(() => import('./OutstandingPage').then(m => ({ default: m.OutstandingPage })));

const Loader = () => (
  <div className="flex items-center justify-center h-40">
    <div className="w-6 h-6 border-2 border-pepsi-blue border-t-transparent rounded-full animate-spin" />
  </div>
);

export function SalesRoutes() {
  return (
    <>
      <Route path="sales"             element={<SalesDashboardPage />} />
      <Route path="sales/customers"   element={<CustomerListPage />} />
      <Route path="sales/orders/new"  element={<CreateOrderPage />} />
      <Route path="sales/orders" element={
        <Suspense fallback={<Loader />}><OrderListPage /></Suspense>
      } />
      <Route path="sales/orders/:id" element={
        <Suspense fallback={<Loader />}><OrderDetailPage /></Suspense>
      } />
      <Route path="sales/invoices"    element={<InvoiceListPage />} />
      <Route path="sales/invoices/new" element={<CreateOrderPage />} />
      <Route path="sales/invoices/:id" element={
        <Suspense fallback={<Loader />}><InvoiceDetail /></Suspense>
      } />
      <Route path="sales/returns" element={
        <Suspense fallback={<Loader />}><ReturnsPage /></Suspense>
      } />
      <Route path="sales/outstanding" element={
        <Suspense fallback={<Loader />}><OutstandingPage /></Suspense>
      } />
    </>
  );
}
