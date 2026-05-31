// ─────────────────────────────────────────────────────────────
// Sales React Query hooks
// ─────────────────────────────────────────────────────────────
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  customersApi, ordersApi, invoicesApi, returnsApi, salesReportsApi,
} from '../../services/salesApi';
import type {
  CustomerFormData, CreateOrderPayload,
  CreateInvoicePayload, RecordPaymentPayload,
  CreateReturnPayload,
} from '../../types/sales.types';

// ── Query keys (centralised to avoid typos) ───────────────────
export const salesKeys = {
  customers:    (p: object)  => ['customers', p]        as const,
  customer:     (id: string) => ['customers', id]       as const,
  orders:       (p: object)  => ['orders', p]           as const,
  order:        (id: string) => ['orders', id]          as const,
  invoices:     (p: object)  => ['invoices', p]         as const,
  invoice:      (id: string) => ['invoices', id]        as const,
  returns:      (p: object)  => ['returns', p]          as const,
  kpi:          ()           => ['sales-kpi']           as const,
  trend:        ()           => ['sales-trend']         as const,
  topCustomers: ()           => ['top-customers']       as const,
  outstanding:  ()           => ['outstanding']         as const,
};

// ── Customers ─────────────────────────────────────────────────
export function useCustomers(params: { page?: number; limit?: number; search?: string } = {}) {
  return useQuery({
    queryKey: salesKeys.customers(params),
    queryFn:  () => customersApi.list(params),
    staleTime: 30_000,
  });
}

export function useCustomer(id: string) {
  return useQuery({
    queryKey: salesKeys.customer(id),
    queryFn:  () => customersApi.getById(id),
    enabled:  !!id,
  });
}

export function useCreateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CustomerFormData) => customersApi.create(data),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['customers'] }),
  });
}

export function useUpdateCustomer(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CustomerFormData) => customersApi.update(id, data),
    onSuccess:  () => {
      qc.invalidateQueries({ queryKey: ['customers'] });
      qc.invalidateQueries({ queryKey: salesKeys.customer(id) });
    },
  });
}

// ── Orders ────────────────────────────────────────────────────
export function useOrders(params: { page?: number; limit?: number; customer_id?: string; status?: string; from_date?: string; to_date?: string } = {}) {
  return useQuery({
    queryKey: salesKeys.orders(params),
    queryFn:  () => ordersApi.list(params),
    staleTime: 30_000,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: salesKeys.order(id),
    queryFn:  () => ordersApi.getById(id),
    enabled:  !!id,
  });
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateOrderPayload) => ordersApi.create(data),
    onSuccess:  () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: salesKeys.kpi() });
    },
  });
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      ordersApi.updateStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });
}

// ── Invoices ──────────────────────────────────────────────────
export function useInvoices(params: { page?: number; limit?: number; customer_id?: string; payment_status?: string; from_date?: string; to_date?: string } = {}) {
  return useQuery({
    queryKey: salesKeys.invoices(params),
    queryFn:  () => invoicesApi.list(params),
    staleTime: 30_000,
  });
}

export function useInvoice(id: string) {
  return useQuery({
    queryKey: salesKeys.invoice(id),
    queryFn:  () => invoicesApi.getById(id),
    enabled:  !!id,
  });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateInvoicePayload) => invoicesApi.create(data),
    onSuccess:  () => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: salesKeys.kpi() });
      qc.invalidateQueries({ queryKey: salesKeys.outstanding() });
    },
  });
}

export function useRecordPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: RecordPaymentPayload) =>
      invoicesApi.recordPayment(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: salesKeys.kpi() });
      qc.invalidateQueries({ queryKey: salesKeys.outstanding() });
    },
  });
}

// ── Returns ───────────────────────────────────────────────────
export function useReturns(params: { page?: number; limit?: number; customer_id?: string; from_date?: string; to_date?: string } = {}) {
  return useQuery({
    queryKey: salesKeys.returns(params),
    queryFn:  () => returnsApi.list(params),
    staleTime: 30_000,
  });
}

export function useCreateReturn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateReturnPayload) => returnsApi.create(data),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['returns'] }),
  });
}

// ── Reports ───────────────────────────────────────────────────
export function useSalesKPI() {
  return useQuery({
    queryKey:  salesKeys.kpi(),
    queryFn:   salesReportsApi.kpi,
    staleTime: 60_000,
    refetchInterval: 5 * 60 * 1000, // auto-refresh every 5 min
  });
}

export function useSalesTrend() {
  return useQuery({
    queryKey:  salesKeys.trend(),
    queryFn:   salesReportsApi.trend,
    staleTime: 5 * 60_000,
  });
}

export function useTopCustomers() {
  return useQuery({
    queryKey:  salesKeys.topCustomers(),
    queryFn:   salesReportsApi.topCustomers,
    staleTime: 5 * 60_000,
  });
}

export function useOutstandingDues() {
  return useQuery({
    queryKey:  salesKeys.outstanding(),
    queryFn:   salesReportsApi.outstanding,
    staleTime: 60_000,
  });
}
