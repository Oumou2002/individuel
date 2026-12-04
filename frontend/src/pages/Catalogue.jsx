import { useState } from 'react'
import { Link } from '../router'
import ProductCard from '../components/ProductCard'
import { ButtonLink, Empty, Icon, Loading, PageTitle } from '../components/ui'
import { categories, filterProducts, money, productImage } from '../utils'

export function ProductGrid({ shop, products }) {
  return <div className="products">{products.map(product => <ProductCard key={product.id} product={product}
    quantity={shop.cart.items.find(i => i.product_id === product.id)?.quantity || 0}
    onAdd={shop.add} busy={Boolean(shop.pending) || shop.session === 'loading' || (shop.session === 'authenticated' && shop.cartState !== 'ready')}/>)}</div>
}
export function Home({ shop }) {
  return <div className="container home">
    <section className="hero"><div className="hero-copy"><p className="eyebrow">LE CABINET DES CURIOSITÉS</p><h1>L’étrange a trouvé<br/>sa maison.</h1><p>Explorez des univers singuliers, des figurines à collectionner aux films cultes et aux jeux fantastiques.</p><ButtonLink to="/boutique">Explorer la boutique <Icon name="arrow"/></ButtonLink><p className="hero-note">Une sélection pour les passionnés d’imaginaire.</p></div><img src="/images/collection.svg" width="760" height="580" alt="Illustration d’un cabinet de curiosités fantastiques" fetchPriority="high"/></section>
    <section className="section"><div className="section-heading"><div><p className="eyebrow">NOS UNIVERS</p><h2>À chacun sa collection</h2></div><Link to="/boutique">Tout explorer <Icon name="arrow"/></Link></div>
      <div className="category-grid">{categories.map(c => <Link key={c.name} to={'/boutique/' + encodeURIComponent(c.name)} className="category-card"><img src={c.image} alt="" width="640" height="480" loading="lazy"/><div><h3>{c.name}</h3><p>{c.description}</p></div><Icon name="arrow"/></Link>)}</div>
    </section>
    <section className="section"><div className="section-heading"><div><p className="eyebrow">LA SÉLECTION</p><h2>Objets à découvrir</h2></div><Link to="/boutique">Voir la boutique <Icon name="arrow"/></Link></div>
      {shop.catalogueState === 'loading' ? <Loading/> : shop.catalogueState === 'error' ? <button onClick={shop.loadProducts}>Réessayer</button> : <ProductGrid shop={shop} products={shop.products.slice(0, 4)}/>}
    </section><div className="info-strip"><Icon name="spark"/><span>Collections singulières</span><Icon name="bag"/><span>Panier sauvegardé</span><Icon name="check"/><span>Commande simulée et sécurisée</span></div>
  </div>
}
export function ShopPage({ shop, initialCategory = '' }) {
  const [filters, setFilters] = useState({ query: '', category: initialCategory, sort: 'default', inStock: false, maxPrice: '' })
  const set = (key, value) => setFilters(old => ({ ...old, [key]: value }))
  const products = filterProducts(shop.products, filters)
  return <div className="container page"><PageTitle eyebrow="LE CATALOGUE" title="La boutique">Trouvez votre prochaine curiosité.</PageTitle>
    <div className="shop-layout"><aside className="filters"><h2>Filtres</h2>
      <label htmlFor="category">Catégorie</label><select id="category" value={filters.category} onChange={e => set('category', e.target.value)}><option value="">Toutes</option>{[...new Set(shop.products.map(p => p.category))].map(c => <option key={c}>{c}</option>)}</select>
      <label htmlFor="max-price">Prix maximum (€)</label><input id="max-price" type="number" min="0" value={filters.maxPrice} onChange={e => set('maxPrice', e.target.value)}/>
      <label className="check-label"><input type="checkbox" checked={filters.inStock} onChange={e => set('inStock', e.target.checked)}/> En stock uniquement</label>
      <button className="secondary" onClick={() => setFilters({ query: '', category: '', sort: 'default', inStock: false, maxPrice: '' })}>Réinitialiser</button>
    </aside><section aria-label="Résultats du catalogue"><div className="toolbar"><div className="search-field"><label htmlFor="search-products" className="sr-only">Rechercher un produit</label><Icon name="search"/><input id="search-products" type="search" placeholder="Rechercher un produit…" value={filters.query} onChange={e => set('query', e.target.value)}/></div>
      <label className="sort">Trier<select value={filters.sort} onChange={e => set('sort', e.target.value)}><option value="default">Sélection</option><option value="price-asc">Prix croissant</option><option value="price-desc">Prix décroissant</option><option value="name">Nom A–Z</option></select></label></div>
      {shop.catalogueState === 'loading' ? <Loading/> : shop.catalogueState === 'error' ? <Empty title="Catalogue indisponible" action={<button onClick={shop.loadProducts}>Réessayer</button>}>Impossible de charger les produits.</Empty> : <><p className="result-count" role="status">{products.length} produit(s)</p>{products.length ? <ProductGrid shop={shop} products={products}/> : <Empty title="Aucun produit correspondant.">Essayez une autre recherche ou modifiez les filtres.</Empty>}</>}
    </section></div></div>
}
export function ProductPage({ shop, id }) {
  const [quantity, setQuantity] = useState(1)
  if (shop.catalogueState === 'loading') return <Loading/>
  const product = shop.products.find(p => String(p.id) === id)
  if (!product) return <Empty title="Produit indisponible" action={<ButtonLink to="/boutique">Retour à la boutique</ButtonLink>}>Ce produit n’est pas disponible.</Empty>
  const inCart = shop.cart.items.find(i => i.product_id === product.id)?.quantity || 0
  const remaining = Math.max(0, Math.min(99, product.stock) - inCart)
  return <div className="container page"><Link to="/boutique" className="breadcrumb">Boutique / {product.category}</Link><div className="product-detail"><img src={productImage(product)} alt={product.name} width="640" height="480"/><div><p className="eyebrow">{product.category}</p><h1>{product.name}</h1><p className="price">{money(product.price)}</p><p>{product.description}</p><p className="pill">{product.stock > 0 ? product.stock + ' en stock' : 'Épuisé'}</p><label htmlFor="quantity">Quantité</label><input id="quantity" type="number" min="1" max={Math.max(1, remaining)} value={quantity} onChange={e => setQuantity(Number(e.target.value))}/><button disabled={remaining === 0 || !Number.isInteger(quantity) || quantity < 1 || quantity > remaining || Boolean(shop.pending) || shop.session === 'loading' || (shop.session === 'authenticated' && shop.cartState !== 'ready')} onClick={() => shop.add(product, quantity)}>Ajouter au panier <Icon name="bag"/></button><p className="muted-text">Commande de démonstration, aucun paiement réel.</p></div></div></div>
}
