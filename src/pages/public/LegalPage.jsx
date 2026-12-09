import Blocks from '../../components/Blocks';
import { de } from '../../i18n/de-AT';
import { useAsync } from '../../hooks/useAsync';
import { fetchPage } from '../../services/content';

// Impressum, Datenschutz, AGB: tekst dolazi iz WordPress stranice kao blokovi običnog teksta (prijelomi ostaju).
// Pravne tekstove ne piše model: dok ih odvjetnik ne dostavi, prikazuje se napomena.
// Ako se stranica ne može učitati (WordPress nedostupan), to se kaže izričito, a ne „wird noch ergänzt“.
export default function LegalPage({ slug, title }) {
  const { data, error, loading } = useAsync(() => fetchPage(slug), [slug]);
  const blocks = data?.blocks ?? [];
  return (
    <>
      <h1>{title}</h1>
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {error && (
        <div className="alert alert-danger" role="alert">
          {de.legal.loadError}
        </div>
      )}
      {!loading && !error && blocks.length === 0 && <p className="text-muted">{de.legal.pending}</p>}
      <Blocks blocks={blocks} />
    </>
  );
}
