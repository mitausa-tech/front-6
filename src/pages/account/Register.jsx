import { useState } from 'react';
import { Link } from 'react-router-dom';
import { de } from '../../i18n/de-AT';
import { register } from '../../services/customer';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', website: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register({ ...form, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() });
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
        <h1 className="h3 mb-3">{de.register.title}</h1>
        {done ? (
          <div className="alert alert-success" role="status">
            {de.register.done}
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="r-name">{de.register.name}</label>
              <input id="r-name" className="form-control" autoComplete="name" required maxLength={80} value={form.name} onChange={set('name')} />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="r-email">{de.register.email}</label>
              <input id="r-email" type="email" className="form-control" autoComplete="email" required maxLength={200} value={form.email} onChange={set('email')} />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="r-phone">{de.register.phone}</label>
              <input id="r-phone" type="tel" className="form-control" autoComplete="tel" required maxLength={30} value={form.phone} onChange={set('phone')} aria-describedby="r-phone-hint" />
              <div id="r-phone-hint" className="form-text">{de.register.phoneHint}</div>
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="r-password">{de.register.password}</label>
              <input id="r-password" type="password" className="form-control" autoComplete="new-password" required minLength={8} maxLength={200} value={form.password} onChange={set('password')} />
            </div>
            {/* Honeypot (bots ga popunjavaju) */}
            <div className="hp-field" aria-hidden="true">
              <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
            </div>
            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}
            <button className="btn btn-primary w-100" disabled={busy}>
              {busy ? de.register.submitting : de.register.submit}
            </button>
          </form>
        )}
        <p className="mt-3 small">
          {de.register.haveAccount} <Link to="/anmelden">{de.signIn.title}</Link>
        </p>
        </div>
      </div>
    </div>
  );
}
