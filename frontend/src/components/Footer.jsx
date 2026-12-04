import { Link } from '../router'
import { Icon } from './ui'
export default function Footer() {
  return <footer className="footer"><div className="container footer-grid">
    <div><div className="brand"><span className="brand-mark"><Icon name="spark"/></span><span>La Petite Maison<small>DE L’ÉPOUVANTE</small></span></div><p>Une boutique pour les amateurs de l’étrange et les collectionneurs curieux.</p></div>
    <div><h2>Explorer</h2><Link to="/boutique">Tous les produits</Link><Link to="/panier">Mon panier</Link><Link to="/compte/commandes">Mes commandes</Link></div>
    <div><h2>À propos</h2><p>Projet de démonstration. Commandes simulées, sans paiement ni livraison réelle.</p></div>
  </div><div className="container copyright">© 2026 La Petite Maison de l'Épouvante — POC V1.3</div></footer>
}
