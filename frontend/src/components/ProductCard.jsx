import { Link } from '../router'
import { money, productImage } from '../utils'
import { Icon } from './ui'
export default function ProductCard({ product, onAdd, busy, quantity = 0 }) {
  const soldOut = product.stock === 0
  return <article className="product-card">
    <Link to={'/produits/' + product.id} className="product-image" aria-label={'Voir ' + product.name}>
      <img src={productImage(product)} alt={product.name} loading="lazy" width="640" height="480"/>
      <span className={'pill stock ' + (soldOut ? 'muted' : '')}>{soldOut ? 'Épuisé' : product.stock <= 3 ? 'Stock limité' : 'En stock'}</span>
    </Link>
    <div className="product-content">
      <span className="eyebrow">{product.category}</span>
      <h3><Link to={'/produits/' + product.id}>{product.name}</Link></h3>
      <p className="description">{product.description}</p>
      <div className="product-bottom"><strong>{money(product.price)}</strong>
        <button type="button" className="button small" disabled={busy || quantity >= Math.min(product.stock, 99)} onClick={() => onAdd(product)}><Icon name="bag"/> Ajouter<span className="sr-only"> {product.name}</span></button>
      </div>
    </div>
  </article>
}
