import { Link, useRoute } from '../router'
import { money, productImage } from '../utils'
import { ButtonLink, Empty, Gate, Loading, PageTitle } from './ui'

export default function Cart({ shop, checkout = false }) {
  const { navigate } = useRoute()
  const { cart } = shop
  const busy = Boolean(shop.pending)
  const invalid = cart.items.some(item => item.quantity > item.stock)
  return <div className="container page"><PageTitle eyebrow="VOTRE SÉLECTION" title={checkout ? 'Confirmer votre commande' : 'Mon panier'}>{checkout ? 'Vérifiez votre sélection avant de valider.' : 'Retrouvez les objets que vous avez sélectionnés.'}</PageTitle><Gate shop={shop}>
    {shop.cartState === 'loading' || shop.cartState === 'idle' ? <Loading/> : shop.cartState === 'error' ? <Empty title="Panier indisponible" action={<button onClick={shop.loadCart}>Réessayer</button>}>Le panier n’a pas pu être actualisé.</Empty> : !cart.items.length ? <Empty title="Votre panier est vide." action={<ButtonLink to="/boutique">Explorer la boutique</ButtonLink>}>Découvrez nos collections et ajoutez vos produits préférés.</Empty> :
      <div className="cart-layout"><div className="cart-lines">{cart.items.map(item => <article className="cart-line" key={item.product_id}><img src={productImage(shop.products.find(p => p.id === item.product_id))} alt="" width="640" height="480"/><div><h2><Link to={'/produits/' + item.product_id}>{item.name}</Link></h2><p>{money(item.price)} / unité</p>{item.quantity > item.stock && <p role="alert">Stock modifié : ajustez la quantité.</p>}{checkout ? <p>Quantité : {item.quantity}</p> : <div className="quantity"><button className="secondary" disabled={busy} aria-label={'Diminuer ' + item.name} onClick={() => shop.changeQuantity(item.product_id, item.quantity - 1)}>−</button><span>{item.quantity}</span><button className="secondary" disabled={busy || item.quantity >= Math.min(item.stock, 99)} aria-label={'Augmenter ' + item.name} onClick={() => shop.changeQuantity(item.product_id, item.quantity + 1)}>+</button><button className="text-button" disabled={busy} onClick={() => shop.changeQuantity(item.product_id, 0)}>Supprimer<span className="sr-only"> {item.name}</span></button></div>}</div><strong>{money(item.price * item.quantity)}</strong></article>)}</div>
      <aside className="summary"><h2>Récapitulatif</h2><div className="total"><span>Total indicatif</span><strong>{money(cart.total)}</strong></div><p>Aucun paiement ni expédition réelle. La validation décrémente le stock du laboratoire.</p>
      {checkout ? <><button disabled={busy || invalid} onClick={() => shop.checkout(order => navigate('/confirmation/' + order.id))}>Valider la commande (simulation)</button><ButtonLink to="/panier" secondary>Modifier le panier</ButtonLink></> : <button disabled={busy || invalid} onClick={() => navigate('/commande')}>Continuer vers la commande</button>}
      </aside></div>}
  </Gate></div>
}
