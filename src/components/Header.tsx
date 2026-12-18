type HeaderProps = {
  favoriteCount: number;
};

export default function Header({ favoriteCount }: HeaderProps) {
  return (
    <header className="header">
      <div>
        <h1>Held-Thing</h1>
        <p className="header__slogan">Not Returning Things Comes With A Cost</p>
      </div>
      <nav aria-label="Main menu">
        <a href="#start">Start</a>
        <a href="#things">Things</a>
        <a href="#About-us">About</a>
      </nav>
      <p className="header__favorites" aria-live="polite">
        Favorites: {favoriteCount}
      </p>
    </header>
  );
}
