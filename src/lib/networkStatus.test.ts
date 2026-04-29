import type { NetInfoState } from '@react-native-community/netinfo';

// `networkStatus.ts` imports `react-native` for AppState (used by the
// focusManager bridge). React Native ships an untranspiled ESM index that
// Jest can't parse, and we don't need any of it here — these tests only
// exercise the pure helpers. Stub `react-native` with the minimum surface
// the module touches at evaluation time.
jest.mock('react-native', () => ({
  AppState: {
    addEventListener: () => ({ remove: () => undefined }),
  },
}));

// `@tanstack/react-query` is fine to load as-is — it's plain ESM that
// Jest's babel transform handles, and the module doesn't try to render.

import { isLinkConnected, isProbablyOnline } from './networkStatus';

/**
 * These tests pin the architectural lesson from commit bff67c0:
 *
 *   - `isLinkConnected` is lenient. Only an EXPLICIT `isConnected: false`
 *     reads as offline. Null/undefined defaults to online so we don't pause
 *     queries on bad telemetry.
 *
 *   - `isProbablyOnline` is stricter (used only for the cosmetic banner)
 *     and treats both link disconnect AND explicit probe failure as offline.
 *
 * If a future change re-introduces the bug we hit on the simulator (treating
 * `isInternetReachable: false` as a hard offline signal in the link check),
 * the first test in this file fails immediately.
 */

function makeState(overrides: Partial<NetInfoState>): NetInfoState {
  // The full NetInfoState is a tagged union with type-specific details.
  // For these tests we only care about the connectivity flags, so we cast
  // a partial object — production code only reads `isConnected` and
  // `isInternetReachable` from this anyway.
  return overrides as unknown as NetInfoState;
}

describe('isLinkConnected (conservative — feeds onlineManager)', () => {
  it('returns true when explicitly connected', () => {
    expect(isLinkConnected(makeState({ isConnected: true }))).toBe(true);
  });

  it('returns false ONLY on explicit isConnected: false', () => {
    expect(isLinkConnected(makeState({ isConnected: false }))).toBe(false);
  });

  it('returns true when isConnected is null (lenient default)', () => {
    expect(isLinkConnected(makeState({ isConnected: null }))).toBe(true);
  });

  it('IGNORES isInternetReachable entirely (the bug fix from bff67c0)', () => {
    // This is the regression test for the simulator/captive-portal lesson.
    // If this ever flips to false, we have re-introduced the load-bearing
    // dependency on a flaky probe. Read project_netinfo_soft_hint.md.
    expect(
      isLinkConnected(makeState({ isConnected: true, isInternetReachable: false })),
    ).toBe(true);
  });
});

describe('isProbablyOnline (cosmetic — feeds OfflineBanner)', () => {
  it('returns true when both flags are true', () => {
    expect(
      isProbablyOnline(makeState({ isConnected: true, isInternetReachable: true })),
    ).toBe(true);
  });

  it('returns false on explicit link disconnect', () => {
    expect(
      isProbablyOnline(makeState({ isConnected: false, isInternetReachable: false })),
    ).toBe(false);
  });

  it('returns false when reachability probe explicitly fails', () => {
    expect(
      isProbablyOnline(makeState({ isConnected: true, isInternetReachable: false })),
    ).toBe(false);
  });

  it('returns true when reachability is null (probe still pending)', () => {
    expect(
      isProbablyOnline(makeState({ isConnected: true, isInternetReachable: null })),
    ).toBe(true);
  });
});
