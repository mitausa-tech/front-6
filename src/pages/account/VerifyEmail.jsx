import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { de } from '../../i18n/de-AT';
import { verifyEmail } from '../../services/customer';

// Link iz e-maila: /email-bestaetigen?token=<64 hex znaka>
export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { isLoggedIn, refresh } = useAuth();
  const [state, setState] = useState('working'); // working | ok | failed

  useEffect(() => {
    let alive = true;
    verifyEmail(token).then(
      async () => {
        if (isLoggedIn) await refresh().catch(() => {}); // da /konto odmah vidi potvrđenu adresu
        if (alive) setState('ok');
      },
      () => alive && setState('failed'),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="page-narrow page-card">
      <h1 className="h3">{de.verify.title}</h1>
      {state === 'working' && <p className="text-muted">{de.verify.working}</p>}
      {state === 'ok' && (
        <>
          <div className="alert alert-success" role="status">
            {de.verify.ok}
          </div>
          <Link className="btn btn-primary" to={isLoggedIn ? '/konto' : '/anmelden'}>
            {isLoggedIn ? de.verify.toAccount : de.verify.toSignIn}
          </Link>
        </>
      )}
      {state === 'failed' && (
        <div className="alert alert-danger" role="alert">
          {de.verify.failed}
        </div>
      )}
    </div>
  );
}
