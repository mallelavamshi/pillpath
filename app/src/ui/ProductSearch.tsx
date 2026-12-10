import { useEffect, useState } from 'react';
import { Q } from '../findings/queries';
import { query } from '../relate/client';

export type Hit = { id: string; name: string; kind: string; ingredients: string[] };

export const KIND: Record<string, string> = { rx: 'prescription', otc: 'store-bought', brand: 'brand-name medicine', food: 'food', drink: 'drink', herb: 'herbal', generic: 'generic medicine' };

/** Ranks matches: exact name, then names that start with the text, then the rest; within each, the hand-checked
 * catalog and foods before RxNorm brand names before generic ingredient names, shorter names first. */
export function rankHits(hits: Hit[], q: string): Hit[] {
  const tier = (h: Hit) => (h.kind === 'generic' ? 2 : h.kind === 'brand' ? 1 : 0);
  const score = (h: Hit) => {
    const n = h.name.toLowerCase();
    return (n === q ? 0 : n.startsWith(q) ? 10 : 20) + tier(h);
  };
  return [...hits].sort((a, b) => score(a) - score(b) || a.name.length - b.name.length).slice(0, 8);
}

export function ProductSearch({ label, placeholder, onPick, onSubmitText, autoFocus }: {
  label: string;
  placeholder: string;
  onPick: (h: Hit) => void;
  onSubmitText?: (text: string, hits: Hit[]) => void;
  autoFocus?: boolean;
}) {
  const [text, setText] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const q = text.trim().toLowerCase();

  useEffect(() => {
    if (q.length < 2) {
      setHits([]);
      return;
    }
    let live = true;
    const t = setTimeout(() => {
      query<Hit>(Q.search, { q }).then((rows) => live && setHits(rankHits(rows, q)));
    }, 120);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (q) onSubmitText?.(q, hits);
      }}
    >
      <label className="block">
        <span className="text-[15px] font-semibold">{label}</span>
        <input
          autoFocus={autoFocus}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          enterKeyHint="search"
          className="mt-1 w-full rounded-2xl border-2 border-ink bg-white px-4 py-3 text-[19px] placeholder:text-ink-faint"
        />
      </label>
      {hits.length > 0 && (
        <ul className="mt-2 overflow-hidden rounded-2xl bg-white shadow-lift" aria-label="Matches">
          {hits.map((h) => (
            <li key={h.id} className="border-b border-rule last:border-0">
              <button
                type="button"
                onClick={() => {
                  setText('');
                  setHits([]);
                  onPick(h);
                }}
                className="w-full px-4 py-3 text-left"
              >
                <span className="block font-semibold">{h.name}</span>
                <span className="block text-[13px] text-ink-soft">
                  {KIND[h.kind] ?? h.kind}
                  {h.kind !== 'generic' && h.ingredients.length ? `: ${h.ingredients.join(', ')}` : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
