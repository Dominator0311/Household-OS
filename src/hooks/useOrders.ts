import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as orderService from '~/services/orders';
import { classifyError } from '~/lib/networkErrors';

export const orderKeys = {
  all: ['orders'] as const,
  list: (householdId: string) => [...orderKeys.all, 'list', householdId] as const,
  detail: (orderId: string) => [...orderKeys.all, 'detail', orderId] as const,
};

export function useOrders(householdId: string | undefined) {
  return useQuery({
    queryKey: orderKeys.list(householdId ?? ''),
    queryFn: () => orderService.getOrders(householdId!),
    enabled: !!householdId,
    refetchInterval: 30000,
  });
}

export function useOrder(orderId: string | undefined) {
  return useQuery({
    queryKey: orderKeys.detail(orderId ?? ''),
    queryFn: () => orderService.getOrder(orderId!),
    enabled: !!orderId,
  });
}

export function usePlaceOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: orderService.placeOrder,
    // place-order is protected by an idempotency key + RPC FOR UPDATE dedup,
    // so it is safe to retry on transient network failure. We do NOT retry
    // server errors here — those usually mean a price mismatch, RLS denial,
    // or validation failure and need user action.
    retry: (failureCount, error) =>
      classifyError(error) === 'network' && failureCount < 2,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all, type: 'active' });
    },
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: orderService.cancelOrder,
    // cancel-order is NOT protected by an idempotency key. A network retry
    // could double-cancel or race a concurrent vendor action. Surface the
    // error to the user and let them decide.
    retry: false,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all, type: 'active' });
    },
  });
}
