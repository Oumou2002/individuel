import { useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import ProductCard from './components/ProductCard'
import Cart from './components/Cart'
import Footer from './components/Footer'
import { auth, authReady } from './auth'
import { request } from './api'

const EMPTY = { items: [], total: 0 }

export default function App() {
  const [products, setProducts] = useState([])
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
      if (ok) return request('/api/cart', {}, true).then(setCart)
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
  const add = product => setQuantity(product.id,
    (cart.items.find(item => item.product_id === product.id)?.quantity || 0) + 1)

  return (
    <div className="app">
      <Navbar cartCount={cart.items.reduce((sum, item) => sum + item.quantity, 0)}
        authenticated={authenticated} onLogin={login} onLogout={logout} />
      <main>
        <section className="hero">
          <p className="eyebrow">LE LIEU DE RÊVE POUR FRISSONNER</p>
          <h1>La Petite Maison de l'Épouvante</h1>
          <p>Produits horrifiques, univers fantastiques et créations Evil Ed.</p>
          <a href="#catalogue" className="button">Découvrir la boutique</a>
        </section>
        {error && <p role="alert" className="empty">{error}</p>}
        <section id="catalogue" className="catalogue">
          <div className="section-heading">
            <div><p className="eyebrow">BOUTIQUE</p><h2>Nos produits</h2></div>
            <span>{products.length} produit(s)</span>
          </div>
          <div className="products">
            {products.map(product =>
              <ProductCard key={product.id} product={product} onAdd={add} busy={busy} />)}
          </div>
          {loading && <p role="status">Chargement…</p>}
          {!loading && products.length === 0 && <p className="empty">Catalogue vide ou indisponible.</p>}
        </section>
        <Cart cart={cart} authenticated={authenticated} busy={busy} onLogin={login} onQuantity={setQuantity} />
      </main>
      <Footer />
    </div>
  )
}
