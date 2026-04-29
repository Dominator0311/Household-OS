import { useQuery } from '@tanstack/react-query';
import { getHouseholdMembers } from '~/services/households';
import type { HouseholdMemberWithProfile } from '~/services/households';

export type { HouseholdMemberWithProfile };

export const memberKeys = {
  all: ['household-members'] as const,
  list: (householdId: string) => [...memberKeys.all, 'list', householdId] as const,
};

export function useHouseholdMembers(householdId: string | undefined) {
  return useQuery({
    queryKey: memberKeys.list(householdId!),
    queryFn: () => getHouseholdMembers(householdId!),
    enabled: !!householdId,
  });
}
