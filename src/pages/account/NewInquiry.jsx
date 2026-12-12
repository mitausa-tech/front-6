import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { de } from '../../i18n/de-AT';
import { fetchAvailability, fetchPriceUnits, fetchServices } from '../../services/content';
import { createInquiry, getDogs } from '../../services/customer';
import { estimatePriceCents } from '../../utils/estimate';
import { formatPrice, toIsoDate } from '../../utils/format';
import { VerifyBanner } from './Account';

// Backend (dogsitter/v1/my/inquiries) provodi sva pravila i vraća 409 ako se zaobiđe ovo sučelje.
// Ovdje se samo sakrivaju usluge koje pas još ne smije birati (UX), pokazuje procjena cijene i upozorava na slobodne dane
// i već potvrđene termine (javni /availability). Slobodni dani blokiraju slanje, a zauzeti dani samo upozoravaju
// (vlasnica još nije odlučila zabranjuje li se dvostruka rezervacija).
const nowForInput = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export default function NewInquiry() {
  const { emailVerified } = useAuth();
  const navigate = useNavigate();
  const { data, error, loading } = useAsync(async () => {
    const [dogs, services, units] = await Promise.all([getDogs(), fetchServices(), fetchPriceUnits()]);
    return { dogs, services, units };
  });
  const [form, setForm] = useState({ dogId: '', serviceId: '', startAt: '', endAt: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [minStart] = useState(nowForInput);
  const [fetched, setFetched] = useState({ key: '', daysOff: [], booked: [] });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // Dostupnost za odabrani raspon; odgovor se pamti uz ključ raspona, pa zastarjeli odgovor nikad ne vrijedi za novi odabir.
  const startDay = toIsoDate(form.startAt);
  const endDay = toIsoDate(form.endAt) || startDay;
  const rangeKey = startDay && endDay >= startDay ? `${startDay}|${endDay}` : '';
  useEffect(() => {
    if (!rangeKey) return undefined;
    let cancelled = false;
    fetchAvailability(startDay, endDay)
      .then((a) => {
        if (!cancelled) setFetched({ key: rangeKey, ...a });
      })
      .catch(() => {}); // dostupnost je samo pomoć: backend svejedno provjerava pri slanju
    return () => {
      cancelled = true;
    };
  }, [rangeKey, startDay, endDay]);
  const availability = rangeKey && fetched.key === rangeKey ? fetched : null;
  const dayOffHit = (availability?.daysOff.length ?? 0) > 0;
  const bookedHit = (availability?.booked.length ?? 0) > 0;

  if (loading) return <p className="text-muted">{de.common.loading}</p>;
  if (error) return <div className="alert alert-danger" role="alert">{error}</div>;

  const dog = data.dogs.find((d) => String(d.id) === String(form.dogId));
  const mayBookAll = Boolean(dog?.meetAndGreetDone && dog?.compatibleWithMeda === 'yes');
  const services = data.services.filter((s) => !s.requiresMeetAndGreet || mayBookAll);
  const hidden = dog && services.length < data.services.length;
  const selected = data.services.find((s) => String(s.id) === String(form.serviceId));
  const estimate = selected ? estimatePriceCents({ priceCents: selected.priceCents, unit: data.units[selected.unitId]?.slug }, form.startAt, form.endAt) : null;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      await createInquiry({
        dogId: Number(form.dogId),
        serviceId: Number(form.serviceId),
        startAt: form.startAt,
        endAt: form.endAt || undefined,
        message: form.message,
      });
      navigate('/konto/anfragen');
    } catch (err) {
      setFormError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="row">
      <div className="col-md-8 col-lg-6">
        <h1 className="page-title">{de.newInquiry.title}</h1>
        <VerifyBanner />
        {data.dogs.length === 0 ? (
          <p>
            {de.newInquiry.needDog} <Link to="/konto/hunde">{de.newInquiry.addDog}</Link>
          </p>
        ) : (
          <form className="page-card" onSubmit={submit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="q-dog">{de.newInquiry.dog}</label>
              <select id="q-dog" className="form-select" required value={form.dogId} onChange={(e) => setForm({ ...form, dogId: e.target.value, serviceId: '' })}>
                <option value="">–</option>
                {data.dogs.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="q-service">{de.newInquiry.service}</label>
              <select id="q-service" className="form-select" required disabled={!dog} value={form.serviceId} onChange={set('serviceId')}>
                <option value="">–</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.priceCents === 0 ? de.services.free : formatPrice(s.priceCents)})
                  </option>
                ))}
              </select>
              {hidden && <div className="form-text">{de.newInquiry.hiddenInfo}</div>}
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="q-start">{de.newInquiry.start}</label>
              <input id="q-start" type="datetime-local" className="form-control" required min={minStart} value={form.startAt} onChange={set('startAt')} />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="q-end">{de.newInquiry.end}</label>
              <input id="q-end" type="datetime-local" className="form-control" min={form.startAt} value={form.endAt} onChange={set('endAt')} />
            </div>
            {dayOffHit && <div className="alert alert-danger" role="alert">{de.newInquiry.dayOff}</div>}
            {!dayOffHit && bookedHit && <div className="alert alert-warning" role="status">{de.newInquiry.booked}</div>}
            {estimate !== null && (
              <p className="mb-3" role="status">
                <strong>{de.newInquiry.estimate(formatPrice(estimate))}</strong>
                <br />
                <small className="text-muted">{de.newInquiry.estimateNote}</small>
              </p>
            )}
            <p className="small text-muted">{de.newInquiry.cancelPolicy}</p>
            <div className="mb-3">
              <label className="form-label" htmlFor="q-msg">{de.newInquiry.message}</label>
              <textarea id="q-msg" className="form-control" rows={3} maxLength={2000} value={form.message} onChange={set('message')} />
            </div>
            {formError && <div className="alert alert-danger" role="alert">{formError}</div>}
            <button className="btn btn-primary" disabled={busy || !emailVerified || dayOffHit}>
              {busy ? de.newInquiry.submitting : de.newInquiry.submit}
            </button>
            {!emailVerified && <div className="form-text">{de.newInquiry.needVerify}</div>}
          </form>
        )}
      </div>
    </div>
  );
}
