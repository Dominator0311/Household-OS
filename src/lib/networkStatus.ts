import { useEffect, useRef, useState } from 'react';
import type { NetInfoState, NetInfoSubscription } from '@react-native-community/netinfo';
import { onlineManager, focusManager } from '@tanstack/react-query';
import { AppState, type AppStateStatus } from 'react-native';

/**
 * Network status — a soft hint, not a source of truth.
 *
 * Architectural principle: NetInfo is a leaky abstraction. Its
 * `isInternetReachable` flag is computed via an HTTP probe that can be
 * wrong in both directions (false-offline on simulator cold start, false-
 * online on captive-portal WiFi). Treating it as load-bearing means a wrong
 * NetInfo reading has functional consequences — stalled queries, blocked
 * submit buttons. We deliberately avoid that.
 *
 * Instead:
 *
 *   - The **request layer** (lib/networkErrors.ts + the per-mutation retry
 *     config in hooks/*.ts + the inline retry panel in checkout) is the
 *     authoritative answer to "did this request work?". That path is robust
 *     and doesn't depend on NetInfo at all.
 *
 *   - **NetInfo is only used as a soft signal**:
 *       1. We feed `onlineManager` *only* on explicit link disconnect
 *          (`isConnected === false`). We do NOT pause queries on probe
 *          failure (`isInternetReachable === false`) because the probe lies
 *          on simulators and on captive portals. If the probe is wrong and
 *          requests actually do fail, the request layer handles it.
 *       2. We expose a debounced `useIsOnline()` hook for the OfflineBanner.
 *          Purely informational. A wrong reading flashes a banner — it does
 *          not block any user action.
 *
 *   - **`focusManager`** (background → foreground refetch) has no false-
 *     positive risk and stays wired as before.
 *
 * Defensive native-module loading
 * --------------------------------
 * NetInfo's JS package throws **at module evaluation time** if the native
 * `RNCNetInfo` module is missing (i.e. someone added the JS dep but forgot
 * to rebuild the dev client). A static `import` would therefore brick the
 * entire app at startup.
 *
 * To prevent that, we load NetInfo via a guarded `require()` inside a
 * try/catch. If it fails:
 *   - `netinfo` is null
 *   - `installNetworkBridge()` is a no-op (queries always considered online,
 *     focusManager still wired since it doesn't depend on NetInfo)
 *   - `useIsOnline()` always returns true (banner never shows)
 *   - The app boots in a degraded but fully functional mode
 *
 * The user just won't see the offline banner until the dev client is
 * rebuilt with the linked native module. This matches the same defensive
 * pattern used for Sentry in providers/AuthProvider.tsx.
 *
 * Call `installNetworkBridge()` exactly once at app startup, before mounting
 * the QueryProvider.
 */

type NetInfoModule = {
  fetch: () => Promise<NetInfoState>;
  addEventListener: (listener: (state: NetInfoState) => void) => NetInfoSubscription;
};

const netinfo: NetInfoModule | null = (() => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-community/netinfo');
    return (mod?.default ?? mod) as NetInfoModule;
  } catch {
    // Native module is not linked into the current dev client binary.
    // Fall back to "always online" — the request layer will still surface
    // any real failures via the existing error classification path.
    return null;
  }
})();

let installed = false;

/**
 * Conservative "is the link up?" check. Used only for the onlineManager
 * bridge. If `isConnected` is null/undefined we assume online — we'd rather
 * let a request try and fail than pause queries on bad telemetry.
 *
 * Exported for unit tests; the architectural lesson encoded here (lenient
 * default, ignore the probe) is the entire reason `bff67c0` exists.
 */
export function isLinkConnected(state: NetInfoState): boolean {
  return state.isConnected !== false;
}

/**
 * "Is the device probably online for UI purposes?" — used by the banner
 * only. Treats both `isConnected: false` and the explicit reachability
 * probe failure as offline, but the consumer (`useIsOnline`) debounces
 * transitions to absorb the simulator/captive-portal flicker.
 *
 * Exported for unit tests.
 */
export function isProbablyOnline(state: NetInfoState): boolean {
  if (state.isConnected === false) return false;
  if (state.isInternetReachable === false) return false;
  return true;
}

export function installNetworkBridge(): void {
  if (installed) return;
  installed = true;

  // react-query online state ← NetInfo (link only, not the probe).
  // If NetInfo is unavailable, react-query's onlineManager defaults to
  // "online" forever — exactly the right degraded behavior.
  if (netinfo) {
    onlineManager.setEventListener((setOnline) => {
      return netinfo.addEventListener((state) => {
        setOnline(isLinkConnected(state));
      });
    });
  }

  // react-query focus state ← RN AppState. Wired regardless of NetInfo
  // availability — AppState is a core RN module and always present.
  focusManager.setEventListener((handleFocus) => {
    const sub = AppState.addEventListener('change', (status: AppStateStatus) => {
      handleFocus(status === 'active');
    });
    return () => sub.remove();
  });
}

/** Delay before a transient offline event becomes visible to the UI. */
const OFFLINE_DEBOUNCE_MS = 1500;

/**
 * Subscribe to online/offline transitions for UI rendering. Debounces
 * transitions by OFFLINE_DEBOUNCE_MS so the simulator cold-start probe
 * race and brief carrier handovers do not flash a banner.
 *
 * The debounce is symmetric: both offline→online and online→offline wait
 * the same window before being committed. In practice, real connectivity
 * loss persists much longer than the window, so the user still sees the
 * banner promptly when it matters.
 *
 * If NetInfo is unavailable (native module not linked), this hook always
 * returns `true` and never updates — the OfflineBanner stays hidden.
 */
export function useIsOnline(): boolean {
  const [online, setOnline] = useState<boolean>(true);
  const pendingRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCommittedRef = useRef<boolean>(true);

  useEffect(() => {
    if (!netinfo) return; // Degraded mode — pretend always online.
    let mounted = true;

    const commit = (next: boolean) => {
      if (!mounted) return;
      if (lastCommittedRef.current === next) return;
      lastCommittedRef.current = next;
      setOnline(next);
    };

    const schedule = (next: boolean) => {
      if (pendingRef.current) {
        clearTimeout(pendingRef.current);
        pendingRef.current = null;
      }
      if (next === lastCommittedRef.current) return;
      pendingRef.current = setTimeout(() => {
        pendingRef.current = null;
        commit(next);
      }, OFFLINE_DEBOUNCE_MS);
    };

    // Seed synchronously from the current state. Skip the debounce for the
    // very first reading so the first render is correct.
    netinfo.fetch().then((state) => {
      if (!mounted) return;
      const seed = isProbablyOnline(state);
      lastCommittedRef.current = seed;
      setOnline(seed);
    });

    const unsub = netinfo.addEventListener((state) => {
      schedule(isProbablyOnline(state));
    });

    return () => {
      mounted = false;
      if (pendingRef.current) clearTimeout(pendingRef.current);
      unsub();
    };
  }, []);

  return online;
}
