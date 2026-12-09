import { slots } from '../assets/images/slots';
import { de } from '../i18n/de-AT';

/**
 * Slika za zadani slot iz `assets/images/slots.js`.
 * Alt tekst dolazi iz i18n (de.images); slot bez alt ključa je dekorativan (alt="").
 * `eager` samo za sliku iznad pregiba (hero); sve ostalo je lazy.
 */
export default function Picture({ slot, className = '', eager = false, alt }) {
  const s = slots[slot];
  if (!s) return null;
  const text = alt ?? (s.alt ? de.images[s.alt] : '');
  return (
    <img
      className={`pic ratio-${s.ratio.replace(/\s*\/\s*/, '-')} ${className}`.trim()}
      src={s.src}
      width={s.width}
      height={s.height}
      alt={text}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}
