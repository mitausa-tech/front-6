import { useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { de } from '../../i18n/de-AT';
import { fetchAllDogs, fetchAllInquiries, fetchAllServices, fetchCustomers, fetchStatusTerms, setInquiryStatus } from '../../services/owner';
import { formatDateTime, formatPrice } from '../../utils/format';

const FILTERS = ['neu', 'bestaetigt', 'abgelehnt', 'erledigt', 'storniert'];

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
    setActionError('');
    try {
      await setInquiryStatus(q.id, data.terms[slug]);
    } catch (err) {
      setActionError(err.message);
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
        return (
          <div className="card mb-2" key={q.id}>
            <div className="card-body">
              <div className="d-flex justify-content-between gap-2">
                <h2 className="h6 mb-1">{data.services[q.serviceId]?.title || q.title} – {dog?.name || ''}</h2>
                <span className="badge text-bg-secondary">{de.inquiries.status[q.status] || q.status}</span>
              </div>
              <p className="mb-1 small">
                {de.dash.customer}: {customer ? `${customer.name} (${customer.email})` : '–'}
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
              {q.message && <p className="mb-2 small">{q.message}</p>}
              <div className="d-flex gap-2">
                {q.status === 'neu' && (
                  <>
                    <button type="button" className="btn btn-sm btn-success" onClick={() => change(q, 'bestaetigt')}>{de.dash.confirm}</button>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => change(q, 'abgelehnt')}>{de.dash.reject}</button>
                  </>
                )}
                {q.status === 'bestaetigt' && (
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => change(q, 'erledigt')}>{de.dash.done}</button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
