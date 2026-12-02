export default function Cart({ cart, authenticated, busy, onLogin, onQuantity, onCheckout }) {
  return (
    <section id="panier" className="catalogue">
      <h2>Mon panier</h2>
      {!authenticated ? <button onClick={onLogin}>Se connecter</button> :
        <>
          {cart.items.length === 0 && <p>Votre panier est vide.</p>}
          {cart.items.map(item => (
            <article key={item.product_id} className="product-card">
              <div className="product-content">
                <h3>{item.name}</h3>
                <p>{item.price.toFixed(2)} € × {item.quantity}</p>
                {item.quantity > item.stock && <p>Stock modifié : ajustez la quantité.</p>}
                <button disabled={busy} aria-label={'Diminuer ' + item.name}
                  onClick={() => onQuantity(item.product_id, item.quantity - 1)}>−</button>{' '}
                <button disabled={busy || item.quantity >= Math.min(item.stock, 99)}
                  aria-label={'Augmenter ' + item.name}
                  onClick={() => onQuantity(item.product_id, item.quantity + 1)}>+</button>{' '}
                <button disabled={busy} onClick={() => onQuantity(item.product_id, 0)}>Supprimer</button>
              </div>
            </article>
          ))}
          <p><strong>Total indicatif : {cart.total.toFixed(2)} €</strong></p>
          <button type="button" disabled={busy || cart.items.length === 0 || cart.items.some(item => item.quantity > item.stock)}
            onClick={onCheckout}>Valider la commande (simulation)</button>
          <p>Aucun paiement ni expédition réelle. La validation décrémente le stock du laboratoire.</p>
        </>}
    </section>
  )
}
