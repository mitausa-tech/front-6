import { useState } from 'react';
import Picture from '../../components/Picture';
import { de } from '../../i18n/de-AT';

// Obrazac šalje na /api/contact (server.js → Resend). U razvoju Vite proxy preusmjerava na :3001.
export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '', website: '' });
  const [status, setStatus] = useState('idle'); // idle | sending | sent | failed | limited | invalid
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus('sending');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      setStatus(response.ok ? 'sent' : response.status === 429 ? 'limited' : response.status === 400 ? 'invalid' : 'failed');
    } catch {
      setStatus('failed');
    }
  };

  return (
    <div className="row g-4 align-items-start">
      <div className="col-md-8 col-lg-7">
        <h1>{de.contact.title}</h1>
        <p className="lead">{de.contact.intro}</p>
        {status === 'sent' ? (
          <div className="alert alert-success" role="status">
            {de.contact.sent}
          </div>
        ) : (
          <form className="page-card" onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="c-name">{de.contact.name}</label>
              <input id="c-name" className="form-control" required maxLength={100} value={form.name} onChange={set('name')} />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="c-email">{de.contact.email}</label>
              <input id="c-email" type="email" className="form-control" required maxLength={200} value={form.email} onChange={set('email')} />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="c-message">{de.contact.message}</label>
              <textarea id="c-message" className="form-control" rows={6} required maxLength={2000} value={form.message} onChange={set('message')} />
            </div>
            {/* Honeypot: ljudi ga ne vide, botovi ga popunjavaju. */}
            <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
              <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
            </div>
            {['failed', 'limited', 'invalid'].includes(status) && (
              <div className="alert alert-danger" role="alert">
                {status === 'limited' ? de.contact.limited : status === 'invalid' ? de.contact.invalid : de.contact.failed}
              </div>
            )}
            <button className="btn btn-primary" disabled={status === 'sending'}>
              {status === 'sending' ? de.contact.submitting : de.contact.submit}
            </button>
          </form>
        )}
      </div>
      <div className="col-md-4 col-lg-3 d-none d-md-block">
        <Picture slot="owner" className="about-pic" />
      </div>
    </div>
  );
}
