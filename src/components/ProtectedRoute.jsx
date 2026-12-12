import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { de } from '../i18n/de-AT';

/**
 * Pušta na rutu samo prijavljene. `role` ("customer" ili "owner") dodatno ograničava pristup.
 * Ovo je samo UX: pravila stvarno provodi backend (provjera tokena i uloge).
 */
export default function ProtectedRoute({ role, children }) {
  const { isLoggedIn, role: userRole, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return <p className="container py-5">{de.common.loading}</p>;
  }
  if (!isLoggedIn) {
    return <Navigate to="/anmelden" replace state={{ from: location.pathname + location.search }} />;
  }
  if (role && userRole !== role) {
    return <Navigate to="/" replace />;
  }
  return children;
}
