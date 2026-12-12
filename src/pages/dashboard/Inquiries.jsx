import { useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { de } from '../../i18n/de-AT';
import { fetchAllDogs, fetchAllInquiries, fetchAllServices, fetchCustomers, fetchStatusTerms, setInquiryStatus, updateInquiryNote } from '../../services/owner';
import { formatDateTime, formatPrice } from '../../utils/format';

const FILTERS = ['neu', 'bestaetigt', 'abgelehnt', 'erledigt', 'storniert'];

/** Interna napomena vlasnice uz upit (kupac je ne vidi); sprema se zasebno, bez ponovnog učitavanja popisa. */
function OwnerNote({ inquiry }) {
  const [value, setValue] = useState(inquiry.ownerNote);
  const [saved, setSaved] = useState(inquiry.ownerNote);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    setMsg('');
    try {
      await updateInquiryNote(inquiry.id, value);
      setSaved(value);
      setMsg(de.dash.saved);
    } catch (err) {
      setMsg(err.message);
    }
    setBusy(false);
  };
  return (
    <div className="row g-2 align-items-end mb-2">
      <div className="col">
        <label className="form-label small mb-0" htmlFor={`note-${inquiry.id}`}>{de.dash.inquiryNote}</label>
        <textarea id={`note-${inquiry.id}`} className="form-control form-control-sm" rows={1} maxLength={2000} value={value} onChange={(e) => setValue(e.target.value)} />
      </div>
      <div className="col-auto">
        <button type="button" className="btn btn-sm btn-outline-primary" disabled={busy || value === saved} onClick={save}>{de.dash.save}</button>
      </div>
      {msg && <div className="col-12 small">{msg}</div>}
    </div>
  );
}

export default function Inquiries() {
  const [version, setVersion] = useState(0);
  const [filter, setFilter] = useState('neu');
  const [actionError, setActionError] = useState('');
  const { data, error, loading } = useAsync(async () => {
    const terms = await fetchStatusTerms();
    const [inquiries, customers, dogs, services] = await Promise.all([fetchAllInquiries(terms), fetchCustomers(), fetchAllDogs(), fetchAllServices()]);
    return { terms, inquiries, customers, dogs: Object.fromEntries(dogs.map((d) => [d.id, d])), services: Object.fromEntries(services.map((s) => [s.id, s])) };
  }, [version]);

  const change = async (q, slug) => {
    if (slug === 'storniert' && !window.confirm(de.dash.cancelConfirm)) return;
    setActionError('');
    try {
      await setInquiryStatus(q.id, data.terms[slug]);
    } catch (err) {
      setActionError(err.code === 'meet_and_greet_required' ? de.dash.confirmBlocked : err.message);
    }
    setVersion((v) => v + 1);
  };

  const rows = data?.inquiries.filter((q) => filter === 'all' || q.status === filter) || [];

  return (
    <>
      <h1>{de.dash.links.inquiries}</h1>
      <div className="btn-group mb-3 flex-wrap" role="group">
        {[...FILTERS, 'all'].map((f) => (
          <button key={f} type="button" className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setFilter(f)}>
            {f === 'all' ? de.dash.all : de.inquiries.status[f]}
          </button>
        ))}
      </div>
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {actionError && <div className="alert alert-danger" role="alert">{actionError}</div>}
      {data && rows.length === 0 && <p>{de.dash.emptyInquiries}</p>}
      {rows.map((q) => {
        const dog = data.dogs[q.dogId];
        const customer = data.customers[q.customerId];
        // Usluga traži upoznavanje, a pas ga nema (više): neu se ne može potvrditi, potvrđeni se označava upozorenjem.
        const notApproved = Boolean(data.services[q.serviceId]?.requiresMeetAndGreet && dog && !(dog.meetAndGreetDone && dog.compatibleWithMeda === 'yes'));
        return (
          <div className="card mb-2" key={q.id}>
            <div className="card-body">
              <div className="d-flex justify-content-between gap-2">
                <h2 className="h6 mb-1">{data.services[q.serviceId]?.title || q.title} – {dog?.name || ''}</h2>
                <span className="badge text-bg-secondary">{de.inquiries.status[q.status] || q.status}</span>
              </div>
              <p className="mb-1 small">
                {de.dash.customer}: {customer ? `${customer.name} (${customer.email})` : '–'}
                {customer?.phone ? <>{' · '}{de.dash.phone}: <a href={`tel:${customer.phone.replace(/\(0\)/g, '').replace(/[^+\d]/g, '')}`}>{customer.phone}</a></> : null}
              </p>
              <p className="mb-1 small">
                {formatDateTime(q.startAt)}
                {q.endAt && q.endAt !== q.startAt ? ` – ${formatDateTime(q.endAt)}` : ''}
                {q.priceCentsSnapshot > 0 ? ` · ${formatPrice(q.priceCentsSnapshot)}` : ''}
              </p>
              {dog && (
                <p className="mb-1 small text-muted">
                  {de.dash.compat} {de.dash.compatOptions[dog.compatibleWithMeda]}
                </p>
              )}
              {q.status === 'storniert' && q.cancellationFeeCents > 0 && <p className="mb-1 small fw-semibold">{de.dash.cancelFee(formatPrice(q.cancellationFeeCents))}</p>}
              {q.status === 'bestaetigt' && notApproved && <div className="alert alert-warning py-1 small" role="status">{de.dash.confirmedWithoutApproval}</div>}
              {q.status === 'neu' && notApproved && <p className="mb-1 small text-danger">{de.dash.confirmBlockedHint}</p>}
              {q.message && <p className="mb-2 small">{q.message}</p>}
              <OwnerNote inquiry={q} />
              <div className="d-flex gap-2">
                {q.status === 'neu' && (
                  <>
                    <button type="button" className="btn btn-sm btn-success" disabled={notApproved} onClick={() => change(q, 'bestaetigt')}>{de.dash.confirm}</button>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => change(q, 'abgelehnt')}>{de.dash.reject}</button>
                  </>
                )}
                {q.status === 'bestaetigt' && (
                  <>
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => change(q, 'erledigt')}>{de.dash.done}</button>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => change(q, 'storniert')}>{de.dash.cancel}</button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
