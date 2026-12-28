import { jest } from '@jest/globals';
import { andThenAsync, failure, success } from './result';

describe('Result helpers', () => {
  it('creates success and failure results', () => {
    expect(success(42)).toEqual({ ok: true, value: 42 });
    expect(failure('problem')).toEqual({ ok: false, error: 'problem' });
  });

  it('continues the async operation for a success result', async () => {
    const result = await andThenAsync(success(4), async (value) => success(value * 2));
    expect(result).toEqual({ ok: true, value: 8 });
  });

  it('passes a failure through without running the next operation', async () => {
    const next = jest.fn(async (value: number) => success(value * 2));
    const result = await andThenAsync(failure('stop'), next);
    expect(result).toEqual({ ok: false, error: 'stop' });
    expect(next).not.toHaveBeenCalled();
  });
});
