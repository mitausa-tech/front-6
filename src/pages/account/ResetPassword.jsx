import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { de } from '../../i18n/de-AT';
import { resetPassword } from '../../services/customer';

// Link iz e-maila: /passwort-zuruecksetzen?token=<64 hex znaka>
export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err.code === 'invalid_token' ? de.password.invalidLink : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-md-8 col-lg-5">
        <div className="page-card">
        <h1 className="h3 mb-3">{de.password.resetTitle}</h1>
        {done ? (
          <>
            <div className="alert alert-success" role="status">
              {de.password.resetDone}
            </div>
            <Link className="btn btn-primary" to="/anmelden">
              {de.verify.toSignIn}
            </Link>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="n-password">{de.password.newPassword}</label>
              <input id="n-password" type="password" className="form-control" autoComplete="new-password" required minLength={8} maxLength={200} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}
            <button className="btn btn-primary w-100" disabled={busy}>
              {busy ? de.signIn.submitting : de.password.resetSubmit}
            </button>
            {error === de.password.invalidLink && (
              <p className="mt-3 small">
                <Link to="/passwort-vergessen">{de.password.forgotTitle}</Link>
              </p>
            )}
          </form>
        )}
        </div>
      </div>
    </div>
  );
}
