import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { de } from '../i18n/de-AT';

function Header() {
  const { isLoggedIn, role, displayName, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar navbar-expand-md bg-body-tertiary border-bottom">
      <div className="container">
        <Link className="navbar-brand" to="/">
          {de.brand}
        </Link>
        <ul className="navbar-nav me-auto flex-row gap-3">
          <li className="nav-item">
            <NavLink className="nav-link" to="/leistungen">
              {de.nav.services}
            </NavLink>
          </li>
          <li className="nav-item">
            <NavLink className="nav-link" to="/kontakt">
              {de.nav.contact}
            </NavLink>
          </li>
        </ul>
        <div className="d-flex align-items-center gap-2">
          {isLoggedIn ? (
            <>
              {/* displayName je tekst koji je unio korisnik: React ga escapea, nikad kao HTML */}
              <span className="text-muted small">{displayName}</span>
              <Link className="btn btn-outline-primary btn-sm" to={role === 'owner' ? '/dashboard' : '/konto'}>
                {role === 'owner' ? de.nav.dashboard : de.nav.account}
              </Link>
              <button type="button" className="btn btn-link btn-sm" onClick={handleSignOut}>
                {de.nav.signOut}
              </button>
            </>
          ) : (
            <>
              <Link className="btn btn-outline-primary btn-sm" to="/anmelden">
                {de.nav.signIn}
              </Link>
              <Link className="btn btn-primary btn-sm" to="/registrieren">
                {de.nav.signUp}
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

function Footer() {
  return (
    <footer className="border-top py-3 mt-5 small">
      <div className="container d-flex gap-3">
        <Link to="/impressum">{de.footer.imprint}</Link>
        <Link to="/datenschutz">{de.footer.privacy}</Link>
        <Link to="/agb">{de.footer.terms}</Link>
      </div>
    </footer>
  );
}

export default function Layout() {
  return (
    <>
      <Header />
      <main className="container py-4">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
