export const labels = { confirmed: 'Confirmée', preparing: 'En préparation', shipped: 'Expédiée', delivered: 'Livrée' }
export const nextStatus = { confirmed: 'preparing', preparing: 'shipped', shipped: 'delivered' }

export default function Orders({ orders, authenticated, manager = false, busy, onRefresh, onStatus }) {
  return (
    <section id={manager ? 'gestion-commandes' : 'commandes'} className="catalogue">
      <h2>{manager ? 'Gestion des commandes' : 'Mes commandes'}</h2>
      {!authenticated ? <p>Connectez-vous pour consulter vos commandes.</p> :
        <>
          <button type="button" disabled={busy} onClick={onRefresh}>Actualiser {manager ? 'la gestion' : 'mes commandes'}</button>
          {orders.length === 0 && <p>Aucune commande.</p>}
          <div className="products">
            {orders.map(order => (
              <article className="product-card" key={order.id}>
                <div className="product-content">
                  <h3>Commande n°{order.id}</h3>
                  <p>{new Date(order.created_at).toLocaleDateString('fr-FR')} — {labels[order.status]}</p>
                  <ul>{order.items.map(item => <li key={item.product_id}>{item.name} × {item.quantity} — {item.price.toFixed(2)} € / unité</li>)}</ul>
                  <p>Total commande : {order.total.toFixed(2)} €</p>
                  {manager && nextStatus[order.status] &&
                    <button type="button" disabled={busy} onClick={() => onStatus(order.id, nextStatus[order.status])}>
                      Passer à : {labels[nextStatus[order.status]]}
                    </button>}
                </div>
              </article>
            ))}
          </div>
          <p>100 commandes les plus récentes au maximum.</p>
        </>}
    </section>
  )
}
