import { useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import ProductCard from './components/ProductCard'
import Footer from './components/Footer'

const API_URL = 'http://localhost:8000'

export default function App() {
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])

  useEffect(() => {
    fetch(`${API_URL}/api/products`)
      .then(r => r.json())
      .then(setProducts)
      .catch(() => setProducts([]))
  }, [])

  const addToCart = product => setCart(current => [...current, product])

  return (
    <div className="app">
      <Navbar cartCount={cart.length} />
      <main>
        <section className="hero">
          <p className="eyebrow">LE LIEU DE RÊVE POUR FRISSONNER</p>
          <h1>La Petite Maison de l'Épouvante</h1>
          <p>Produits horrifiques, univers fantastiques et créations Evil Ed.</p>
          <a href="#catalogue" className="button">Découvrir la boutique</a>
        </section>

        <section id="catalogue" className="catalogue">
          <div className="section-heading">
            <div><p className="eyebrow">BOUTIQUE</p><h2>Nos produits</h2></div>
            <span>{products.length} produit(s)</span>
          </div>
          <div className="products">
            {products.map(product =>
              <ProductCard key={product.id} product={product} onAdd={addToCart} />
            )}
          </div>
          {products.length === 0 && <p className="empty">Impossible de charger le catalogue.</p>}
        </section>
      </main>
      <Footer />
    </div>
  )
}
