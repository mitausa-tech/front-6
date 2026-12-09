import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { de } from '../../i18n/de-AT';
import { useAsync } from '../../hooks/useAsync';
import { getDogs, resendVerification } from '../../services/customer';
import { meetStatus } from '../../utils/dog';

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

const STATUS_BADGE = { yes: 'text-bg-success', no: 'text-bg-danger', pending: 'text-bg-warning' };

/** Hunde mit Stand des Kennenlernens: so sieht man auf einen Blick, was schon gebucht werden kann. */
function DogStatus() {
  const { data, error, loading } = useAsync(getDogs);
  return (
    <section className="mb-4" aria-labelledby="my-dogs-title">
      <h2 className="h5" id="my-dogs-title">{de.account.myDogs}</h2>
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {data && data.length === 0 && (
        <p>
          {de.account.noDogs} <Link to="/konto/hunde">{de.account.addDog}</Link>
        </p>
      )}
      {data && data.length > 0 && (
        <ul className="list-group">
          {data.map((dog) => {
            const status = meetStatus(dog);
            return (
              <li className="list-group-item d-flex justify-content-between align-items-center flex-wrap gap-2" key={dog.id}>
                <span>
                  <strong>{dog.name}</strong>{' '}
                  <span className={`badge ${STATUS_BADGE[status]}`}>{de.dogs.compat[status]}</span>
                </span>
                {status === 'pending' && (
                  <Link className="btn btn-sm btn-outline-primary" to="/konto/anfrage-neu">{de.account.meetRequest}</Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function Account() {
  const { displayName } = useAuth();
  return (
    <>
      <h1>{de.account.title}</h1>
      <p>{de.account.welcome(displayName)}</p>
      <VerifyBanner />
      <DogStatus />
      <p>{de.account.nextSteps}</p>
      <div className="d-flex gap-2 flex-wrap">
        <Link className="btn btn-outline-primary" to="/konto/hunde">{de.account.dogs}</Link>
        <Link className="btn btn-outline-primary" to="/konto/anfragen">{de.account.inquiries}</Link>
        <Link className="btn btn-accent" to="/konto/anfrage-neu">{de.account.newInquiry}</Link>
      </div>
    </>
  );
}
