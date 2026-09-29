export default function ProductCard({ product, onAdd }) {
  return (
    <article className="product-card">
      <img src={product.image_url} alt={product.name} />
      <div className="product-content">
        <span className="category">{product.category}</span>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="product-bottom">
          <strong>{product.price.toFixed(2)} €</strong>
          <button onClick={() => onAdd(product)}>Ajouter</button>
        </div>
      </div>
    </article>
  )
}
