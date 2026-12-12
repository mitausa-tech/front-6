// WordPress vraća HTML entitete u naslovima ("&#038;") i HTML u sadržaju stranica.
// Pretvaramo ih u običan tekst (bez umetanja HTML-a u DOM): nema dangerouslySetInnerHTML.
export function htmlToText(html) {
  if (!html) return '';
  return new DOMParser().parseFromString(html, 'text/html').body.textContent || '';
}

/** Tekst elementa s prijelomima redaka (`<br>` postaje novi redak). */
function textWithBreaks(el) {
  const copy = el.cloneNode(true);
  copy.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  return (copy.textContent || '').trim();
}

/**
 * Sadržaj WordPress stranice (HTML) -> blokovi { type: 'heading' | 'paragraph' | 'item', text }.
 * Prijelomi odlomaka i redaka ostaju, a HTML se nikad ne umeće u DOM (blokovi su običan tekst).
 */
export function htmlToBlocks(html) {
  if (!html) return [];
  const body = new DOMParser().parseFromString(html, 'text/html').body;
  const blocks = [];
  const add = (type, text) => {
    if (text) blocks.push({ type, text });
  };
  const walk = (parent) => {
    for (const node of parent.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        (node.textContent || '').split(/\n\s*\n/).forEach((part) => add('paragraph', part.trim()));
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const tag = node.tagName.toLowerCase();
        if (/^h[1-6]$/.test(tag)) add('heading', textWithBreaks(node));
        else if (tag === 'li') add('item', textWithBreaks(node));
        else if (['ul', 'ol', 'div', 'section', 'blockquote'].includes(tag)) walk(node);
        else add('paragraph', textWithBreaks(node));
      }
    }
  };
  walk(body);
  return blocks;
}
