import { describe, expect, it } from 'vitest';
import { ApiContractError, ApiError } from '@/shared/api/errors';
import { shouldRetry } from './queryClient';

describe('shouldRetry', () => {
  it('retries transient failures at most twice', () => {
    const transient = [
      new ApiError(0, 'network', 'offline'),
      new ApiError(0, 'timeout', 'slow'),
      new ApiError(503, 'server', 'down'),
    ];
    for (const error of transient) {
      expect(shouldRetry(0, error)).toBe(true);
      expect(shouldRetry(1, error)).toBe(true);
      expect(shouldRetry(2, error)).toBe(false);
    }
  });

  it('never retries client errors or contract violations', () => {
    expect(shouldRetry(0, new ApiError(401, 'unauthorized', 'no'))).toBe(false);
    expect(shouldRetry(0, new ApiError(422, 'validation', 'no'))).toBe(false);
    expect(shouldRetry(0, new ApiContractError('/x', 'bad shape'))).toBe(false);
  });
});
