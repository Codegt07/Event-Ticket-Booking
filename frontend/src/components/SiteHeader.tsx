import { Link } from "react-router-dom";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand" to="/" aria-label="Moment home">
        <span className="brand__mark" aria-hidden="true">
          m.
        </span>
        <span className="brand__name">moment</span>
      </Link>

      <nav className="main-nav" aria-label="Main navigation">
        <Link
          className="main-nav__link main-nav__link--active"
          to="/events"
          aria-current="page"
        >
          Discover
        </Link>
        <Link className="main-nav__link" to="/bookings">
          My bookings
        </Link>
      </nav>

      <div className="header-actions">
        <Link className="login-link" to="/login">
          Log in
        </Link>
        <Link className="button button--small button--red" to="/register">
          Create account
          <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </header>
  );
}
