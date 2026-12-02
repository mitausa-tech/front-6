import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { de } from '../../i18n/de-AT';
import { resendVerification } from '../../services/customer';

/** Hinweis, solange die E-Mail-Adresse nicht bestätigt ist (mit Button für einen neuen Link). */
export function VerifyBanner() {
  const { emailVerified } = useAuth();
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  if (emailVerified) return null;

  const resend = async () => {
    setMsg('');
    setError('');
    try {
      await resendVerification();
      setMsg(de.account.resent);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="alert alert-warning" role="alert">
      <p className="mb-2">{de.account.verifyBanner}</p>
      <button type="button" className="btn btn-sm btn-outline-dark" onClick={resend}>
        {de.account.resend}
      </button>
      {msg && <span className="ms-2">{msg}</span>}
      {error && <span className="ms-2 text-danger">{error}</span>}
    </div>
  );
}

export default function Account() {
  const { displayName } = useAuth();
  return (
    <>
      <h1>{de.account.title}</h1>
      <p>{de.account.welcome(displayName)}</p>
      <VerifyBanner />
      <p>{de.account.nextSteps}</p>
      <div className="d-flex gap-2 flex-wrap">
        <Link className="btn btn-outline-primary" to="/konto/hunde">{de.account.dogs}</Link>
        <Link className="btn btn-outline-primary" to="/konto/anfragen">{de.account.inquiries}</Link>
        <Link className="btn btn-primary" to="/konto/anfrage-neu">{de.account.newInquiry}</Link>
      </div>
    </>
  );
}
