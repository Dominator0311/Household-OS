import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '~/lib/queryClient';
import { installNetworkBridge } from '~/lib/networkStatus';

// Install the NetInfo ↔ react-query bridge once at module load. Idempotent.
// Done at module scope (not in a useEffect) so the very first render of any
// query already sees the correct online state.
installNetworkBridge();

export function QueryProvider({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
