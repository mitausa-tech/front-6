// WordPress vraća HTML entitete u naslovima ("&#038;") i HTML u sadržaju stranica.
// Pretvaramo ih u običan tekst (bez umetanja HTML-a u DOM): nema dangerouslySetInnerHTML.
export function htmlToText(html) {
  if (!html) return '';
  return new DOMParser().parseFromString(html, 'text/html').body.textContent || '';
}

/** Običan tekst -> odlomci (razdvojeni praznim redom). */
export const toParagraphs = (text) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
