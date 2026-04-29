import { useQuery } from '@tanstack/react-query';
import * as vendorService from '~/services/vendors';

export const vendorKeys = {
  all: ['vendors'] as const,
  list: () => [...vendorKeys.all, 'list'] as const,
  detail: (vendorId: string) => [...vendorKeys.all, 'detail', vendorId] as const,
  products: (vendorId: string) => [...vendorKeys.all, 'products', vendorId] as const,
};

export function useVendors() {
  return useQuery({
    queryKey: vendorKeys.list(),
    queryFn: () => vendorService.getVendors(),
  });
}

export function useVendor(vendorId: string | undefined) {
  return useQuery({
    queryKey: vendorKeys.detail(vendorId ?? ''),
    queryFn: () => vendorService.getVendor(vendorId!),
    enabled: !!vendorId,
  });
}

export function useVendorProducts(vendorId: string | undefined) {
  return useQuery({
    queryKey: vendorKeys.products(vendorId ?? ''),
    queryFn: () => vendorService.getVendorProducts(vendorId!),
    enabled: !!vendorId,
  });
}
