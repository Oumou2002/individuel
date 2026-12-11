import { Router, useRoute, Link } from './router'
import { useShop } from './features/useShop'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Cart from './components/Cart'
import Orders from './components/Orders'
import { Home, ShopPage, ProductPage } from './pages/Catalogue'
import { ButtonLink, Empty, Icon } from './components/ui'
import { cartCount } from './cart'
import { categories } from './utils'
import { Component } from 'react'

function Screen({ shop }) {
  const { path } = useRoute()
  if (path === '/') return <Home shop={shop}/>
  if (path === '/boutique') return <ShopPage shop={shop}/>
  if (path.startsWith('/boutique/')) {
    const category = [...categories.map(c => c.name), ...shop.products.map(p => p.category)].find(c => encodeURIComponent(c) === path.slice(10)) || ''
    return <ShopPage key={path} shop={shop} initialCategory={category}/>
  }
  if (/^\/produits\/\d+$/.test(path)) return <ProductPage key={path} id={path.split('/').at(-1)} shop={shop}/>
  if (path === '/panier') return <Cart shop={shop}/>
  if (path === '/commande') return <Cart shop={shop} checkout/>
  if (path === '/compte' || path === '/compte/commandes') return <Orders shop={shop}/>
  if (path === '/gestion/commandes') return <Orders key="admin" shop={shop} manager/>
  if (/^\/confirmation\/\d+$/.test(path)) return <Orders key={path} shop={shop} confirmationId={path.split('/').at(-1)}/>
  return <Empty title="Page introuvable" action={<ButtonLink to="/">Retour à l’accueil</ButtonLink>}>Cette page n’existe pas.</Empty>
}
function Store() {
  const shop = useShop()
  return <><a className="skip-link" href="#main-content">Aller au contenu</a>
    <Navbar cartCount={cartCount(shop.cart.items)} authenticated={shop.session === 'authenticated'} sessionLoading={shop.session === 'loading'} onLogin={shop.login} onLogout={shop.logout} manager={shop.manager}/>
    {(shop.error || shop.notice) && <div className="feedback container"><div className={'message ' + (shop.error ? 'error' : 'success')} role={shop.error ? 'alert' : 'status'}><span>{shop.error || shop.notice}</span>{!shop.error && shop.notice.includes('ajouté au panier') && <Link to="/panier">Voir le panier</Link>}<button className="icon-button" aria-label="Fermer le message" onClick={shop.dismiss}><Icon name="close"/></button></div></div>}
    <main id="main-content" tabIndex={-1}><Screen shop={shop}/></main><Footer/></>
}
class AppErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return <div className="container page"><h1>Une erreur inattendue</h1><p>Rechargez la page pour retrouver votre boutique.</p><button onClick={() => window.location.reload()}>Recharger</button></div>
    return this.props.children
  }
}
export default function App() { return <AppErrorBoundary><Router><Store/></Router></AppErrorBoundary> }
