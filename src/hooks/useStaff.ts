import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as staffService from '~/services/staff';
import { StaffMember } from '~/types/models';

export const staffKeys = {
  all: ['staff'] as const,
  list: (householdId: string) => [...staffKeys.all, 'list', householdId] as const,
};

export function useStaff(householdId: string | undefined) {
  return useQuery({
    queryKey: staffKeys.list(householdId!),
    queryFn: () => staffService.getStaff(householdId!),
    enabled: !!householdId,
  });
}

export function useCreateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: staffService.createStaffMember,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.all, type: 'active' });
    },
  });
}

export function useUpdateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ staffId, updates }: { staffId: string; updates: Partial<StaffMember> }) =>
      staffService.updateStaffMember(staffId, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.all, type: 'active' });
    },
  });
}

export function useDeleteStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: staffService.deleteStaffMember,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.all, type: 'active' });
    },
  });
}
