import { caretAfterFormat } from './caretAfterFormat.ts'

describe('caretAfterFormat', () => {
  it('stays at the end while typing', () => {
    expect(caretAfterFormat('42424', 5, '4242 4')).toBe(6)
  })

  it('stays next to the edited digit in the middle', () => {
    expect(caretAfterFormat('4292 4242', 3, '4292 4242')).toBe(3)
    expect(caretAfterFormat('42429 424', 5, '4242 9424')).toBe(6)
  })
})
