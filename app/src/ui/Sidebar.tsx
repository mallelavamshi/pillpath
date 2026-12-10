import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { onLog, type LogEntry } from '../relate/client';
import { useGraph } from '../state';
import { lineColor } from './colors';
import { NAV, NavIcon, tabOf } from './nav';

export const REPO = 'https://github.com/mallelavamshi/pillpath';

/** Desktop navigation, drawn as a transit line: each page is a station, the current one is filled. */
export function Sidebar() {
  const here = tabOf(useLocation().pathname);
  const { doctors, meds } = useGraph();
  const who = doctors[0];
  const prescribers = doctors.filter((d) => meds.some((m) => m.doctor === d.id));
  const real = prescribers.filter((d) => d.specialty !== 'Self').length;
  return (
    <aside className="no-print sticky top-0 hidden h-[100dvh] w-[272px] shrink-0 flex-col border-r border-ink/[.07] bg-white px-5 pb-6 pt-7 lg:flex">
      <Link to="/" className="flex items-center gap-3">
        <img src="./icon-192.png" alt="" className="h-10 w-10 rounded-[12px]" />
        <span className="text-[22px] font-bold tracking-[-0.01em]">PillPath</span>
      </Link>

      {who && (
        <div className="mt-7 rounded-[20px] bg-ground p-4">
          <p className="text-[13px] text-ink-soft">Caring for</p>
          <p className="text-[18px] font-bold leading-tight">
            {who.patient}, {who.age}
          </p>
          <p className="mt-1 text-[14px] leading-snug text-ink-soft">
            {meds.length} medicines from {real} doctors and the store shelf
          </p>
          <div className="mt-3 flex gap-1" aria-hidden>
            {prescribers.map((d) => (
              <span key={d.id} className="h-[6px] flex-1 rounded-full" style={{ background: lineColor(d.id) }} />
            ))}
          </div>
        </div>
      )}

      <nav className="relative mt-7" aria-label="Main">
        <span className="absolute bottom-5 left-[11px] top-5 w-[4px] rounded-full bg-ink/10" aria-hidden />
        <ul className="space-y-1">
          {NAV.map((t) => {
            const on = here === t.to;
            return (
              <li key={t.to}>
                <Link
                  to={t.to}
                  aria-current={on ? 'page' : undefined}
                  className={clsx('relative flex items-center gap-4 rounded-2xl py-2.5 pr-3 text-[16px] transition-colors', on ? 'font-bold text-ink' : 'text-ink-soft hover:text-ink')}
                >
                  <span
                    className={clsx(
                      'relative z-10 ml-[3px] block h-[20px] w-[20px] shrink-0 rounded-full border-[4px] transition-all',
                      on ? 'scale-110 border-ink bg-ink ring-4 ring-ink/10' : 'border-ink/25 bg-white',
                    )}
                    aria-hidden
                  />
                  <span className="flex-1">{t.long}</span>
                  <NavIcon d={t.icon} bold={on} className={clsx('h-5 w-5', on ? 'opacity-100' : 'opacity-40')} />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto space-y-3 text-[13px] leading-snug text-ink-soft">
        <EngineStatus />
        <p>
          Not medical advice.{' '}
          <a className="font-semibold text-ink underline decoration-ink/30 underline-offset-2" href={REPO}>
            Source and data
          </a>
        </p>
      </div>
    </aside>
  );
}

/** One line on how the graph engine is doing; the full graph keeps arriving for a few seconds after first paint. */
export function EngineStatus() {
  const { stats, rest } = useGraph();
  return (
    <p className="flex items-start gap-2">
      <span className={clsx('mt-[5px] h-2 w-2 shrink-0 rounded-full', rest >= 100 ? 'bg-line-kim' : 'animate-pulse bg-line-patel')} aria-hidden />
      <span>
        Relate graph on this device
        {stats ? `: ${stats.nodes.toLocaleString()} nodes, ${stats.rels.toLocaleString()} relationships` : ''}
        {rest < 100 ? `. Loading every known interaction (${rest}%)` : ''}
      </span>
    </p>
  );
}

/** Wide screens: every Cypher statement this page has just run against Relate, newest first. */
export function UnderTheHood() {
  const [log, setLog] = useState<LogEntry[]>([]);
  useEffect(() => {
    const off = onLog(setLog);
    return () => {
      off();
    };
  }, []);
  return (
    <aside className="no-print sticky top-0 hidden h-[100dvh] w-[320px] shrink-0 overflow-y-auto py-8 pr-6 xl:block">
      <h2 className="text-[15px] font-bold">Under the hood</h2>
      <p className="mt-1 text-[13px] leading-snug text-ink-soft">
        Every screen is a Cypher query on a Relate graph running in this tab as WebAssembly. No server sees his list.
      </p>
      <ul className="mt-4 space-y-1.5">
        {[...log].reverse().slice(0, 18).map((e) => (
          <li key={e.seq} className="rounded-xl bg-white/70 px-3 py-2 text-[13px] ring-1 ring-ink/[.05]">
            <span className="block truncate font-semibold">{e.label}</span>
            <span className="tabular-nums text-ink-soft">
              {e.rows} rows in {e.ms} ms
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
