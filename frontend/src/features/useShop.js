import { useEffect, useRef, useState } from 'react'
import { auth, authReady } from '../auth'
import { request } from '../api'

const EMPTY = { items: [], total: 0 }
const errorText = error => error.name === 'AbortError' ? 'Le service met trop de temps à répondre.' : error.message

export function useShop() {
  const [products, setProducts] = useState([])
  const [catalogueState, setCatalogueState] = useState('loading')
  const [session, setSession] = useState('loading')
  const [manager, setManager] = useState(false)
  const [cart, setCart] = useState(EMPTY)
  const [cartState, setCartState] = useState('idle')
  const [orders, setOrders] = useState([])
  const [adminOrders, setAdminOrders] = useState([])
  const [orderState, setOrderState] = useState('idle')
  const [adminState, setAdminState] = useState('idle')
  const [pending, setPending] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const lock = useRef(false)

  async function loadProducts() {
    setCatalogueState('loading')
    try { setProducts(await request('/api/products')); setCatalogueState('ready') }
    catch (e) { setCatalogueState('error'); setError(errorText(e)) }
  }
  async function loadCart() {
    setCartState('loading')
    try { setCart(await request('/api/cart', {}, true)); setCartState('ready'); return true }
    catch (e) { setCartState('error'); setError(errorText(e)); return false }
  }
  async function loadOrders(admin = false) {
    const update = admin ? setAdminOrders : setOrders
    const state = admin ? setAdminState : setOrderState
    state('loading')
    try { update(await request(admin ? '/api/orders/admin' : '/api/orders', {}, true)); state('ready') }
    catch (e) { state('error'); setError(errorText(e)) }
  }
  useEffect(() => {
    let active = true
    void loadProducts()
    authReady.then(ok => {
      if (!active) return
      setSession(ok ? 'authenticated' : 'guest')
      if (ok) {
        setManager(Boolean(auth.tokenParsed?.realm_access?.roles?.includes('order-manager')))
        return loadCart()
      }
      return undefined
    }).catch(() => { if (active) { setSession('error'); setError('Authentification indisponible. Réessayez.') } })
    function expire() {
      auth.clearToken?.()
      setSession('guest'); setManager(false); setCart(EMPTY); setOrders([]); setAdminOrders([])
      setCartState('idle'); setOrderState('idle'); setAdminState('idle'); setNotice('')
      setError('Votre session a expiré. Reconnectez-vous.')
    }
    window.addEventListener('shop:session-expired', expire)
    return () => { active = false; window.removeEventListener('shop:session-expired', expire) }
  }, [])

  const login = () => auth.login().catch(e => setError(errorText(e)))
  const logout = () => auth.logout({ redirectUri: window.location.origin }).catch(e => setError(errorText(e)))
  async function mutate(kind, action) {
    if (lock.current) return
    lock.current = true
    setPending(kind); setError(''); setNotice('')
    try { return await action() }
    catch (e) { setError(errorText(e)) }
    finally { lock.current = false; setPending('') }
  }
  function changeQuantity(id, quantity, message = '') {
    if (session !== 'authenticated') return login()
    return mutate('cart', async () => {
      await request('/api/cart/' + id, quantity === 0
        ? { method: 'DELETE' }
        : { method: 'PUT', body: JSON.stringify({ quantity }) }, true)
      const refreshed = await loadCart()
      if (message && refreshed) setNotice(message)
    })
  }
  function add(product, quantity = 1) {
    const existing = cart.items.find(item => item.product_id === product.id)?.quantity || 0
    return changeQuantity(product.id, existing + quantity, product.name + ' ajouté au panier.')
  }
  function checkout(onSuccess) {
    return mutate('checkout', async () => {
      const order = await request('/api/orders', { method: 'POST' }, true)
      setCart(EMPTY); setOrders(previous => [order, ...previous]); setOrderState('idle')
      setNotice('Commande n°' + order.id + ' confirmée (simulation).')
      onSuccess(order)
      await loadProducts()
    })
  }
  function changeStatus(id, status) {
    return mutate('admin', async () => {
      await request('/api/orders/admin/' + id, { method: 'PATCH', body: JSON.stringify({ status }) }, true)
      await loadOrders(true)
      setOrderState('idle')
      setNotice('Statut de la commande mis à jour.')
    })
  }
  return { products, catalogueState, session, manager, cart, cartState, orders, adminOrders, orderState, adminState,
    pending, notice, error, login, logout, loadProducts, loadCart, loadOrders, add, changeQuantity, checkout, changeStatus,
    dismiss: () => { setNotice(''); setError('') } }
}
