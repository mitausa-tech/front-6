import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { de } from '../../i18n/de-AT';

export default function SignIn() {
  const { login, isLoggedIn, role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const home = (r) => (r === 'owner' ? '/dashboard' : '/konto');

  // Stranica koju je korisnik tražio (ProtectedRoute je pamti u `state.from`). Bez ovoga bi ovo preusmjeravanje, koje se
  // pokrene čim `login` postavi prijavu, pobijedilo `navigate(from)` ispod.
  // `from` se poštuje samo ako odgovara ulozi: vlasnica koja je tražila /konto ne završava ponovno na /konto (preusmjerenje na /).
  const fits = (path, r) => path.startsWith(r === 'owner' ? '/dashboard' : '/konto');
  const target = (r) => (location.state?.from && fits(location.state.from, r) ? location.state.from : home(r));

  if (isLoggedIn) {
    return <Navigate to={target(role)} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(username.trim(), password);
      navigate(target(user.role), { replace: true });
    } catch (err) {
      setError(err.message); // običan tekst, nikad HTML
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-md-8 col-lg-5">
        <div className="page-card">
        <h1 className="h3 mb-3">{de.signIn.title}</h1>
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label" htmlFor="username">
              {de.signIn.email}
            </label>
            <input id="username" className="form-control" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="password">
              {de.signIn.password}
            </label>
            <input id="password" type="password" className="form-control" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}
          <button className="btn btn-primary w-100" disabled={busy}>
            {busy ? de.signIn.submitting : de.signIn.submit}
          </button>
        </form>
        <p className="mt-3 small mb-1">
          <Link to="/passwort-vergessen">{de.password.forgotLink}</Link>
        </p>
        <p className="small">
          {de.signIn.noAccount} <Link to="/registrieren">{de.signIn.registerLink}</Link>
        </p>
        </div>
      </div>
    </div>
  );
}
