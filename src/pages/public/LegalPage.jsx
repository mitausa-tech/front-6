import { de } from '../../i18n/de-AT';
import { useAsync } from '../../hooks/useAsync';
import { fetchPage } from '../../services/content';
import { toParagraphs } from '../../utils/text';

// Impressum, Datenschutz, AGB: tekst dolazi iz WordPress stranice kao običan tekst.
// Pravne tekstove ne piše model: dok ih odvjetnik ne dostavi, prikazuje se napomena.
export default function LegalPage({ slug, title }) {
  const { data, loading } = useAsync(() => fetchPage(slug), [slug]);
  const paragraphs = data ? toParagraphs(data.text) : [];
  return (
    <>
      <h1>{title}</h1>
      {loading && <p className="text-muted">{de.common.loading}</p>}
      {!loading && paragraphs.length === 0 && <p className="text-muted">{de.legal.pending}</p>}
      {paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </>
  );
}
