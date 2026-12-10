import { useState } from 'react';
import { NOT_FOUND, NOT_IN_DATA } from '../findings/copy';
import { Q } from '../findings/queries';
import { canHave } from '../findings/run';
import type { Finding } from '../findings/types';
import { PATIENT, addMedicine } from '../relate/client';
import { useGraph } from '../state';
import { CypherToggle, Disclaimer, Header } from '../ui/bits';
import { ProductSearch, type Hit } from '../ui/ProductSearch';
import { FindingCard, URGENT } from './Today';

const TRY = ['Grapefruit juice', "St. John's wort", 'Advil', 'NyQuil Cold & Flu', 'Melatonin', 'Alcohol (beer, wine, spirits)'];

type Result = { name: string; hit?: Hit; findings: Finding[] } | { name: string; missing: true };

export default function CanHave() {
  const { refresh, meds } = useGraph();
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState<string | null>(null);

  async function check(name: string, hit?: Hit) {
    setBusy(true);
    setAdded(null);
    try {
      setResult({ name, hit, findings: await canHave(PATIENT, name) });
    } finally {
      setBusy(false);
    }
  }

  const onList = result && 'findings' in result && meds.some((m) => m.name.toLowerCase() === result.name.toLowerCase());
  const serious = result && 'findings' in result ? result.findings.filter((f) => URGENT.has(f.severity)) : [];

  return (
    <div>
      <Header title="Can he have this?" />
      <div className="px-4">
        <p className="text-[15px] leading-snug text-ink-soft">Check a medicine, food, drink or supplement against everything he takes, before he takes it. Works offline.</p>
        <div className="mt-4">
          <ProductSearch
            label="What is he about to take?"
            placeholder="e.g. grapefruit juice"
            onPick={(h) => check(h.name, h)}
            onSubmitText={(text, hits) => {
              const exact = hits.find((h) => h.name.toLowerCase() === text);
              if (exact) check(exact.name, exact);
              else if (hits[0]) check(hits[0].name, hits[0]);
              else setResult({ name: text, missing: true });
            }}
          />
        </div>
        {!result && (
          <div className="mt-4 flex flex-wrap gap-2" aria-label="Try one">
            {TRY.map((t) => (
              <button key={t} type="button" onClick={() => check(t)} className="rounded-full border-2 border-rule bg-white px-3 py-1.5 text-[15px] font-semibold">
                {t}
              </button>
            ))}
          </div>
        )}

        {busy && <p className="mt-6" role="status">Checking…</p>}

        {result && !busy && (
          <div className="mt-6 space-y-3" aria-live="polite">
            {'missing' in result ? (
              <Verdict tone="unknown" title={`"${result.name}"`} text={NOT_IN_DATA} />
            ) : result.findings.length === 0 ? (
              <Verdict tone="clear" title={result.name} text={NOT_FOUND} />
            ) : (
              <>
                <Verdict
                  tone={serious.length ? 'stop' : 'ask'}
                  title={result.name}
                  text={
                    serious.length
                      ? `Check first: ${serious.length} serious ${serious.length === 1 ? 'problem' : 'problems'} with what he already takes.`
                      : `Ask first: ${result.findings.length} possible ${result.findings.length === 1 ? 'problem' : 'problems'} with what he already takes.`
                  }
                />
                {result.findings.map((f) => (
                  <FindingCard key={f.key} f={f} />
                ))}
              </>
            )}
            {'findings' in result && (
              <>
                <CypherToggle cypher={Q.canHave} params={{ patient: PATIENT, q: result.name.toLowerCase() }} />
                {result.hit && !onList && (
                  <button
                    type="button"
                    onClick={async () => {
                      await addMedicine(result.hit!.id, 'self', '');
                      await refresh();
                      setAdded(result.name);
                    }}
                    className="w-full rounded-2xl border-2 border-ink px-4 py-3 font-bold"
                    disabled={added === result.name}
                  >
                    {added === result.name ? `Added ${result.name} to his list` : 'He takes this: add it to his list'}
                  </button>
                )}
              </>
            )}
            <button type="button" onClick={() => setResult(null)} className="text-[15px] text-ink-soft underline">
              Check something else
            </button>
          </div>
        )}
      </div>
      <Disclaimer />
    </div>
  );
}

function Verdict({ tone, title, text }: { tone: 'stop' | 'ask' | 'clear' | 'unknown'; title: string; text: string }) {
  const cls = {
    stop: 'bg-sticker-red text-white',
    ask: 'bg-sticker-yellow text-ink',
    clear: 'bg-white text-ink border-2 border-ink',
    unknown: 'bg-sticker-gray text-ink',
  }[tone];
  return (
    <div className={`rounded-3xl p-5 ${cls}`}>
      <p className="text-[24px] font-bold leading-tight">{title}</p>
      <p className="mt-1 text-[17px] leading-snug">{text}</p>
    </div>
  );
}
