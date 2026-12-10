import { useEffect, useState } from 'react';
import { getFindings } from './findings/run';
import type { Finding } from './findings/types';
import { onProgress } from './relate/client';
import type { Progress } from './relate/protocol';

export default function App() {
  const [p, setP] = useState<Progress | null>(null);
  const [f, setF] = useState<Finding[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const off = onProgress(setP);
    const t = performance.now();
    getFindings('walter').then((x) => { setF(x); (window as unknown as { __ms: number }).__ms = Math.round(performance.now() - t); }, (e) => setErr(String(e)));
    return off;
  }, []);
  return (
    <main className="p-4 font-sans">
      <p>{p ? `${p.stage} ${p.pct}% ${p.mode ?? ''}` : 'starting'}</p>
      {err && <p className="text-red-700">{err}</p>}
      <ol>{f?.map((x) => <li key={x.key}>[{x.severity}] {x.title} — {x.prescribers.map((d) => d.name).join(', ')} ({x.path.nodes.length} nodes)</li>)}</ol>
    </main>
  );
}
