import { useQuery } from '@tanstack/react-query';
import * as serviceDirectory from '~/services/serviceDirectory';

export const serviceKeys = {
  all: ['services'] as const,
  list: () => [...serviceKeys.all, 'list'] as const,
};

export function useServices() {
  return useQuery({
    queryKey: serviceKeys.list(),
    queryFn: () => serviceDirectory.getServiceProviders(),
  });
}
