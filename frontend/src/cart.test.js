import { describe, it, expect } from 'vitest'
import { cartCount, nextQuantity } from './cart'

describe('panier', () => {
  it('counts units, not lines', () => {
    expect(cartCount([{ quantity: 2 }, { quantity: 3 }])).toBe(5)
    expect(cartCount([])).toBe(0)
  })
  it('increments an existing product or starts at one', () => {
    expect(nextQuantity([{ product_id: 1, quantity: 2 }], 1)).toBe(3)
    expect(nextQuantity([], 1)).toBe(1)
  })
})
