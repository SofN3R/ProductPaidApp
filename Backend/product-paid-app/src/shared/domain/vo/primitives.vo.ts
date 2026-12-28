export class UUID {
  constructor(readonly value: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) throw new Error('Invalid UUID');
  }
}

export class MoneyCop {
  constructor(readonly value: number) {
    if (!Number.isSafeInteger(value) || value < 0) throw new Error('Amount must be a non-negative safe integer');
  }
}
