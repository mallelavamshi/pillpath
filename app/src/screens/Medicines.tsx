import { useState } from 'react';
import { addMedicine, removeMedicine, resetDemo } from '../relate/client';
import { useGraph, type Med } from '../state';
import { Disclaimer, Header } from '../ui/bits';
import { doctorLabel, lineColor } from '../ui/colors';
import { ProductSearch, type Hit } from '../ui/ProductSearch';

export default function Medicines() {
  const { meds, doctors, refresh } = useGraph();
  const [adding, setAdding] = useState<Hit | null>(null);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function change(run: () => Promise<void>, done: () => string) {
    setBusy(true);
    try {
      await run();
      await refresh();
      setNote(done());
    } catch (e) {
      setNote(`That did not work: ${e instanceof Error ? e.message : String(e)}.`);
    } finally {
      setBusy(false);
    }
  }

  const byDoctor = doctors.map((d) => ({ d, items: meds.filter((m) => m.doctor === d.id) })).filter((g) => g.items.length);

  return (
    <div>
      <Header title="His medicines">
        <button type="button" onClick={() => { setOpen(true); setAdding(null); }} className="rounded-full bg-ink px-4 py-2 text-[15px] font-bold text-white">
          Add
        </button>
      </Header>

      {note && (
        <p role="status" className="mx-4 mb-2 rounded-2xl bg-white p-3 text-[15px] shadow-lift">
          {note} The findings are up to date.
        </p>
      )}

      {open && (
        <div className="mx-4 mb-4 rounded-3xl bg-white p-4 shadow-lift">
          {!adding ? (
            <ProductSearch autoFocus label="Add a medicine, food or supplement" placeholder="e.g. Aleve, St. John's wort" onPick={setAdding} />
          ) : (
            <div>
              <p className="font-bold">{adding.name}</p>
              <p className="text-[14px] text-ink-soft">Who prescribed it?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {doctors.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      change(
                        () => addMedicine(adding.id, d.id, ''),
                        () => `Added ${adding.name}.`,
                      ).then(() => { setOpen(false); setAdding(null); })
                    }
                    className="flex items-center gap-2 rounded-full border-2 border-rule bg-white px-3 py-2 text-[15px] font-semibold"
                  >
                    <span className="h-3 w-3 rounded-full" style={{ background: lineColor(d.id) }} />
                    {doctorLabel(d.name, d.specialty)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button type="button" onClick={() => setOpen(false)} className="mt-3 text-[15px] text-ink-soft underline">
            Cancel
          </button>
        </div>
      )}

      {byDoctor.length === 0 && (
        <div className="px-4 text-center">
          <img src="./empty.webp" alt="" className="mx-auto w-56" />
          <p className="text-[19px] font-bold">No medicines yet</p>
          <p className="text-ink-soft">Add each pill bottle, store-bought medicine and supplement he takes.</p>
        </div>
      )}

      <div className="space-y-5 px-4">
        {byDoctor.map(({ d, items }) => (
          <section key={d.id} aria-label={d.name}>
            <h2 className="flex items-center gap-2 px-1 text-[15px] font-bold text-ink-soft">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: lineColor(d.id) }} />
              {doctorLabel(d.name, d.specialty)}
            </h2>
            <ul className="mt-2 divide-y divide-ink/[.07] overflow-hidden rounded-[22px] bg-white shadow-lift" style={{ boxShadow: `inset 5px 0 0 ${lineColor(d.id)}, 0 0 0 1px rgba(27,36,51,.06), 0 12px 32px -18px rgba(27,36,51,.28)` }}>
              {items.map((m) => (
                <MedRow key={m.id} m={m} busy={busy} onRemove={() => change(() => removeMedicine(m.id), () => `Removed ${m.name}.`)} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="px-4 pt-6">
        <button type="button" disabled={busy} onClick={() => change(resetDemo, () => 'Back to the demo list.')} className="text-[15px] text-ink-soft underline">
          Reset to the demo list
        </button>
      </div>
      <Disclaimer />
    </div>
  );
}

function MedRow({ m, busy, onRemove }: { m: Med; busy: boolean; onRemove: () => void }) {
  return (
    <li className="flex items-center gap-3 py-3 pl-5 pr-3">
      <div className="min-w-0 flex-1">
        <p className="font-bold leading-tight">{m.name}</p>
        <p className="truncate text-[14px] text-ink-soft">
          {m.ingredients.join(', ')}
          {m.dose ? `. ${m.dose}` : ''}
        </p>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={onRemove}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ground text-[18px] text-ink-soft transition-colors hover:bg-sticker-gray"
        aria-label={`Remove ${m.name}`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </li>
  );
}
