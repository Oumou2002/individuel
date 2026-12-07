import { Link } from '../router'

const paths = {
  bag: 'M6 7h12l2 14H4L6 7ZM9 9V5a3 3 0 0 1 6 0v4',
  user: 'M20 21v-2a6 6 0 0 0-6-6h-4a6 6 0 0 0-6 6v2M12 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  search: 'm21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  check: 'm4 12 5 5L20 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'm6 6 12 12M6 18 18 6',
  box: 'm3 7 9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5M12 12v10',
  spark: 'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z'
}
export function Icon({ name }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="icon"><path d={paths[name]} /></svg>
}
export function ButtonLink({ to, children, secondary = false, ...props }) {
  return <Link to={to} className={'button' + (secondary ? ' secondary' : '')} {...props}>{children}</Link>
}
export function Empty({ title, children, action }) {
  return <div className="empty-state"><Icon name="box"/><h2>{title}</h2><p>{children}</p>{action}</div>
}
export function Loading() {
  return <div role="status" className="loading"><span className="spinner"/> Chargement…</div>
}
export function PageTitle({ eyebrow, title, children }) {
  return <div className="page-title"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{children && <p>{children}</p>}</div>
}
export function Gate({ shop, manager = false, children }) {
  if (shop.session === 'loading') return <Loading/>
  if (shop.session !== 'authenticated') return <Empty title="Votre espace personnel" action={<button onClick={shop.login}>Connexion</button>}>Connectez-vous pour accéder à cette page.</Empty>
  if (manager && !shop.manager) return <Empty title="Accès réservé" action={<ButtonLink to="/">Retour à l’accueil</ButtonLink>}>Vous ne disposez pas du rôle gestionnaire.</Empty>
  return children
}
