export default function Navbar({ cartCount, authenticated, onLogin, onLogout }) {
  return (
    <header className="navbar">
      <div className="logo">☠ PETITE MAISON</div>
      <nav aria-label="Navigation principale">
        <a href="#">Accueil</a>
        <a href="#catalogue">Boutique</a>
        <a href="#panier" className="cart">Panier ({cartCount})</a>
        <button type="button" onClick={authenticated ? onLogout : onLogin}>
          {authenticated ? 'Déconnexion' : 'Connexion'}
        </button>
      </nav>
    </header>
  )
}
