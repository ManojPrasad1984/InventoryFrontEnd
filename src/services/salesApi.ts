// ─────────────────────────────────────────────────────────────
// Sales API service — axios wrappers consumed by React Query
// ─────────────────────────────────────────────────────────────
import axios from 'axios';
import type {
  Customer, CustomerFormData, PaginatedResponse,
  SalesOrder, CreateOrderPayload,
  SalesInvoice, CreateInvoicePayload, RecordPaymentPayload,
  SalesReturn, CreateReturnPayload,
  SalesKPI, MonthlySalesTrend, TopCustomer, OutstandingDue,
  ApiResponse,
} from '../types/sales.types';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
});

// Attach JWT on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Customers ─────────────────────────────────────────────────
export const customersApi = {
  list: (params: { page?: number; limit?: number; search?: string }) =>
    api.get<ApiResponse<PaginatedResponse<Customer>>>('/sales/customers', { params })
       .then(r => r.data.data!),

  getById: (id: string) =>
    api.get<ApiResponse<Customer>>(`/sales/customers/${id}`)
       .then(r => r.data.data!),

  create: (data: CustomerFormData) =>
    api.post<ApiResponse<Customer>>('/sales/customers', data)
       .then(r => r.data.data!),

  update: (id: string, data: CustomerFormData) =>
    api.put<ApiResponse<null>>(`/sales/customers/${id}`, data)
       .then(r => r.data),
};

// ── Orders ────────────────────────────────────────────────────
export const ordersApi = {
  list: (params: { page?: number; limit?: number; customer_id?: string; status?: string; from_date?: string; to_date?: string }) =>
    api.get<ApiResponse<SalesOrder[]>>('/sales/orders', { params })
       .then(r => r.data.data!),

  getById: (id: string) =>
    api.get<ApiResponse<SalesOrder>>(`/sales/orders/${id}`)
       .then(r => r.data.data!),

  create: (data: CreateOrderPayload) =>
    api.post<ApiResponse<SalesOrder>>('/sales/orders', data)
       .then(r => r.data.data!),

  updateStatus: (id: string, status: string) =>
    api.patch<ApiResponse<null>>(`/sales/orders/${id}/status`, { status })
       .then(r => r.data),
};

// ── Invoices ──────────────────────────────────────────────────
export const invoicesApi = {
  list: (params: { page?: number; limit?: number; customer_id?: string; payment_status?: string; from_date?: string; to_date?: string }) =>
    api.get<ApiResponse<SalesInvoice[]>>('/sales/invoices', { params })
       .then(r => r.data.data!),

  getById: (id: string) =>
    api.get<ApiResponse<SalesInvoice>>(`/sales/invoices/${id}`)
       .then(r => r.data.data!),

  create: (data: CreateInvoicePayload) =>
    api.post<ApiResponse<SalesInvoice>>('/sales/invoices', data)
       .then(r => r.data.data!),

  recordPayment: (id: string, data: Omit<RecordPaymentPayload, 'invoice_id'>) =>
    api.post<ApiResponse<null>>(`/sales/invoices/${id}/payment`, data)
       .then(r => r.data),
};

// ── Returns ───────────────────────────────────────────────────
export const returnsApi = {
  list: (params: { page?: number; limit?: number; customer_id?: string; from_date?: string; to_date?: string }) =>
    api.get<ApiResponse<SalesReturn[]>>('/sales/returns', { params })
       .then(r => r.data.data!),

  create: (data: CreateReturnPayload) =>
    api.post<ApiResponse<SalesReturn>>('/sales/returns', data)
       .then(r => r.data.data!),
};

// ── Reports ───────────────────────────────────────────────────
export const salesReportsApi = {
  kpi:           () => api.get<ApiResponse<SalesKPI>>('/sales/reports/kpi').then(r => r.data.data!),
  trend:         () => api.get<ApiResponse<MonthlySalesTrend[]>>('/sales/reports/trend').then(r => r.data.data!),
  topCustomers:  () => api.get<ApiResponse<TopCustomer[]>>('/sales/reports/top-customers').then(r => r.data.data!),
  outstanding:   () => api.get<ApiResponse<OutstandingDue[]>>('/sales/reports/outstanding').then(r => r.data.data!),
};
