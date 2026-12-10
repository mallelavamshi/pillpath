import clsx from 'clsx';
import { useEffect, useState, type ReactNode } from 'react';
import { DISCLAIMER, STICKER } from '../findings/copy';
import type { Severity } from '../findings/types';
import { lastRun, onLog, type LogEntry } from '../relate/client';
import type { Params } from '../relate/protocol';

export function Sticker({ severity, className }: { severity: Severity; className?: string }) {
  const s = STICKER[severity];
  return <span className={clsx('inline-block -rotate-1 rounded-md px-2 py-0.5 text-[13px] font-bold shadow-[0_1px_0_rgba(0,0,0,.15)]', s.cls, className)}>{s.text}</span>;
}

export function Disclaimer() {
  return <p className="px-5 py-6 text-[13px] leading-snug text-ink-soft">{DISCLAIMER}</p>;
}

/** Shows the exact Cypher behind a screen, its parameters, and how Relate answered on this device. */
export function CypherToggle({ cypher, params, label = 'Show the Cypher' }: { cypher: string; params?: Params; label?: string }) {
  const [open, setOpen] = useState(false);
  const [run, setRun] = useState<LogEntry | undefined>(() => lastRun(cypher));
  useEffect(() => {
    const off = onLog(() => setRun(lastRun(cypher)));
    return () => {
      off();
    };
  }, [cypher]);
  return (
    <div className="rounded-2xl border-2 border-dashed border-rule">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left font-semibold">
        <span>{open ? 'Hide the Cypher' : label}</span>
        <span className="text-right text-[13px] font-normal text-ink-soft">{run ? `Relate: ${run.rows} rows in ${run.ms} ms` : 'Relate graph query'}</span>
      </button>
      {open && (
        <div className="border-t-2 border-dashed border-rule px-4 pb-4 pt-3">
          {params && (
            <p className="mb-2 text-[13px] text-ink-soft">
              Parameters: {Object.entries(params).map(([k, v]) => `$${k} = ${JSON.stringify(v)}`).join(', ')}
            </p>
          )}
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-ink p-3 text-[12px] leading-relaxed text-[#E8EEF5]">{cypher.trim()}</pre>
        </div>
      )}
    </div>
  );
}

export function Header({ title, back, children }: { title: string; back?: () => void; children?: ReactNode }) {
  return (
    <header className="no-print sticky top-0 z-20 flex items-center gap-3 bg-ground/80 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+14px)] backdrop-blur-xl lg:pt-6">
      {back && (
        <button type="button" onClick={back} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-[26px] leading-none shadow-lift" aria-label="Back">
          <span className="-mt-[3px]">‹</span>
        </button>
      )}
      <h1 className="flex-1 text-[28px] font-bold leading-[1.1] tracking-[-0.015em] lg:text-[34px]">{title}</h1>
      {children}
    </header>
  );
}

export function Section({ title, note, grid, children }: { title: string; note?: string; grid?: boolean; children: ReactNode }) {
  return (
    <section className="px-4 pt-8">
      <h2 className="text-[21px] font-bold leading-tight tracking-[-0.01em]">{title}</h2>
      {note && <p className="mt-1 text-[15px] text-ink-soft">{note}</p>}
      <div className={grid ? 'mt-4 grid gap-3 lg:grid-cols-2 lg:gap-4' : 'mt-4 space-y-3'}>{children}</div>
    </section>
  );
}
