import { useAsync } from '../../hooks/useAsync';
import { de } from '../../i18n/de-AT';
import { fetchAllInquiries, fetchStatusTerms } from '../../services/owner';

export default function Overview() {
  const { data, error, loading } = useAsync(async () => fetchAllInquiries(await fetchStatusTerms()));
  const count = (status) => data?.filter((q) => q.status === status).length ?? 0;
  return (
    <>
      <h1>{de.dash.title}</h1>
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {data && (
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
      )}
    </>
  );
}
