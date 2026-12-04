// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import App from './App'
import { auth, authReady } from './auth'
import { request } from './api'
vi.mock('./auth', () => ({ auth: { login: vi.fn(), logout: vi.fn(), clearToken: vi.fn(), tokenParsed: undefined }, authReady: { then: vi.fn() } }))
vi.mock('./api', () => ({ request: vi.fn() }))
const product = { id: 1, name: 'Figurine L’Orc', description: 'Collector', category: 'Figurines', price: 39.9, stock: 3 }
const second = { id: 2, name: 'Édition culte', description: 'Film', category: 'Blu-ray', price: 24.9, stock: 0 }
const item = { product_id: 1, name: product.name, price: product.price, quantity: 1, stock: 3 }
const order = { id: 7, created_at: '2026-12-02T10:00:00Z', status: 'confirmed', total: 39.9, items: [item] }
const empty = { items: [], total: 0 }
let cart, orders, stock, status, failure
function server(initial = empty) {
  cart = initial; orders = []; stock = 3; status = 'confirmed'; failure = null
  request.mockImplementation(async (path, options = {}) => {
    if (failure === path) { failure = null; throw new Error('Service indisponible') }
    if (path === '/api/products') return [{ ...product, stock }, second]
    if (path === '/api/cart') return cart
    if (path === '/api/cart/1') {
      if (options.method === 'DELETE') cart = empty
      else { const { quantity } = JSON.parse(options.body); cart = { items: [{ ...item, quantity, stock }], total: item.price * quantity } }
      return null
    }
    if (path === '/api/orders' && options.method === 'POST') { orders = [order]; cart = empty; stock -= 1; return order }
    if (path === '/api/orders') return orders.map(o => ({ ...o, status }))
    if (path === '/api/orders/admin') return [{ ...order, status }]
    if (path === '/api/orders/admin/7') { status = JSON.parse(options.body).status; return null }
    throw new Error('Unexpected request: ' + path)
  })
}
function session(ok = true) { authReady.then.mockImplementation(callback => Promise.resolve(ok).then(callback)) }
function start(path = '/') { window.history.replaceState(null, '', path); return render(<App/>) }
function nav(label) { fireEvent.click(within(screen.getByRole('navigation', { name: 'Navigation principale' })).getByRole('link', { name: label })) }
beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  auth.tokenParsed = undefined
  auth.login.mockResolvedValue(undefined); auth.logout.mockResolvedValue(undefined)
  session(); server()
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); window.history.replaceState(null, '', '/') })
describe('navigation, catalogue et filtres', () => {
  it('displays the homepage, categories, and navigation', async () => {
    start()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/L’étrange/)
    expect(await screen.findByRole('button', { name: 'Ajouter Figurine L’Orc' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
    expect(screen.getByRole('button', { name: 'Menu' }).getAttribute('aria-expanded')).toBe('true')
    nav('Boutique')
    expect(window.location.pathname).toBe('/boutique')
    expect(screen.getByRole('button', { name: 'Menu' }).getAttribute('aria-expanded')).toBe('false')
  })
  it('filters by accent-insensitive search, category, price and stock, and resets', async () => {
    start('/boutique')
    await screen.findByRole('button', { name: 'Ajouter Figurine L’Orc' })
    fireEvent.change(screen.getByLabelText('Rechercher un produit'), { target: { value: 'edition' } })
    expect(screen.queryByRole('button', { name: 'Ajouter Figurine L’Orc' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Ajouter Édition culte' }).disabled).toBe(true)
    fireEvent.click(screen.getByLabelText('En stock uniquement'))
    expect(screen.getByText('Aucun produit correspondant.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }))
    fireEvent.change(screen.getByLabelText('Catégorie'), { target: { value: 'Figurines' } })
    fireEvent.change(screen.getByLabelText('Prix maximum (€)'), { target: { value: '20' } })
    expect(screen.getByText('Aucun produit correspondant.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }))
    fireEvent.change(screen.getByLabelText('Trier'), { target: { value: 'price-asc' } })
    expect(screen.getAllByRole('article')[0].textContent).toContain('Édition culte')
  })
  it('supports direct category and product URLs and invalid routes', async () => {
    const view = start('/boutique/Figurines')
    await screen.findByRole('button', { name: 'Ajouter Figurine L’Orc' })
    expect(screen.queryByRole('button', { name: 'Ajouter Édition culte' })).toBeNull()
    fireEvent.click(screen.getByRole('link', { name: 'Voir Figurine L’Orc' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(product.name)
    fireEvent.change(screen.getByLabelText('Quantité'), { target: { value: '4' } })
    expect(screen.getByRole('button', { name: 'Ajouter au panier' }).disabled).toBe(true)
    view.unmount()
    const invalid = start('/produits/999')
    expect(await screen.findByText('Produit indisponible')).toBeTruthy()
    invalid.unmount(); start('/inconnu')
    expect(screen.getByText('Page introuvable')).toBeTruthy()
  })
  it('handles catalogue outage and retry', async () => {
    failure = '/api/products'; start('/boutique')
    expect(await screen.findByText('Catalogue indisponible')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(await screen.findByRole('button', { name: 'Ajouter Figurine L’Orc' })).toBeTruthy()
  })
})
describe('panier, commande et session', () => {
  it('adds, edits and removes a persisted cart', async () => {
    start('/boutique')
    const add = await screen.findByRole('button', { name: 'Ajouter Figurine L’Orc' })
    await waitFor(() => expect(add.disabled).toBe(false))
    fireEvent.click(add)
    const preview = await screen.findByRole('link', { name: 'Voir le panier' })
    fireEvent.click(preview)
    expect(await screen.findByRole('heading', { name: product.name })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Augmenter ' + product.name }))
    await waitFor(() => expect(cart.items[0].quantity).toBe(2))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Diminuer ' + product.name }).disabled).toBe(false))
    fireEvent.click(screen.getByRole('button', { name: 'Diminuer ' + product.name }))
    await waitFor(() => expect(cart.items[0].quantity).toBe(1))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Supprimer ' + product.name }).disabled).toBe(false))
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer ' + product.name }))
    expect(await screen.findByText('Votre panier est vide.')).toBeTruthy()
  })
  it('validates checkout and reads history', async () => {
    server({ items: [item], total: 39.9 }); start('/panier')
    fireEvent.click(await screen.findByRole('button', { name: 'Continuer vers la commande' }))
    fireEvent.click(screen.getByRole('button', { name: 'Valider la commande (simulation)' }))
    expect(await screen.findByRole('heading', { name: 'Merci pour votre commande !' })).toBeTruthy()
    expect(window.location.pathname).toBe('/confirmation/7')
    expect(cart.items).toHaveLength(0)
    nav('Mes commandes')
    expect(await screen.findByRole('heading', { name: 'Commande n°7' })).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Statut'), { target: { value: 'delivered' } })
    expect(screen.getByText('Aucun résultat')).toBeTruthy()
  })
  it('keeps the cart on a checkout error', async () => {
    server({ items: [item], total: 39.9 }); failure = '/api/orders'; start('/commande')
    fireEvent.click(await screen.findByRole('button', { name: 'Valider la commande (simulation)' }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(cart.items).toHaveLength(1)
    expect(window.location.pathname).toBe('/commande')
  })
  it('requires login and handles expired sessions', async () => {
    session(false); const view = start('/boutique')
    const add = await screen.findByRole('button', { name: 'Ajouter Figurine L’Orc' })
    await waitFor(() => expect(add.disabled).toBe(false))
    fireEvent.click(add); expect(auth.login).toHaveBeenCalled()
    view.unmount(); session(true); start('/panier')
    expect(await screen.findByText('Votre panier est vide.')).toBeTruthy()
    fireEvent(window, new Event('shop:session-expired'))
    expect(await screen.findByText('Connectez-vous pour accéder à cette page.')).toBeTruthy()
    expect(auth.clearToken).toHaveBeenCalled()
  })
  it('shows an explicit session initialization error and allows retry by login', async () => {
    authReady.then.mockImplementation(() => Promise.reject(new Error('offline')))
    start('/panier')
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('Authentification indisponible'))
    fireEvent.click(screen.getAllByRole('button', { name: 'Connexion' })[0])
    expect(auth.login).toHaveBeenCalled()
  })
  it('logs out from the header', async () => {
    start(); fireEvent.click(await screen.findByRole('button', { name: 'Déconnexion' }))
    expect(auth.logout).toHaveBeenCalledWith({ redirectUri: window.location.origin })
  })
})
describe('gestionnaire', () => {
  it('restricts admin to managers', async () => {
    start('/gestion/commandes')
    expect(await screen.findByText('Accès réservé')).toBeTruthy()
    expect(request).not.toHaveBeenCalledWith('/api/orders/admin', {}, true)
  })
  it('shows and advances orders with the manager role', async () => {
    auth.tokenParsed = { realm_access: { roles: ['order-manager'] } }
    start('/gestion/commandes')
    const advance = await screen.findByRole('button', { name: 'Passer à : En préparation' })
    fireEvent.click(advance)
    expect(await screen.findByRole('button', { name: 'Passer à : Expédiée' })).toBeTruthy()
    expect(request).toHaveBeenCalledWith('/api/orders/admin/7', { method: 'PATCH', body: '{"status":"preparing"}' }, true)
    fireEvent.click(screen.getByRole('button', { name: 'Actualiser la gestion' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Actualiser la gestion' }).disabled).toBe(false))
  })
})
