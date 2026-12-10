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
            <h2 className="flex items-center gap-2 font-bold">
              <span className="h-3 w-10 rounded-full" style={{ background: lineColor(d.id) }} />
              {doctorLabel(d.name, d.specialty)}
            </h2>
            <ul className="mt-2 space-y-2">
              {items.map((m) => (
                <MedRow key={m.id} m={m} color={lineColor(d.id)} busy={busy} onRemove={() => change(() => removeMedicine(m.id), () => `Removed ${m.name}.`)} />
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

function MedRow({ m, color, busy, onRemove }: { m: Med; color: string; busy: boolean; onRemove: () => void }) {
  return (
    <li className="flex items-start gap-3 rounded-2xl bg-white p-3 shadow-lift" style={{ borderLeft: `6px solid ${color}` }}>
      <div className="flex-1">
        <p className="font-bold leading-tight">{m.name}</p>
        <p className="text-[14px] text-ink-soft">{m.ingredients.join(', ')}</p>
        {m.dose && <p className="text-[14px]">{m.dose}</p>}
      </div>
      <button type="button" disabled={busy} onClick={onRemove} className="rounded-full px-2 py-1 text-[14px] text-ink-soft underline" aria-label={`Remove ${m.name}`}>
        Remove
      </button>
    </li>
  );
}
