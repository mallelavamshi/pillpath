import clsx from 'clsx';
import type { Branch, Route } from '../findings/route';
import { lineColor } from './colors';

type Stop = { name: string; note: string; kind: 'doctor' | 'product' | 'ingredient' };

function stopsOf(b: Branch): Stop[] {
  const doc: Stop =
    b.doctorId === 'candidate'
      ? { name: 'You are checking', note: 'not on his list yet', kind: 'doctor' }
      : { name: b.specialty === 'Self' ? 'Store shelf' : b.doctor, note: b.specialty === 'Self' ? 'bought without a prescription' : b.specialty, kind: 'doctor' };
  // Grapefruit juice the product contains grapefruit juice the ingredient: show it once.
  const ings = b.ingredients.filter((i) => i.toLowerCase() !== b.product.toLowerCase());
  return [doc, { name: b.product, note: ings.length ? 'what he takes' : 'food or drink', kind: 'product' }, ...ings.map((i) => ({ name: i, note: 'ingredient', kind: 'ingredient' as const }))];
}

const HUB_NOTE: Record<string, string> = {
  direct: 'interaction (DDInter 2.0)',
  enzyme: 'liver enzyme (FDA table)',
  stacked: 'shared risk',
  duplicate: 'same ingredient',
};

/** A line of stops in one colour. `toHub` says which end continues into the interchange. */
function Line({ branch, toHub }: { branch: Branch; toHub: 'bottom' | 'top' }) {
  const color = lineColor(branch.doctorId);
  const stops = stopsOf(branch);
  const ordered = toHub === 'bottom' ? stops : [...stops].reverse();
  return (
    <ol className="relative">
      {ordered.map((s, i) => {
        const first = i === 0;
        const last = i === ordered.length - 1;
        return (
          <li key={`${s.kind}-${s.name}`} className="relative flex min-h-[52px] items-center gap-4 pl-1">
            <span
              aria-hidden
              className="absolute left-[13px] w-[6px]"
              style={{
                background: branch.doctorId === 'candidate' ? `repeating-linear-gradient(${color} 0 6px, transparent 6px 10px)` : color,
                top: first && toHub === 'bottom' ? '50%' : 0,
                bottom: last && toHub === 'top' ? '50%' : 0,
              }}
            />
            <span
              aria-hidden
              className={clsx('relative z-10 shrink-0 rounded-full border-[5px] bg-white', s.kind === 'doctor' ? 'h-8 w-8' : 'ml-[5px] mr-[5px] h-[22px] w-[22px]')}
              style={{ borderColor: color }}
            />
            <span className="py-1 leading-tight">
              <span className={clsx('block', s.kind === 'doctor' ? 'font-bold' : s.kind === 'product' ? 'font-semibold' : '')}>{s.name}</span>
              <span className="block text-[13px] text-ink-soft">{s.note}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Hub({ route, colors }: { route: Route; colors: string[] }) {
  return (
    <div className="relative z-10 my-1 ml-0 rounded-2xl border-[3px] border-ink bg-white px-4 py-3">
      <div className="flex h-2 overflow-hidden rounded-full" aria-hidden>
        {colors.map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}
      </div>
      <p className="mt-2 text-xl font-bold leading-tight">{route.hub.name}</p>
      <p className="text-[13px] text-ink-soft">{HUB_NOTE[route.hub.kind]}</p>
    </div>
  );
}

/** The full transit map of one finding: each doctor's line running into the place where they collide. */
export function RouteMap({ route }: { route: Route }) {
  const colors = route.branches.map((b) => lineColor(b.doctorId));
  if (route.branches.length === 2) {
    const [a, b] = route.branches;
    return (
      <div aria-label="How these medicines connect">
        <Line branch={a} toHub="bottom" />
        <Link verb={a.link} color={colors[0]} />
        <Hub route={route} colors={colors} />
        <Link verb={b.link} color={colors[1]} up />
        <Line branch={b} toHub="top" />
      </div>
    );
  }
  return (
    <div aria-label="How these medicines connect" className="space-y-2">
      {route.branches.map((b, i) => (
        <div key={`${b.product}-${i}`} className="rounded-2xl bg-white/70 py-1 pr-2">
          <Line branch={b} toHub="bottom" />
          <Link verb={b.link} color={colors[i]} />
        </div>
      ))}
      <Hub route={route} colors={colors} />
    </div>
  );
}

function Link({ verb, color, up }: { verb: string; color: string; up?: boolean }) {
  return (
    <div className="relative flex h-9 items-center pl-12 text-[13px] italic text-ink-soft">
      <span aria-hidden className="absolute bottom-0 left-[13px] top-0 w-[6px]" style={{ background: color }} />
      {verb}
    </div>
  );
}

/** One-line version for cards: coloured dots per doctor and the meeting point. */
export function RouteStrip({ route }: { route: Route }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px]" aria-hidden>
      {route.branches.map((b, i) => (
        <span key={`${b.product}-${i}`} className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full border-[3px] bg-white" style={{ borderColor: lineColor(b.doctorId) }} />
          <span className="font-semibold">{b.product}</span>
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-2 text-[13px] font-bold">{route.hub.name}</span>
    </div>
  );
}
