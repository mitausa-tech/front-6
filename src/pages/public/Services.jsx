import Blocks from '../../components/Blocks';
import Picture from '../../components/Picture';
import { serviceSlot } from '../../assets/images/slots';
import { de } from '../../i18n/de-AT';
import { useAsync } from '../../hooks/useAsync';
import { fetchPublicServices } from '../../services/content';
import { formatPrice } from '../../utils/format';

export default function Services() {
  const { data, error, loading } = useAsync(fetchPublicServices);

  return (
    <>
      <h1 className="page-title">{de.services.title}</h1>
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {error && (
        <div className="alert alert-danger" role="alert">
          {de.services.loadError}
        </div>
      )}
      {data?.stale && (
        <div className="alert alert-warning" role="status">
          {de.services.staleNotice}
        </div>
      )}
      {data && (
        <div className="row g-4">
          {data.services.map((s) => {
            const free = s.priceCents === 0;
            const unit = [data.units[s.unitId]?.name, s.unitNote].filter(Boolean).join(', ');
            const slot = serviceSlot(s.key);
            return (
              <div className="col-md-6 col-lg-4" key={s.id}>
                <div className="card card-service h-100">
                  {slot && <Picture slot={slot} />}
                  <div className="card-body">
                    <h2 className="h5 card-title">{s.title}</h2>
                    <p className="price mb-1">
                      {free ? de.services.free : formatPrice(s.priceCents)}
                      {!free && unit && <small className="text-muted fs-6 fw-normal"> / {unit}</small>}
                    </p>
                    {free && s.unitNote && <p className="text-muted mb-1">{s.unitNote}</p>}
                    {s.description.length > 0 && (
                      <div className="card-text small mb-2">
                        <Blocks blocks={s.description} />
                      </div>
                    )}
                    {s.requiresMeetAndGreet && <p className="small text-muted mb-0">{de.services.needsMeetAndGreet}</p>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p className="mt-5 section-band mb-0">{de.services.arrival}</p>
    </>
  );
}
