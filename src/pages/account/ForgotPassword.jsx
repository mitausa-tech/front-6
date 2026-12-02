import { useState } from 'react';
import { de } from '../../i18n/de-AT';
import { forgotPassword } from '../../services/customer';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await forgotPassword(email.trim());
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-md-8 col-lg-5">
        <div className="page-card">
        <h1 className="h3 mb-3">{de.password.forgotTitle}</h1>
        {done ? (
          <div className="alert alert-success" role="status">
            {de.password.forgotDone}
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <p>{de.password.forgotIntro}</p>
            <div className="mb-3">
              <label className="form-label" htmlFor="f-email">{de.signIn.email}</label>
              <input id="f-email" type="email" className="form-control" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}
            <button className="btn btn-primary w-100" disabled={busy}>
              {busy ? de.signIn.submitting : de.password.forgotSubmit}
            </button>
          </form>
        )}
        </div>
      </div>
    </div>
  );
}
