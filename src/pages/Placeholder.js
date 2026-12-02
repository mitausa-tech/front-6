import { de } from '../i18n/de-AT';

// Privremena stranica dok se prava ne izgradi u fazi 7.
export default function Placeholder({ title }) {
  return (
    <>
      <h1>{title}</h1>
      <p className="text-muted">{de.common.comingSoon}</p>
    </>
  );
}
