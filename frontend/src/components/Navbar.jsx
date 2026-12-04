import { useState } from 'react'
import { Link, useRoute } from '../router'
import { Icon } from './ui'
export default function Navbar({ cartCount, authenticated, sessionLoading, onLogin, onLogout, manager }) {
  const [open, setOpen] = useState(false)
  const { path } = useRoute()
  const links = [{ to: '/', label: 'Accueil' }, { to: '/boutique', label: 'Boutique' }, { to: '/compte/commandes', label: 'Mes commandes' }]
  if (manager) links.push({ to: '/gestion/commandes', label: 'Gestion' })
  return <header className="header">
    <div className="announcement">Objets singuliers · Cinéma fantastique · Collections Evil Ed</div>
    <div className="header-inner container">
      <Link to="/" className="brand" onClick={() => setOpen(false)}><span className="brand-mark"><Icon name="spark"/></span><span>La Petite Maison<small>DE L’ÉPOUVANTE</small></span></Link>
      <button className="mobile-toggle icon-button" aria-label="Menu" aria-expanded={open} aria-controls="primary-nav" onClick={() => setOpen(!open)}><Icon name={open ? 'close' : 'menu'}/></button>
      <nav id="primary-nav" aria-label="Navigation principale" className={open ? 'nav open' : 'nav'}>
        {links.map(link => <Link key={link.to} to={link.to} onClick={() => setOpen(false)} aria-current={path === link.to ? 'page' : undefined}>{link.label}</Link>)}
      </nav>
      <div className="header-actions">
        <Link to="/boutique" aria-label="Rechercher" className="icon-button search-link"><Icon name="search"/></Link>
        <button className="account-button" disabled={sessionLoading} aria-label={authenticated ? 'Déconnexion' : 'Connexion'} onClick={authenticated ? onLogout : onLogin}><Icon name="user"/><span>{authenticated ? 'Déconnexion' : 'Connexion'}</span></button>
        <Link to="/panier" className="bag-link" aria-label={'Panier (' + cartCount + ')'}><Icon name="bag"/><span className="count">{cartCount}</span></Link>
      </div>
    </div>
  </header>
}
