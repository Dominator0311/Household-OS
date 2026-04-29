import { classifyError, isNetworkError } from './networkErrors';

/**
 * classifyError is the single source of truth for "is this error worth
 * retrying?". Every retry decision in the app — queryClient defaults,
 * usePlaceOrder, useCancelOrder, the inline checkout retry panel —
 * consumes this. A wrong classification means a wrong retry decision,
 * which has real consequences (duplicate-attempt confusion or stuck
 * spinners). These tests pin the contract.
 */
describe('classifyError', () => {
  describe('network errors', () => {
    it('classifies a TypeError as network (RN fetch failure shape)', () => {
      expect(classifyError(new TypeError('Network request failed'))).toBe('network');
    });

    it('classifies AbortError by name as network', () => {
      const err = new Error('aborted');
      err.name = 'AbortError';
      expect(classifyError(err)).toBe('network');
    });

    it('classifies "fetch failed" message as network', () => {
      expect(classifyError(new Error('Failed to fetch'))).toBe('network');
    });

    it('classifies "timeout" message as network', () => {
      expect(classifyError(new Error('Request timed out after 30000ms'))).toBe('network');
    });

    it('classifies "network request failed" (case insensitive) as network', () => {
      expect(classifyError(new Error('NETWORK REQUEST FAILED'))).toBe('network');
    });
  });

  describe('server errors', () => {
    it('classifies a Supabase-shaped error with .status as server', () => {
      const err = Object.assign(new Error('boom'), { status: 500 });
      expect(classifyError(err)).toBe('server');
    });

    it('classifies a 4xx as server', () => {
      const err = Object.assign(new Error('not found'), { status: 404 });
      expect(classifyError(err)).toBe('server');
    });

    it('classifies an Edge Function error (context.status) as server', () => {
      const err = Object.assign(new Error('edge fail'), { context: { status: 503 } });
      expect(classifyError(err)).toBe('server');
    });
  });

  describe('unknown errors', () => {
    it('classifies null as unknown', () => {
      expect(classifyError(null)).toBe('unknown');
    });

    it('classifies undefined as unknown', () => {
      expect(classifyError(undefined)).toBe('unknown');
    });

    it('classifies a plain object with no recognizable shape as unknown', () => {
      expect(classifyError({ random: 'thing' })).toBe('unknown');
    });

    it('classifies a bare Error with no recognizable message or status as unknown', () => {
      expect(classifyError(new Error('something opaque happened'))).toBe('unknown');
    });
  });

  describe('isNetworkError', () => {
    it('is a true alias for the network branch', () => {
      expect(isNetworkError(new TypeError('fetch failed'))).toBe(true);
      expect(isNetworkError(Object.assign(new Error('boom'), { status: 500 }))).toBe(false);
      expect(isNetworkError(null)).toBe(false);
    });
  });
});
