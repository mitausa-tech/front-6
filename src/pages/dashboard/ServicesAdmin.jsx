import { useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { de } from '../../i18n/de-AT';
import { fetchAllServices, updateService } from '../../services/owner';

function Row({ service }) {
  const [euro, setEuro] = useState((service.priceCents / 100).toFixed(2).replace('.', ','));
  const [unitNote, setUnitNote] = useState(service.unitNote);
  const [isActive, setIsActive] = useState(service.isActive);
  const [msg, setMsg] = useState('');

  const save = async () => {
    const cents = Math.round(parseFloat(euro.replace(',', '.')) * 100);
    if (!Number.isFinite(cents) || cents < 0) {
      setMsg(de.errors.generic);
      return;
    }
    try {
      await updateService(service, { priceCents: cents, unitNote, isActive });
      setMsg(de.dash.saved);
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <tr>
      <td>{service.title}</td>
      <td style={{ width: 120 }}>
        <input aria-label={de.dash.priceEuro} className="form-control form-control-sm" inputMode="decimal" value={euro} onChange={(e) => setEuro(e.target.value)} />
      </td>
      <td>
        <input aria-label={de.dash.unitNote} className="form-control form-control-sm" value={unitNote} onChange={(e) => setUnitNote(e.target.value)} />
      </td>
      <td>
        <input aria-label={de.dash.active} type="checkbox" className="form-check-input" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
      </td>
      <td>
        <button type="button" className="btn btn-sm btn-primary" onClick={save}>{de.dash.save}</button>
        {msg && <span className="small ms-2">{msg}</span>}
      </td>
    </tr>
  );
}

export default function ServicesAdmin() {
  const { data, error, loading } = useAsync(fetchAllServices);
  return (
    <>
      <h1>{de.dash.servicesTitle}</h1>
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {data && (
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr><th>{de.services.title}</th><th>{de.dash.priceEuro}</th><th>{de.dash.unitNote}</th><th>{de.dash.active}</th><th /></tr>
            </thead>
            <tbody>{data.map((s) => <Row key={s.id} service={s} />)}</tbody>
          </table>
        </div>
      )}
    </>
  );
}
