import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import deAt from '@fullcalendar/core/locales/de-at';
import { useAsync } from '../../hooks/useAsync';
import { de } from '../../i18n/de-AT';
import { fetchAllDogs, fetchAllInquiries, fetchAllServices, fetchDaysOff, fetchStatusTerms } from '../../services/owner';

// "2026-12-05 10:00:00" -> "2026-12-05T10:00:00" (ISO za FullCalendar, lokalno vrijeme)
const iso = (v) => (v ? v.replace(' ', 'T') : undefined);
// FullCalendar ima ekskluzivni kraj za cjelodnevne događaje: "do" + 1 dan
const nextDay = (ymd) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const n = new Date(y, m - 1, d + 1);
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
};

export default function Calendar() {
  const { data, error, loading } = useAsync(async () => {
    const terms = await fetchStatusTerms();
    const [inquiries, dogs, services, daysOff] = await Promise.all([fetchAllInquiries(terms), fetchAllDogs(), fetchAllServices(), fetchDaysOff()]);
    const dogName = Object.fromEntries(dogs.map((d) => [d.id, d.name]));
    const serviceName = Object.fromEntries(services.map((s) => [s.id, s.title]));
    const booked = inquiries
      .filter((q) => q.status === 'bestaetigt')
      .map((q) => ({ id: String(q.id), title: `${serviceName[q.serviceId] || q.title} – ${dogName[q.dogId] || ''}`, start: iso(q.startAt), end: iso(q.endAt) !== iso(q.startAt) ? iso(q.endAt) : undefined }));
    const off = daysOff.map((d) => ({ id: `off-${d.id}`, title: d.note || '', start: d.dateFrom, end: nextDay(d.dateTo), display: 'background', color: '#adb5bd', allDay: true }));
    return [...booked, ...off];
  });

  return (
    <>
      <h1>{de.dash.calendarTitle}</h1>
      <p className="text-muted small">{de.dash.calendarHint}</p>
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {data && <FullCalendar plugins={[dayGridPlugin]} initialView="dayGridMonth" locale={deAt} firstDay={1} events={data} height="auto" eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }} />}
    </>
  );
}
