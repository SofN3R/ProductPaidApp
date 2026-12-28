import { MoneyCop, UUID } from './primitives.vo';

describe('UUID', () => {
  it('accepts a valid UUID', () => {
    expect(new UUID('6c73c8ad-f87e-4bb1-9996-753b589cbb72').value).toBe(
      '6c73c8ad-f87e-4bb1-9996-753b589cbb72',
    );
  });

  it.each(['not-a-uuid', '', '00000000-0000-0000-0000-000000000000'])(
    'rejects invalid UUID %s',
    (value) => expect(() => new UUID(value)).toThrow('Invalid UUID'),
  );
});

describe('MoneyCop', () => {
  it('accepts a non-negative safe integer amount', () => {
    expect(new MoneyCop(5000).value).toBe(5000);
  });

  it.each([-1, 1.5, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid amount %s',
    (value) => expect(() => new MoneyCop(value)).toThrow(
      'Amount must be a non-negative safe integer',
    ),
  );
});
