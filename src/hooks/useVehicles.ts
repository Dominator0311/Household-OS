import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as vehicleService from '~/services/vehicles';
import { Vehicle } from '~/types/models';

export const vehicleKeys = {
  all: ['vehicles'] as const,
  list: (householdId: string) => [...vehicleKeys.all, 'list', householdId] as const,
};

export function useVehicles(householdId: string | undefined) {
  return useQuery({
    queryKey: vehicleKeys.list(householdId!),
    queryFn: () => vehicleService.getVehicles(householdId!),
    enabled: !!householdId,
  });
}

export function useCreateVehicle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: vehicleService.createVehicle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vehicleKeys.all, type: 'active' });
    },
  });
}

export function useUpdateVehicle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ vehicleId, updates }: { vehicleId: string; updates: Partial<Vehicle> }) =>
      vehicleService.updateVehicle(vehicleId, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vehicleKeys.all, type: 'active' });
    },
  });
}

export function useDeleteVehicle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: vehicleService.deleteVehicle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vehicleKeys.all, type: 'active' });
    },
  });
}
