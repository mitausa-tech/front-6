import { useState } from 'react';
import Picture from '../../components/Picture';
import { Link } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync';
import { de } from '../../i18n/de-AT';
import { cancelInquiry, getDogs, getInquiries } from '../../services/customer';
import { fetchServices } from '../../services/content';
import { upcomingAppointments } from '../../utils/appointments';
import { formatDateTime, formatPrice, parseWpDate } from '../../utils/format';

const BADGE = { neu: 'text-bg-primary', bestaetigt: 'text-bg-success', abgelehnt: 'text-bg-danger', erledigt: 'text-bg-secondary', storniert: 'text-bg-light border' };

export default function Inquiries() {
  const [version, setVersion] = useState(0);
  const [actionError, setActionError] = useState('');
  const [now] = useState(() => new Date());
  const { data, error, loading } = useAsync(async () => {
    const [inquiries, dogs, services] = await Promise.all([getInquiries(), getDogs(), fetchServices()]);
    return { inquiries, dogs: Object.fromEntries(dogs.map((d) => [d.id, d.name])), services: Object.fromEntries(services.map((s) => [s.id, s.title])) };
  }, [version]);

  const cancel = async (q) => {
    const fee = q.cancelFeeNowCents || 0;
    if (!window.confirm(fee > 0 ? de.inquiries.cancelConfirmFee(formatPrice(fee)) : de.inquiries.cancelConfirm)) return;
    setActionError('');
    try {
      await cancelInquiry(q.id, fee);
      setVersion((v) => v + 1);
    } catch (err) {
      setActionError(err.message);
      setVersion((v) => v + 1);
    }
  };

  return (
    <>
      <h1>{de.inquiries.title}</h1>
      <p><Link className="btn btn-accent" to="/konto/anfrage-neu">{de.inquiries.newLink}</Link></p>
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {actionError && <div className="alert alert-danger" role="alert">{actionError}</div>}
      {data && data.inquiries.length === 0 && (
        <div className="empty-state">
          <Picture slot="empty-inquiries" />
          <p>{de.inquiries.empty}</p>
        </div>
      )}
      {data && upcomingAppointments(data.inquiries, now).length > 0 && (
        <section className="mb-4" aria-labelledby="upcoming-title">
          <h2 className="h5" id="upcoming-title">{de.inquiries.upcomingTitle}</h2>
          <ul className="list-group">
            {upcomingAppointments(data.inquiries, now).map((q) => (
              <li className="list-group-item" key={q.id}>
                <strong>{formatDateTime(q.startAt)}</strong> · {data.services[q.serviceId] || q.serviceKey} – {data.dogs[q.dogId] || ''}
              </li>
            ))}
          </ul>
        </section>
      )}
      {data && data.inquiries.length > 0 && <h2 className="h5">{de.inquiries.allTitle}</h2>}
      {data?.inquiries.map((q) => (
        <div className="card mb-2" key={q.id}>
          <div className="card-body">
            <div className="d-flex justify-content-between gap-2">
              <h2 className="h6 mb-1">
                {data.services[q.serviceId] || q.serviceKey} – {data.dogs[q.dogId] || ''}
              </h2>
              <span className={`badge ${BADGE[q.status] || 'text-bg-secondary'}`}>{de.inquiries.status[q.status] || q.status}</span>
            </div>
            <p className="mb-1 small">
              {formatDateTime(q.startAt)}
              {q.endAt && q.endAt !== q.startAt ? ` – ${formatDateTime(q.endAt)}` : ''}
              {q.priceCentsSnapshot > 0 ? ` · ${formatPrice(q.priceCentsSnapshot)}` : ''}
            </p>
            {q.message && <p className="mb-2 small text-muted">{q.message}</p>}
            {q.status === 'storniert' && q.cancellationFeeCents > 0 && <p className="mb-1 small fw-semibold">{de.inquiries.feeCharged(formatPrice(q.cancellationFeeCents))}</p>}
            {q.status === 'bestaetigt' && ((parseWpDate(q.startAt) ?? 0) > now ? (
              <p className="mb-2 small text-muted">{q.cancelFeeNowCents > 0 ? de.inquiries.lateCancelNote(formatPrice(q.cancelFeeNowCents)) : de.inquiries.freeCancelNote}</p>
            ) : (
              <p className="mb-2 small text-muted">{de.inquiries.startedNote}</p>
            ))}
            {(q.status === 'neu' || (q.status === 'bestaetigt' && (parseWpDate(q.startAt) ?? 0) > now)) && (
              <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => cancel(q)}>
                {de.inquiries.cancel}
              </button>
            )}
          </div>
        </div>
      ))}
    </>
  );
}
