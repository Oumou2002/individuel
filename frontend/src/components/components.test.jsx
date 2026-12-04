// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Router } from '../router'
import ProductCard from './ProductCard'
import Cart from './Cart'
import { Tracking } from './Orders'
import { filterProducts, money, normalize, productImage } from '../utils'
beforeEach(() => vi.spyOn(window, 'scrollTo').mockImplementation(() => {}))
afterEach(() => { cleanup(); vi.restoreAllMocks() })
const product = { id: 1, name: 'Livre', category: 'Jeux', description: 'Étrange', price: 10, stock: 2 }
it('blocks exhausted or maximum cart quantity', () => {
  const onAdd = vi.fn()
  const view = render(<Router><ProductCard product={{ ...product, stock: 0 }} onAdd={onAdd}/></Router>)
  const button = screen.getByRole('button', { name: 'Ajouter Livre' })
  expect(button.disabled).toBe(true); fireEvent.click(button); expect(onAdd).not.toHaveBeenCalled()
  view.rerender(<Router><ProductCard product={product} quantity={2} onAdd={onAdd}/></Router>)
  expect(button.disabled).toBe(true)
  view.rerender(<Router><ProductCard product={product} quantity={1} onAdd={onAdd}/></Router>)
  fireEvent.click(button); expect(onAdd).toHaveBeenCalledWith(product)
})
it('prevents checkout when stock changes', () => {
  const changeQuantity = vi.fn()
  const shop = { session: 'authenticated', cartState: 'ready', pending: '', products: [product], cart: { items: [{ product_id: 1, name: 'Livre', price: 10, quantity: 3, stock: 2 }], total: 30 }, changeQuantity }
  render(<Router><Cart shop={shop}/></Router>)
  expect(screen.getByRole('alert').textContent).toContain('Stock modifié')
  expect(screen.getByRole('button', { name: 'Continuer vers la commande' }).disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Diminuer Livre' }))
  expect(changeQuantity).toHaveBeenCalledWith(1, 2)
})
it('marks current status and formats currency and local imagery', () => {
  render(<Tracking status="shipped"/>)
  expect(screen.getByText('Expédiée').getAttribute('aria-current')).toBe('step')
  expect(normalize('Étrange')).toBe('etrange')
  expect(money(39.9)).toContain('39,90')
  expect(productImage(product)).toBe('/images/jeux.svg')
  expect(productImage({ category: 'Other' })).toBe('/images/collection.svg')
  const products = [product, { ...product, id: 2, price: 20, name: 'A' }]
  expect(filterProducts(products, { sort: 'price-desc' })[0].id).toBe(2)
  expect(filterProducts(products, { sort: 'name' })[0].id).toBe(2)
})
