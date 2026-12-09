import { useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { de } from '../../i18n/de-AT';
import { fetchAllDogs, fetchAllInquiries, fetchAllServices, fetchCustomers, fetchStatusTerms } from '../../services/owner';
import { upcomingAppointments } from '../../utils/appointments';
import { formatDateTime } from '../../utils/format';

const MAX_UPCOMING = 10;

export default function Overview() {
  const [now] = useState(() => new Date());
  const { data, error, loading } = useAsync(async () => {
    const inquiries = await fetchAllInquiries(await fetchStatusTerms());
    const [customers, dogs, services] = await Promise.all([fetchCustomers(), fetchAllDogs(), fetchAllServices()]);
    return {
      inquiries,
      customers,
      dogs: Object.fromEntries(dogs.map((d) => [d.id, d])),
      services: Object.fromEntries(services.map((s) => [s.id, s])),
    };
  });
  const count = (status) => data?.inquiries.filter((q) => q.status === status).length ?? 0;
  const upcoming = data ? upcomingAppointments(data.inquiries, now).slice(0, MAX_UPCOMING) : [];
  return (
    <>
      <h1>{de.dash.title}</h1>
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {data && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-md-4">
              <div className="card stat"><div className="card-body">
                <div className="stat-number">{count('neu')}</div>
                <div>{de.dash.newInquiries}</div>
              </div></div>
            </div>
            <div className="col-sm-6 col-md-4">
              <div className="card stat"><div className="card-body">
                <div className="stat-number">{count('bestaetigt')}</div>
                <div>{de.dash.upcoming}</div>
              </div></div>
            </div>
          </div>
          <section aria-labelledby="upcoming-title">
            <h2 className="h5" id="upcoming-title">{de.dash.upcomingTitle}</h2>
            {upcoming.length === 0 ? (
              <p>{de.dash.noUpcoming}</p>
            ) : (
              <ul className="list-group">
                {upcoming.map((q) => (
                  <li className="list-group-item" key={q.id}>
                    <strong>{formatDateTime(q.startAt)}</strong> · {data.services[q.serviceId]?.title || q.title} – {data.dogs[q.dogId]?.name || ''}
                    <span className="text-muted small"> ({data.customers[q.customerId]?.name || '–'})</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
