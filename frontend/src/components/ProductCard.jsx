export default function ProductCard({ product, onAdd, busy }) {
  return (
    <article className="product-card">
      {product.image_url && <img src={product.image_url} alt={product.name} loading="lazy" />}
      <div className="product-content">
        <span className="category">{product.category}</span>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <p>{product.stock > 0 ? product.stock + ' en stock' : 'Épuisé'}</p>
        <div className="product-bottom">
          <strong>{product.price.toFixed(2)} €</strong>
          <button type="button" disabled={busy || product.stock === 0} onClick={() => onAdd(product)}>
            Ajouter
          </button>
        </div>
      </div>
    </article>
  )
}
