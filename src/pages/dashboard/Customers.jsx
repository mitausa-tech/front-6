import { useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { de } from '../../i18n/de-AT';
import { fetchAllDogs, fetchCustomers, updateCustomerPhone, updateDogOwnerFields } from '../../services/owner';
import { dogAgeLabel } from '../../utils/dog';
import { formatDate } from '../../utils/format';

const ownerFields = (source) => ({
  meetAndGreetDone: Boolean(source.meetAndGreetDone),
  compatibleWithMeda: source.compatibleWithMeda || 'pending',
  ownerNotes: source.ownerNotes || '',
});

function DogRow({ dog }) {
  const [today] = useState(() => new Date().toLocaleDateString('sv-SE')); // lokalni datum kao "2026-12-09"
  const [saved, setSaved] = useState(() => ownerFields(dog));
  const [form, setForm] = useState(saved);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    setMsg('');
    try {
      // Šalju se samo polja koja je vlasnica promijenila: starija stranica inače bi vratila upoznavanje
      // koje je u međuvremenu poništila izmjena kupca. Odgovor poslužitelja zatim pokazuje stvarno stanje.
      const changed = Object.fromEntries(Object.entries(form).filter(([key, value]) => value !== saved[key]));
      if (Object.keys(changed).length > 0) {
        const current = ownerFields((await updateDogOwnerFields(dog.id, changed)).acf);
        setSaved(current);
        setForm(current);
      }
      setMsg(de.dash.saved);
    } catch (err) {
      setMsg(err.message);
    }
    setBusy(false);
  };

  return (
    <div className="border rounded p-3 mb-2">
      <h3 className="h6">
        {dog.name}{' '}
        <span className="text-muted fw-normal" title={dog.birthYear ? String(dog.birthYear) : undefined}>
          {[dog.breed, dogAgeLabel(dog.birthYear)].filter(Boolean).join(' · ')}
        </span>
      </h3>
      <p className="small mb-1">
        {[dog.sex && (dog.sex === 'male' ? de.dogs.male : de.dogs.female), dog.neutered && de.dogs.neuteredShort, dog.size && de.dogs.sizes[dog.size]]
          .filter(Boolean)
          .join(' · ')}
        {dog.vaccinatedUntil && (
          <>
            {' · '}
            <span className={dog.vaccinatedUntil < today ? 'text-danger fw-semibold' : undefined}>
              {de.dash.vaccinated} {formatDate(dog.vaccinatedUntil)}
              {dog.vaccinatedUntil < today ? ` ${de.dogs.vaccinatedExpired}` : ''}
            </span>
          </>
        )}
      </p>
      {dog.healthNotes && <p className="small mb-1"><strong>{de.dogs.healthNotes}:</strong> {dog.healthNotes}</p>}
      {dog.behaviorNotes && <p className="small mb-2"><strong>{de.dogs.behaviorNotes}:</strong> {dog.behaviorNotes}</p>}
      <div className="row g-2 align-items-end">
        <div className="col-auto form-check ms-2">
          <input id={`m-${dog.id}`} type="checkbox" className="form-check-input" checked={form.meetAndGreetDone} onChange={(e) => setForm({ ...form, meetAndGreetDone: e.target.checked })} />
          <label className="form-check-label" htmlFor={`m-${dog.id}`}>{de.dash.meetDone}</label>
        </div>
        <div className="col-auto">
          <label className="form-label small mb-0" htmlFor={`c-${dog.id}`}>{de.dash.compat}</label>
          <select id={`c-${dog.id}`} className="form-select form-select-sm" value={form.compatibleWithMeda} onChange={(e) => setForm({ ...form, compatibleWithMeda: e.target.value })}>
            {Object.entries(de.dash.compatOptions).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="col-12 col-md">
          <label className="form-label small mb-0" htmlFor={`n-${dog.id}`}>{de.dash.ownerNotes}</label>
          <textarea id={`n-${dog.id}`} className="form-control form-control-sm" rows={1} value={form.ownerNotes} onChange={(e) => setForm({ ...form, ownerNotes: e.target.value })} />
        </div>
        <div className="col-auto">
          <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={save}>{de.dash.save}</button>
        </div>
      </div>
      {msg && <div className="small mt-1">{msg}</div>}
    </div>
  );
}

/** Telefon kupca: kupac ga upiše pri registraciji, poslije ga mijenja samo vlasnica. */
function PhoneEdit({ customer }) {
  const [saved, setSaved] = useState(customer.phone);
  const [value, setValue] = useState(customer.phone);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    setMsg('');
    try {
      const updated = (await updateCustomerPhone(customer.id, value.trim())).phone || '';
      setSaved(updated);
      setValue(updated);
      setMsg(de.dash.saved);
    } catch (err) {
      setMsg(err.code === 'invalid_phone' ? de.dash.phoneInvalid : err.message);
    }
    setBusy(false);
  };
  return (
    <div className="row g-2 align-items-end mb-2">
      <div className="col-auto">
        <label className="form-label small mb-0" htmlFor={`p-${customer.id}`}>{de.dash.phone}</label>
        <input id={`p-${customer.id}`} type="tel" className="form-control form-control-sm" maxLength={30} value={value} onChange={(e) => setValue(e.target.value)} />
      </div>
      <div className="col-auto">
        <button type="button" className="btn btn-sm btn-outline-primary" disabled={busy || value.trim() === saved} onClick={save}>{de.dash.save}</button>
      </div>
      {msg && <div className="col-auto small">{msg}</div>}
    </div>
  );
}

export default function Customers() {
  const { data, error, loading } = useAsync(async () => {
    const [customers, dogs] = await Promise.all([fetchCustomers(), fetchAllDogs()]);
    return { customers: Object.values(customers), dogs };
  });
  return (
    <>
      <h1>{de.dash.customersTitle}</h1>
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {data?.customers.map((c) => {
        const dogs = data.dogs.filter((d) => d.ownerId === c.id);
        return (
          <section key={c.id} className="mb-4">
            <h2 className="h5">{c.name} <small className="text-muted">{c.email}</small></h2>
            <PhoneEdit customer={c} />
            {dogs.length === 0 ? <p className="small text-muted">{de.dash.noDogs}</p> : dogs.map((d) => <DogRow key={d.id} dog={d} />)}
          </section>
        );
      })}
    </>
  );
}
