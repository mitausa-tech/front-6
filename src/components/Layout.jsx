import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import List from 'react-bootstrap-icons/dist/icons/list';
import X from 'react-bootstrap-icons/dist/icons/x';
import { useAuth } from '../context/AuthContext';
import { de } from '../i18n/de-AT';
import Picture from './Picture';

function Header() {
  const { isLoggedIn, role, displayName, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleSignOut = () => {
    logout();
    navigate('/');
  };

  // Na mobitelu se izbornik zatvara nakon klika na vezu ili gumb u njemu.
  const closeOnAction = (event) => {
    if (event.target.closest('a, button')) setOpen(false);
  };

  return (
    <header className="site-header">
      <div className="container">
        <div className="bar">
          <Link className="brand" to="/" onClick={() => setOpen(false)}>
            <Picture slot="logo" alt="" eager />
            {de.brand}
          </Link>
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} aria-hidden="true" /> : <List size={22} aria-hidden="true" />}
            {de.nav.menu}
          </button>
          <nav id="site-menu" className={`menu${open ? ' open' : ''}`} aria-label={de.nav.main} onClick={closeOnAction}>
            <ul className="menu-links">
              <li>
                <NavLink to="/leistungen">{de.nav.services}</NavLink>
              </li>
              <li>
                <NavLink to="/kontakt">{de.nav.contact}</NavLink>
              </li>
            </ul>
            <div className="menu-user">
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
          </nav>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div className="brand-foot">
          <Picture slot="logo" alt="" />
          {de.brand}
        </div>
        <nav aria-label="Rechtliches">
          <ul>
            <li><Link to="/impressum">{de.footer.imprint}</Link></li>
            <li><Link to="/datenschutz">{de.footer.privacy}</Link></li>
            <li><Link to="/agb">{de.footer.terms}</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}

// Podnavigacija: kupci u /konto, vlasnica u /dashboard (isti pilule stil).
function SubNav() {
  const { pathname } = useLocation();
  const dash = pathname.startsWith('/dashboard');
  const account = pathname.startsWith('/konto');
  if (!dash && !account) return null;
  const items = dash
    ? [
        ['/dashboard', de.dash.title, true],
        ['/dashboard/anfragen', de.dash.links.inquiries],
        ['/dashboard/kalender', de.dash.links.calendar],
        ['/dashboard/kunden', de.dash.links.customers],
        ['/dashboard/leistungen', de.dash.links.services],
        ['/dashboard/freie-tage', de.dash.links.daysOff],
      ]
    : [
        ['/konto', de.account.title, true],
        ['/konto/hunde', de.account.dogs],
        ['/konto/anfragen', de.inquiries.title],
        ['/konto/anfrage-neu', de.account.newInquiry],
      ];
  return (
    <nav aria-label={dash ? de.nav.dashNav : de.nav.accountNav}>
      <ul className="subnav">
        {items.map(([to, label, end]) => (
          <li key={to}>
            <NavLink to={to} end={Boolean(end)}>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  return (
    <>
      <a className="skip-link" href="#inhalt">
        {de.nav.skip}
      </a>
      <Header />
      <main id="inhalt" tabIndex={-1} className={`container py-4 py-md-5${pathname.startsWith('/dashboard') ? ' dash' : ''}`}>
        <SubNav />
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
