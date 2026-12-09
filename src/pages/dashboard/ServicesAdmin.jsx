import { useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { de } from '../../i18n/de-AT';
import { fetchAllServices, updateService } from '../../services/owner';
import { parsePriceToCents, priceToInput } from '../../utils/format';

function Row({ service }) {
  const [euro, setEuro] = useState(priceToInput(service.priceCents));
  const [unitNote, setUnitNote] = useState(service.unitNote);
  const [isActive, setIsActive] = useState(service.isActive);
  const [msg, setMsg] = useState('');

  const save = async () => {
    // "1.800,00" (de-AT) ne smije postati € 1,80: parsiranje je strogo, a neispravan unos se odbija.
    const cents = parsePriceToCents(euro);
    if (cents === null) {
      setMsg(de.dash.priceInvalid);
      return;
    }
    try {
      await updateService(service, { priceCents: cents, unitNote, isActive });
      setEuro(priceToInput(cents));
      setMsg(de.dash.saved);
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <tr>
      <td>{service.title}</td>
      <td className="col-price">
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
