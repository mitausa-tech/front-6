import { useState } from 'react';
import Picture from '../../components/Picture';
import { useAsync } from '../../hooks/useAsync';
import { de } from '../../i18n/de-AT';
import { createDog, getDogs, updateDog } from '../../services/customer';
import { dogAgeLabel } from '../../utils/dog';
import { formatDate } from '../../utils/format';

const EMPTY = { name: '', breed: '', birthYear: '', sex: 'female', neutered: false, size: '', vaccinatedUntil: '', healthNotes: '', behaviorNotes: '' };

function DogForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState({ ...EMPTY, ...initial, birthYear: initial?.birthYear || '', vaccinatedUntil: initial?.vaccinatedUntil || '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      // Samo polja koja kupac smije mijenjati (backend ionako ignorira polja „samo owner“).
      const body = { ...form, name: form.name.trim() };
      if (initial?.id) await updateDog(initial.id, body);
      else await createDog(body);
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card card-body mb-3">
      {(initial?.meetAndGreetDone || initial?.compatibleWithMeda === 'yes') && (
        <div className="alert alert-warning">{de.dogs.reapproval}</div>
      )}
      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label" htmlFor="d-name">{de.dogs.name}</label>
          <input id="d-name" className="form-control" required maxLength={60} value={form.name} onChange={set('name')} />
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="d-breed">{de.dogs.breed}</label>
          <input id="d-breed" className="form-control" maxLength={80} value={form.breed} onChange={set('breed')} />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="d-year">{de.dogs.birthYear}</label>
          <input id="d-year" type="number" min="1990" max={new Date().getFullYear()} className="form-control" value={form.birthYear} onChange={set('birthYear')} />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="d-sex">{de.dogs.sex}</label>
          <select id="d-sex" className="form-select" value={form.sex} onChange={set('sex')}>
            <option value="female">{de.dogs.female}</option>
            <option value="male">{de.dogs.male}</option>
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="d-size">{de.dogs.size}</label>
          <select id="d-size" className="form-select" value={form.size} onChange={set('size')}>
            <option value="">–</option>
            {Object.entries(de.dogs.sizes).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="d-vacc">{de.dogs.vaccinatedUntil}</label>
          <input id="d-vacc" type="date" className="form-control" value={form.vaccinatedUntil} onChange={set('vaccinatedUntil')} />
        </div>
        <div className="col-md-6 d-flex align-items-end">
          <div className="form-check">
            <input id="d-neutered" type="checkbox" className="form-check-input" checked={form.neutered} onChange={set('neutered')} />
            <label className="form-check-label" htmlFor="d-neutered">{de.dogs.neutered}</label>
          </div>
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="d-health">{de.dogs.healthNotes}</label>
          <textarea id="d-health" className="form-control" rows={2} maxLength={2000} value={form.healthNotes} onChange={set('healthNotes')} />
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="d-behavior">{de.dogs.behaviorNotes}</label>
          <textarea id="d-behavior" className="form-control" rows={2} maxLength={2000} value={form.behaviorNotes} onChange={set('behaviorNotes')} />
        </div>
      </div>
      {error && (
        <div className="alert alert-danger mt-3 mb-0" role="alert">
          {error}
        </div>
      )}
      <div className="mt-3 d-flex gap-2">
        <button className="btn btn-primary" disabled={busy}>{busy ? de.dogs.saving : de.dogs.save}</button>
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>{de.dogs.cancel}</button>
      </div>
    </form>
  );
}

export default function Dogs() {
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState(null); // null | 'new' | pas
  const { data: dogs, error, loading } = useAsync(getDogs, [version]);
  const done = () => {
    setEditing(null);
    setVersion((v) => v + 1);
  };

  return (
    <>
      <h1>{de.dogs.title}</h1>
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {/* `key`: svaki pas dobiva svoj obrazac, inače bi stanje obrasca prešlo na drugog psa. */}
      {editing && <DogForm key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? null : editing} onSaved={done} onCancel={() => setEditing(null)} />}
      {dogs && dogs.length === 0 && !editing && (
        <div className="empty-state">
          <Picture slot="empty-dogs" />
          <p>{de.dogs.empty}</p>
        </div>
      )}
      {dogs?.map((d) => (
        <div className="card mb-2" key={d.id}>
          <div className="card-body d-flex justify-content-between align-items-start gap-3">
            <div>
              <h2 className="h5 mb-1">{d.name}</h2>
              <p className="mb-1 text-muted small">
                {[d.breed, dogAgeLabel(d.birthYear), d.sex === 'male' ? de.dogs.male : de.dogs.female, d.size && de.dogs.sizes[d.size]].filter(Boolean).join(' · ')}
                {d.vaccinatedUntil ? ` · ${de.dogs.vaccinatedUntil} ${formatDate(d.vaccinatedUntil)}` : ''}
              </p>
              <span className={`badge ${d.compatibleWithMeda === 'yes' ? 'text-bg-success' : d.compatibleWithMeda === 'no' ? 'text-bg-danger' : 'text-bg-secondary'}`}>
                {de.dogs.compat[d.compatibleWithMeda] || de.dogs.compat.pending}
              </span>
            </div>
            {!editing && (
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditing(d)}>{de.dogs.edit}</button>
            )}
          </div>
        </div>
      ))}
      {!editing && (
        <button type="button" className="btn btn-primary mt-2" onClick={() => setEditing('new')}>{de.dogs.add}</button>
      )}
    </>
  );
}
