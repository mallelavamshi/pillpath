import { useEffect, useMemo, useState } from 'react';
import { Q } from '../findings/queries';
import { PATIENT, query } from '../relate/client';
import { useGraph } from '../state';
import { CypherToggle, Disclaimer, Header } from '../ui/bits';
import { lineColor } from '../ui/colors';

type NRow = { doctor: string; doctorName: string; specialty: string; product: string; productName: string; ingredient: string };
type IRow = { a: string; b: string; level: string };
type Station = { name: string; doctor: string; a: number; x: number; y: number; products: string[] };

const C = 230;
const R = 112;
const LEVEL: Record<string, { color: string; width: number; opacity: number }> = {
  Major: { color: '#D7262E', width: 3.5, opacity: 0.95 },
  Moderate: { color: '#F07D1A', width: 1.8, opacity: 0.8 },
  Minor: { color: '#8A94A6', width: 1, opacity: 0.45 },
  Unknown: { color: '#8A94A6', width: 1, opacity: 0.3 },
};
const RANK = ['Major', 'Moderate', 'Minor', 'Unknown'];
const at = (r: number, a: number) => ({ x: C + r * Math.cos(a), y: C + r * Math.sin(a) });

/** One ring, like a circle line: each doctor is a coloured segment, his ingredients are its stations, interactions are chords. */
export function layout(rows: NRow[], order: string[]) {
  const groups = new Map<string, string[]>();
  const owner = new Map<string, string>();
  const ids = [...new Set(rows.map((r) => r.doctor))].sort((a, b) => (order.indexOf(a) + 99 * +(order.indexOf(a) < 0)) - (order.indexOf(b) + 99 * +(order.indexOf(b) < 0)));
  for (const id of ids) groups.set(id, []);
  for (const r of rows) {
    if (owner.has(r.ingredient)) continue;
    owner.set(r.ingredient, r.doctor);
    groups.get(r.doctor)!.push(r.ingredient);
  }
  const used = [...groups].filter(([, g]) => g.length);
  const slots = owner.size + used.length;
  const step = (2 * Math.PI) / Math.max(1, slots);
  const stations = new Map<string, Station>();
  const arcs: { doctor: string; from: number; to: number }[] = [];
  let k = 0;
  for (const [doctor, names] of used) {
    const first = k;
    for (const name of names) {
      const a = k * step - Math.PI / 2 + step / 2;
      const products = [...new Set(rows.filter((r) => r.ingredient === name).map((r) => r.productName))];
      stations.set(name, { name, doctor, a, ...at(R, a), products });
      k++;
    }
    arcs.push({ doctor, from: first * step - Math.PI / 2 + step * 0.2, to: (k - 1) * step - Math.PI / 2 + step * 0.8 });
    k++;
  }
  return { stations, arcs };
}

function arcPath(r: number, from: number, to: number) {
  const a = at(r, from);
  const b = at(r, to);
  return `M${a.x},${a.y} A${r},${r} 0 ${to - from > Math.PI ? 1 : 0} 1 ${b.x},${b.y}`;
}

export default function Graph() {
  const { meds, stats, doctors } = useGraph();
  const [rows, setRows] = useState<NRow[]>([]);
  const [chords, setChords] = useState<IRow[]>([]);
  const [focus, setFocus] = useState<string | null>(null);

  useEffect(() => {
    query<NRow>(Q.neighborhood, { patient: PATIENT }).then(setRows);
    query<IRow>(Q.interactions, { patient: PATIENT }).then(setChords);
  }, [meds]);

  const L = useMemo(() => layout(rows, doctors.map((d) => d.id)), [rows, doctors]);
  const touches = (c: IRow) => !focus || c.a === focus || c.b === focus;
  const partners = new Set(chords.filter((c) => focus && touches(c)).flatMap((c) => [c.a, c.b]));
  const focusChords = chords.filter((c) => focus && touches(c));
  const docName = (id: string) => {
    const d = doctors.find((x) => x.id === id);
    return !d ? id : d.specialty === 'Self' ? 'Store shelf' : d.name;
  };

  return (
    <div>
      <Header title="His graph" />
      <p className="px-4 text-[15px] leading-snug text-ink-soft">
        Each doctor is a coloured line; the stops are the ingredients in what they prescribed. Every chord across the middle is a known interaction. Tap a stop.
      </p>
      <div className="px-2">
        <svg viewBox="0 0 460 460" className="w-full" role="img" aria-label="Ring of his doctors' lines and their ingredients, with chords for known interactions">
          {chords.map((c) => {
            const a = L.stations.get(c.a);
            const b = L.stations.get(c.b);
            if (!a || !b) return null;
            const s = LEVEL[c.level] ?? LEVEL.Unknown;
            return (
              <path
                key={`${c.a}-${c.b}`}
                d={`M${a.x},${a.y} Q${C},${C} ${b.x},${b.y}`}
                fill="none"
                stroke={s.color}
                strokeWidth={s.width}
                opacity={touches(c) ? s.opacity : 0.06}
              />
            );
          })}
          {L.arcs.map((g) => (
            <path key={g.doctor} d={arcPath(R, g.from, g.to)} fill="none" stroke={lineColor(g.doctor)} strokeWidth={9} strokeLinecap="round" />
          ))}
          {[...L.stations.values()].map((st) => {
            const deg = (st.a * 180) / Math.PI;
            const flip = Math.cos(st.a) < 0;
            const on = !focus || st.name === focus || partners.has(st.name);
            return (
              <g key={st.name} onClick={() => setFocus(focus === st.name ? null : st.name)} className="cursor-pointer" opacity={on ? 1 : 0.35}>
                <circle cx={st.x} cy={st.y} r={focus === st.name ? 9 : 7} fill={focus === st.name ? '#1B2433' : 'white'} stroke="#1B2433" strokeWidth={3} />
                <text
                  transform={`translate(${C},${C}) rotate(${deg}) translate(${R + 15},0)${flip ? ' rotate(180)' : ''}`}
                  textAnchor={flip ? 'end' : 'start'}
                  dy="0.35em"
                  fontSize={13}
                  fontWeight={focus === st.name ? 700 : 500}
                  fill="#1B2433"
                >
                  {st.name}
                </text>
                <title>{`${st.name}: in ${st.products.join(', ')}`}</title>
              </g>
            );
          })}
        </svg>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 px-4 text-[14px]" aria-label="Doctors' lines">
        {L.arcs.map((g) => (
          <li key={g.doctor} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-[6px] w-6 rounded-full" style={{ background: lineColor(g.doctor) }} /> {docName(g.doctor)}
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap gap-3 px-4 text-[13px] text-ink-soft">
        {Object.entries(LEVEL).slice(0, 3).map(([k, s]) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-[3px] w-6 rounded-full" style={{ background: s.color }} /> {k}
          </span>
        ))}
        <span>
          {chords.length} interactions among his {L.stations.size} ingredients
        </span>
      </div>
      {focus && (
        <div className="mx-4 mt-3 rounded-2xl bg-white p-4 shadow-lift">
          <p className="font-bold">{focus}</p>
          <p className="text-[14px] text-ink-soft">In {L.stations.get(focus)?.products.join(' and ')}</p>
          <ul className="mt-2 text-[15px]">
            {[...focusChords].sort((x, y) => RANK.indexOf(x.level) - RANK.indexOf(y.level)).map((c) => (
              <li key={`${c.a}-${c.b}`}>
                {c.a === focus ? c.b : c.a}: {c.level === 'Unknown' ? 'interaction listed, severity not rated' : c.level.toLowerCase()}
              </li>
            ))}
            {!focusChords.length && <li>No interactions with his other ingredients in the data.</li>}
          </ul>
        </div>
      )}
      <div className="space-y-3 px-4 pt-4">
        <CypherToggle cypher={Q.interactions} params={{ patient: PATIENT }} label="Show the Cypher for the chords" />
        <Console />
        {stats && (
          <p className="text-[13px] text-ink-soft">
            The whole graph in this tab: {stats.nodes.toLocaleString()} nodes and {stats.rels.toLocaleString()} relationships, in Relate running as WebAssembly.
          </p>
        )}
      </div>
      <Disclaimer />
    </div>
  );
}

const EXAMPLES = [
  { label: 'Ibuprofen: worst partners', cypher: "MATCH (:Ingredient {name: 'ibuprofen'})-[r:INTERACTS_WITH]-(x:Ingredient)\nWHERE r.level = 'Major'\nRETURN x.name AS ingredient ORDER BY ingredient LIMIT 25" },
  { label: 'What grapefruit slows', cypher: "MATCH (:Ingredient {name: 'grapefruit juice'})-[:INHIBITS]->(e:Enzyme)<-[s:METABOLIZED_BY]-(x:Ingredient)\nRETURN e.name AS enzyme, x.name AS cleared, s.sensitivity AS sensitivity" },
  { label: 'Store products hiding a sleep aid', cypher: "MATCH (p:Product {kind: 'otc'})-[:CONTAINS]->(i:Ingredient)-[:RAISES_RISK_OF]->(:Effect {name: 'Falls and drowsiness'})\nRETURN p.name AS product, i.name AS ingredient" },
  { label: 'Graph size', cypher: 'MATCH (n) RETURN labels(n)[0] AS label, count(*) AS nodes ORDER BY nodes DESC' },
];

/** Run any Cypher against the graph in this tab. Changes made here last until the page reloads. */
function Console() {
  const [text, setText] = useState(EXAMPLES[0].cypher);
  const [out, setOut] = useState<{ rows: Record<string, unknown>[]; ms: number } | { error: string } | null>(null);
  async function run() {
    const t = performance.now();
    try {
      const rows = await query<Record<string, unknown>>(text);
      setOut({ rows, ms: Math.round(performance.now() - t) });
    } catch (e) {
      setOut({ error: e instanceof Error ? e.message : String(e) });
    }
  }
  const cols = out && 'rows' in out && out.rows[0] ? Object.keys(out.rows[0]) : [];
  return (
    <div className="rounded-2xl bg-white p-4 shadow-lift">
      <p className="font-bold">Ask the graph yourself</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {EXAMPLES.map((e) => (
          <button key={e.label} type="button" onClick={() => setText(e.cypher)} className="rounded-full border-2 border-rule px-3 py-1 text-[13px] font-semibold">
            {e.label}
          </button>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        spellCheck={false}
        aria-label="Cypher query"
        className="mt-3 w-full rounded-xl bg-ink p-3 font-[ui-monospace,monospace] text-[12px] leading-relaxed text-[#E8EEF5]"
      />
      <button type="button" onClick={run} className="mt-2 rounded-full bg-ink px-5 py-2 font-bold text-white">
        Run on this device
      </button>
      {out && 'error' in out && <p className="mt-3 text-[14px] text-sticker-red">{out.error}</p>}
      {out && 'rows' in out && (
        <div className="mt-3 overflow-x-auto">
          <p className="text-[13px] text-ink-soft">
            {out.rows.length} rows in {out.ms} ms
          </p>
          <table className="mt-1 w-full text-left text-[13px]">
            <thead>
              <tr className="border-b-2 border-ink">{cols.map((c) => <th key={c} className="py-1 pr-3">{c}</th>)}</tr>
            </thead>
            <tbody>
              {out.rows.slice(0, 50).map((r, i) => (
                <tr key={i} className="border-b border-rule">
                  {cols.map((c) => (
                    <td key={c} className="py-1 pr-3">{typeof r[c] === 'object' ? JSON.stringify(r[c]) : String(r[c])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
