import { useEffect, useState } from 'react'
import { ButtonLink, Empty, Gate, Loading, PageTitle } from './ui'
import { date, money } from '../utils'
export const labels = { confirmed: 'Confirmée', preparing: 'En préparation', shipped: 'Expédiée', delivered: 'Livrée' }
export const nextStatus = { confirmed: 'preparing', preparing: 'shipped', shipped: 'delivered' }

export function Tracking({ status }) {
  const states = Object.keys(labels)
  return <ol className="tracking" aria-label="Suivi de la commande">{states.map((s, i) => <li key={s} className={i <= states.indexOf(status) ? 'complete' : ''} aria-current={s === status ? 'step' : undefined}><span>{i + 1}</span>{labels[s]}</li>)}</ol>
}
function OrderCard({ order, manager, shop }) {
  return <article className="order-card"><div className="section-heading"><div><h2>Commande n°{order.id}</h2><p>{date(order.created_at)}</p></div><span className="pill">{labels[order.status]}</span></div><Tracking status={order.status}/>
    <ul className="order-items">{order.items.map(item => <li key={item.product_id}><span>{item.name} × {item.quantity}</span><strong>{money(item.price * item.quantity)}</strong></li>)}</ul><div className="total"><span>Total commande</span><strong>{money(order.total)}</strong></div>
    {manager && nextStatus[order.status] && <button disabled={Boolean(shop.pending)} onClick={() => shop.changeStatus(order.id, nextStatus[order.status])}>Passer à : {labels[nextStatus[order.status]]}</button>}
  </article>
}
export default function Orders({ shop, manager = false, confirmationId = '' }) {
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const list = manager ? shop.adminOrders : shop.orders
  const state = manager ? shop.adminState : shop.orderState
  useEffect(() => { if (shop.session === 'authenticated' && (!manager || shop.manager) && state === 'idle') shop.loadOrders(manager) }, [shop.session, shop.manager, state, manager])
  const visible = list.filter(order => (!filter || order.status === filter) && (!search || String(order.id).includes(search.trim())))
  const confirmed = list.find(o => String(o.id) === confirmationId)
  return <div className="container page"><PageTitle eyebrow={manager ? 'ESPACE GESTIONNAIRE' : 'MON COMPTE'} title={confirmationId ? 'Confirmation de commande' : manager ? 'Gestion des commandes' : 'Mes commandes'}>{manager ? 'Pilotez les étapes de traitement.' : 'Retrouvez vos achats et leur suivi.'}</PageTitle><Gate shop={shop} manager={manager}>
    {confirmationId ? confirmed ? <><div className="confirmation"><h2>Merci pour votre commande !</h2><p>Votre commande n°{confirmed.id} a été enregistrée (simulation).</p><ButtonLink to="/compte/commandes">Mes commandes</ButtonLink><ButtonLink to="/boutique" secondary>Continuer mes achats</ButtonLink></div><OrderCard order={confirmed} shop={shop}/></> : state === 'loading' || state === 'idle' ? <Loading/> : <Empty title="Commande indisponible" action={<ButtonLink to="/compte/commandes">Mes commandes</ButtonLink>}>Elle est introuvable dans votre historique.</Empty> :
    <><div className="toolbar"><label>Numéro de commande<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher…"/></label><label>Statut<select value={filter} onChange={e => setFilter(e.target.value)}><option value="">Tous</option>{Object.entries(labels).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></label><button className="secondary" disabled={state === 'loading'} onClick={() => shop.loadOrders(manager)}>Actualiser {manager ? 'la gestion' : 'mes commandes'}</button></div>
    {manager && <div className="stats">{Object.entries(labels).map(([s,l]) => <div key={s}><span>{l}</span><strong>{list.filter(o => o.status === s).length}</strong></div>)}</div>}
    {state === 'loading' || state === 'idle' ? <Loading/> : state === 'error' ? <Empty title="Historique indisponible" action={<button onClick={() => shop.loadOrders(manager)}>Réessayer</button>}>Impossible de charger les commandes.</Empty> : visible.length ? <div className="order-list">{visible.map(order => <OrderCard key={order.id} order={order} manager={manager} shop={shop}/>)}</div> : <Empty title={list.length ? 'Aucun résultat' : 'Aucune commande.'}>Les commandes apparaissent ici après leur validation.</Empty>}<p className="muted-text">100 commandes les plus récentes au maximum.</p></>}
  </Gate></div>
}
