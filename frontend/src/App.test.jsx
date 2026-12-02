// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from './App'
import { auth, authReady } from './auth'
import { request } from './api'

vi.mock('./auth', () => ({
  auth: { login: vi.fn(), logout: vi.fn() },
  authReady: { then: vi.fn() }
}))
vi.mock('./api', () => ({ request: vi.fn() }))

const product = { id: 1, name: 'Figurine', description: 'Collector', category: 'Figurines',
  price: 19.9, stock: 3, image_url: '/figure.png' }
const empty = { items: [], total: 0 }
const item = { product_id: 1, name: product.name, price: product.price, quantity: 1, stock: 3 }
const cart = { items: [item], total: 19.9 }

function session(ok = true) {
  authReady.then.mockImplementation(callback => Promise.resolve(ok).then(callback))
}
function server(initial = empty) {
  let current = initial
  request.mockImplementation(async (path, options = {}) => {
    if (path === '/api/products') return [product]
    if (path === '/api/cart') return current
    if (path === '/api/orders') return []
    if (path === '/api/cart/1') {
      if (options.method === 'DELETE') current = empty
      else {
        const { quantity } = JSON.parse(options.body)
        current = { items: [{ ...item, quantity }], total: item.price * quantity }
      }
      return null
    }
    throw new Error('Unexpected request')
  })
}

beforeEach(() => {
  vi.resetAllMocks()
  session()
  server()
  auth.tokenParsed = undefined
  auth.login.mockResolvedValue(undefined)
  auth.logout.mockResolvedValue(undefined)
})
afterEach(cleanup)

describe('catalogue et panier', () => {
  it('loads the catalogue and persists add, increase, decrease and removal through the API', async () => {
    render(<App />)
    await screen.findByText('Votre panier est vide.')
    fireEvent.click(await screen.findByRole('button', { name: 'Ajouter' }))
    await screen.findByText('Total indicatif : 19.90 €')
    expect(request).toHaveBeenCalledWith('/api/cart/1', { method: 'PUT', body: '{"quantity":1}' }, true)
    fireEvent.click(screen.getByRole('button', { name: 'Augmenter Figurine' }))
    await screen.findByText('Total indicatif : 39.80 €')
    fireEvent.click(screen.getByRole('button', { name: 'Diminuer Figurine' }))
    await screen.findByText('Total indicatif : 19.90 €')
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }))
    await screen.findByText('Votre panier est vide.')
    expect(request).toHaveBeenCalledWith('/api/cart/1', { method: 'DELETE' }, true)
  })
  it('loads the existing cart after sign in and offers logout', async () => {
    server(cart)
    render(<App />)
    await screen.findByText('Total indicatif : 19.90 €')
    expect(screen.getByText('Panier (1)')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Déconnexion' }))
    expect(auth.logout).toHaveBeenCalledWith({ redirectUri: window.location.origin })
  })
  it('asks visitors to sign in before adding or accessing the cart', async () => {
    session(false)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Ajouter' }))
    await waitFor(() => expect(auth.login).toHaveBeenCalledTimes(1))
    fireEvent.click(screen.getByRole('button', { name: 'Connexion' }))
    fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(auth.login).toHaveBeenCalledTimes(3)
    expect(request).not.toHaveBeenCalledWith('/api/cart', {}, true)
  })
  it('displays the catalogue error and empty state', async () => {
    request.mockRejectedValue(new Error('Serveur indisponible'))
    session(false)
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Serveur indisponible')
    expect(await screen.findByText('Catalogue vide ou indisponible.')).toBeTruthy()
  })
  it('displays a failed identity-provider initialization', async () => {
    authReady.then.mockImplementation(() => Promise.reject(new Error('offline')))
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveProperty('textContent',
      'Authentification indisponible. Réessayez après le démarrage de Keycloak.')
  })
  it('handles server refusal when changing the quantity', async () => {
    server(cart)
    render(<App />)
    await screen.findByText('Total indicatif : 19.90 €')
    request.mockRejectedValueOnce(new Error('Stock insuffisant'))
    fireEvent.click(screen.getByRole('button', { name: 'Augmenter Figurine' }))
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Stock insuffisant')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Augmenter Figurine' }).disabled).toBe(false))
  })
  it('reports login and logout failures', async () => {
    session(false)
    auth.login.mockRejectedValueOnce(new Error('Connexion refusée'))
    const view = render(<App />)
    await screen.findByRole('button', { name: 'Ajouter' })
    fireEvent.click(screen.getByRole('button', { name: 'Connexion' }))
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Connexion refusée')
    view.unmount()
    session(true)
    auth.logout.mockRejectedValueOnce(new Error('Déconnexion refusée'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Déconnexion' }))
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Déconnexion refusée')
  })
})

describe('commandes', () => {
  const order = { id: 7, created_at: '2026-12-02T10:00:00Z', status: 'confirmed', total: 19.9, items: [item] }
  it('filters catalogue by search', async () => {
    render(<App />)
    await screen.findByRole('button', { name: 'Ajouter' })
    fireEvent.change(screen.getByLabelText('Rechercher un produit'), { target: { value: 'absent' } })
    expect(screen.getByText('Aucun produit correspondant.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Rechercher un produit'), { target: { value: 'figurine' } })
    expect(screen.getByRole('button', { name: 'Ajouter' })).toBeTruthy()
  })
  it('checks out and refreshes the order history and catalogue', async () => {
    let checkedOut = false
    request.mockImplementation(async (path, options = {}) => {
      if (path === '/api/products') return [{ ...product, stock: checkedOut ? 2 : 3 }]
      if (path === '/api/cart') return cart
      if (path === '/api/orders' && options.method === 'POST') { checkedOut = true; return order }
      if (path === '/api/orders') return checkedOut ? [order] : []
      throw new Error('unexpected')
    })
    render(<App />)
    await screen.findByText('Total indicatif : 19.90 €')
    fireEvent.click(screen.getByRole('button', { name: 'Valider la commande (simulation)' }))
    await screen.findByText('Commande n°7 confirmée (simulation).')
    expect(await screen.findByText('Commande n°7')).toBeTruthy()
    expect(screen.getByText('Votre panier est vide.')).toBeTruthy()
    expect(request).toHaveBeenCalledWith('/api/orders', { method: 'POST' }, true)
    fireEvent.click(screen.getByRole('button', { name: 'Actualiser mes commandes' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Actualiser mes commandes' }).disabled).toBe(false))
    request.mockRejectedValueOnce(new Error('Historique indisponible'))
    fireEvent.click(screen.getByRole('button', { name: 'Actualiser mes commandes' }))
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Historique indisponible')
  })
  it('keeps the cart if checkout is refused', async () => {
    server(cart)
    render(<App />)
    await screen.findByText('Total indicatif : 19.90 €')
    request.mockRejectedValueOnce(new Error('Stock insuffisant'))
    fireEvent.click(screen.getByRole('button', { name: 'Valider la commande (simulation)' }))
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Stock insuffisant')
    expect(screen.getByText('Total indicatif : 19.90 €')).toBeTruthy()
  })
  it('lets a manager advance statuses and refresh both lists', async () => {
    auth.tokenParsed = { realm_access: { roles: ['order-manager'] } }
    let status = 'confirmed'
    request.mockImplementation(async (path, options = {}) => {
      if (path === '/api/products') return [product]
      if (path === '/api/cart') return empty
      if (path === '/api/orders') return []
      if (path === '/api/orders/admin') return [{ ...order, status }]
      if (path === '/api/orders/admin/7') { status = JSON.parse(options.body).status; return null }
      throw new Error('unexpected')
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Passer à : En préparation' }))
    expect(await screen.findByRole('button', { name: 'Passer à : Expédiée' })).toBeTruthy()
    expect(request).toHaveBeenCalledWith('/api/orders/admin/7', { method: 'PATCH', body: '{"status":"preparing"}' }, true)
    fireEvent.click(screen.getByRole('button', { name: 'Actualiser la gestion' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Actualiser la gestion' }).disabled).toBe(false))
    request.mockRejectedValueOnce(new Error('Transition interdite'))
    fireEvent.click(screen.getByRole('button', { name: 'Passer à : Expédiée' }))
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Transition interdite')
  })
})
