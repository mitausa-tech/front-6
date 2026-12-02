import { useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { de } from '../../i18n/de-AT';
import { createDayOff, deleteDayOff, fetchDaysOff } from '../../services/owner';
import { formatDate } from '../../utils/format';

export default function DaysOff() {
  const [version, setVersion] = useState(0);
  const [form, setForm] = useState({ dateFrom: '', dateTo: '', note: '' });
  const [error, setError] = useState('');
  const { data, error: loadError, loading } = useAsync(fetchDaysOff, [version]);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const add = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await createDayOff(form);
      setForm({ dateFrom: '', dateTo: '', note: '' });
      setVersion((v) => v + 1);
    } catch (err) {
      setError(err.message);
    }
  };
  const remove = async (id) => {
    setError('');
    try {
      await deleteDayOff(id);
    } catch (err) {
      setError(err.message);
    }
    setVersion((v) => v + 1);
  };

  return (
    <>
      <h1>{de.dash.daysOffTitle}</h1>
      <form onSubmit={add} className="row g-2 align-items-end mb-3">
        <div className="col-auto">
          <label className="form-label small mb-0" htmlFor="o-from">{de.dash.from}</label>
          <input id="o-from" type="date" className="form-control" required value={form.dateFrom} onChange={set('dateFrom')} />
        </div>
        <div className="col-auto">
          <label className="form-label small mb-0" htmlFor="o-to">{de.dash.to}</label>
          <input id="o-to" type="date" className="form-control" min={form.dateFrom} value={form.dateTo} onChange={set('dateTo')} />
        </div>
        <div className="col-12 col-md">
          <label className="form-label small mb-0" htmlFor="o-note">{de.dash.note}</label>
          <input id="o-note" className="form-control" maxLength={100} value={form.note} onChange={set('note')} />
        </div>
        <div className="col-auto"><button className="btn btn-primary">{de.dash.add}</button></div>
      </form>
      {(error || loadError) && <div className="alert alert-danger" role="alert">{error || loadError}</div>}
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {data && data.length === 0 && <p>{de.dash.noDaysOff}</p>}
      <ul className="list-group">
        {data?.map((d) => (
          <li key={d.id} className="list-group-item d-flex justify-content-between align-items-center">
            <span>
              {formatDate(d.dateFrom)}{d.dateTo !== d.dateFrom ? ` – ${formatDate(d.dateTo)}` : ''}{d.note ? ` · ${d.note}` : ''}
            </span>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(d.id)}>{de.dash.remove}</button>
          </li>
        ))}
      </ul>
    </>
  );
}
