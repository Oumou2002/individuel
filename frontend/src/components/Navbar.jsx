export default function Navbar({ cartCount }) {
  return (
    <header className="navbar">
      <div className="logo">☠ PETITE MAISON</div>
      <nav>
        <a href="#">Accueil</a>
        <a href="#catalogue">Boutique</a>
        <a href="#community">Communauté</a>
        <span className="cart">Panier ({cartCount})</span>
      </nav>
    </header>
  )
}
