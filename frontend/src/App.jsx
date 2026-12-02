import { useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import ProductCard from './components/ProductCard'
import Cart from './components/Cart'
import Footer from './components/Footer'
import Orders from './components/Orders'
import { auth, authReady } from './auth'
import { request } from './api'
import { cartCount, nextQuantity } from './cart'

const EMPTY = { items: [], total: 0 }

export default function App() {
  const [products, setProducts] = useState([])
  const [query, setQuery] = useState('')
  const [orders, setOrders] = useState([])
  const [adminOrders, setAdminOrders] = useState([])
  const [manager, setManager] = useState(false)
  const [notice, setNotice] = useState('')
  const [cart, setCart] = useState(EMPTY)
  const [authenticated, setAuthenticated] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    request('/api/products').then(setProducts)
      .catch(e => setError(e.message)).finally(() => setLoading(false))
    authReady.then(ok => {
      setAuthenticated(ok)
      if (ok) {
        const canManage = Boolean(auth.tokenParsed?.realm_access?.roles?.includes('order-manager'))
        setManager(canManage)
        const tasks = [request('/api/cart', {}, true).then(setCart), request('/api/orders', {}, true).then(setOrders)]
        if (canManage) tasks.push(request('/api/orders/admin', {}, true).then(setAdminOrders))
        return Promise.all(tasks)
      }
    }).catch(() => setError('Authentification indisponible. Réessayez après le démarrage de Keycloak.'))
  }, [])

  const login = () => auth.login().catch(e => setError(e.message || 'Connexion indisponible'))
  const logout = () => auth.logout({ redirectUri: window.location.origin }).catch(e => setError(e.message))
  async function setQuantity(id, quantity) {
    if (!authenticated) { await login(); return }
    setBusy(true)
    setError('')
    try {
      await request('/api/cart/' + id, quantity === 0
        ? { method: 'DELETE' }
        : { method: 'PUT', body: JSON.stringify({ quantity }) }, true)
      setCart(await request('/api/cart', {}, true))
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  async function refreshOrders(admin = false) {
    setBusy(true)
    setError('')
    try {
      const data = await request(admin ? '/api/orders/admin' : '/api/orders', {}, true)
      if (admin) setAdminOrders(data)
      else setOrders(data)
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  async function checkout() {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const order = await request('/api/orders', { method: 'POST' }, true)
      setNotice('Commande n°' + order.id + ' confirmée (simulation).')
      setCart(EMPTY)
      setOrders(previous => [order, ...previous])
      const [catalogue, history] = await Promise.all([
        request('/api/products'), request('/api/orders', {}, true)
      ])
      setProducts(catalogue)
      setOrders(history)
      if (manager) setAdminOrders(await request('/api/orders/admin', {}, true))
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  async function changeStatus(id, status) {
    setBusy(true)
    setError('')
    try {
      await request('/api/orders/admin/' + id, { method: 'PATCH', body: JSON.stringify({ status }) }, true)
      const [all, mine] = await Promise.all([
        request('/api/orders/admin', {}, true), request('/api/orders', {}, true)
      ])
      setAdminOrders(all)
      setOrders(mine)
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  const visibleProducts = products.filter(product =>
    [product.name, product.category, product.description ?? ''].some(value =>
      value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())))
  const add = product => setQuantity(product.id,
    nextQuantity(cart.items, product.id))

  return (
    <div className="app">
      <Navbar cartCount={cartCount(cart.items)}
        authenticated={authenticated} onLogin={login} onLogout={logout} manager={manager} />
      <main>
        <section className="hero">
          <p className="eyebrow">LE LIEU DE RÊVE POUR FRISSONNER</p>
          <h1>La Petite Maison de l'Épouvante</h1>
          <p>Produits horrifiques, univers fantastiques et créations Evil Ed.</p>
          <a href="#catalogue" className="button">Découvrir la boutique</a>
        </section>
        {error && <p role="alert" className="empty">{error}</p>}
        {notice && <p className="notice" role="status">{notice}</p>}
        <section id="catalogue" className="catalogue">
          <div className="section-heading">
            <div><p className="eyebrow">BOUTIQUE</p><h2>Nos produits</h2></div>
            <span>{visibleProducts.length} produit(s)</span>
          </div>
          <label htmlFor="search-products">Rechercher un produit</label>
          <input id="search-products" type="search" value={query} onChange={event => setQuery(event.target.value)} />
          <div className="products">
            {visibleProducts.map(product =>
              <ProductCard key={product.id} product={product} onAdd={add} busy={busy} />)}
          </div>
          {loading && <p role="status">Chargement…</p>}
          {!loading && products.length === 0 && <p className="empty">Catalogue vide ou indisponible.</p>}
          {products.length > 0 && visibleProducts.length === 0 && <p>Aucun produit correspondant.</p>}
        </section>
        <Cart cart={cart} authenticated={authenticated} busy={busy} onLogin={login} onQuantity={setQuantity} onCheckout={checkout} />
        <Orders orders={orders} authenticated={authenticated} busy={busy} onRefresh={() => refreshOrders()} />
        {manager && <Orders orders={adminOrders} authenticated={authenticated} manager busy={busy}
          onRefresh={() => refreshOrders(true)} onStatus={changeStatus} />}
      </main>
      <Footer />
    </div>
  )
}
