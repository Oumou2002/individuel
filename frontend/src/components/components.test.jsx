// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ProductCard from './ProductCard'
import Cart from './Cart'

afterEach(cleanup)
it('prevents ordering unavailable items', () => {
  const onAdd = vi.fn()
  render(<ProductCard product={{ id: 1, name: 'Rupture', category: 'DVD',
    description: 'Test', price: 10, stock: 0, image_url: null }} onAdd={onAdd} busy={false} />)
  expect(screen.getByText('Épuisé')).toBeTruthy()
  const button = screen.getByRole('button', { name: 'Ajouter' })
  expect(button.disabled).toBe(true)
  fireEvent.click(button)
  expect(onAdd).not.toHaveBeenCalled()
  expect(screen.queryByRole('img')).toBeNull()
})
it('warns when stock changes and limits quantity changes', () => {
  const update = vi.fn()
  const cart = { items: [{ product_id: 1, name: 'Livre', price: 5, quantity: 4, stock: 2 }], total: 20 }
  const view = render(<Cart cart={cart} authenticated busy={false} onQuantity={update} />)
  expect(screen.getByText('Stock modifié : ajustez la quantité.')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Augmenter Livre' }).disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Diminuer Livre' }))
  expect(update).toHaveBeenCalledWith(1, 3)
  view.rerender(<Cart cart={cart} authenticated busy onQuantity={update} />)
  expect(screen.getByRole('button', { name: 'Supprimer' }).disabled).toBe(true)
})
