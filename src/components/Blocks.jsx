// Prikaz sadržaja stranice iz `htmlToBlocks`: sve je običan tekst, prijelomi redaka ostaju (CSS `pre-line`).
export default function Blocks({ blocks }) {
  const out = [];
  let items = [];
  const flush = () => {
    if (items.length) out.push(<ul key={`ul-${out.length}`}>{items}</ul>);
    items = [];
  };
  blocks.forEach((b, i) => {
    if (b.type === 'item') {
      items.push(<li key={i} className="pre-line">{b.text}</li>);
      return;
    }
    flush();
    out.push(b.type === 'heading' ? <h2 key={i} className="h5">{b.text}</h2> : <p key={i} className="pre-line">{b.text}</p>);
  });
  flush();
  return <>{out}</>;
}
