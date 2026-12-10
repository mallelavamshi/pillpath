import { useState } from 'react';
import { Link } from 'react-router-dom';
import { headline } from '../findings/copy';
import { toRoute } from '../findings/route';
import type { Finding } from '../findings/types';
import { useGraph } from '../state';
import { Disclaimer, Section, Sticker } from '../ui/bits';
import { doctorLabel, lineColor } from '../ui/colors';
import { RouteStrip } from '../ui/Route';

export const URGENT = new Set(['major', 'strong', 'stacked']);

export function FindingCard({ f, to }: { f: Finding; to?: string }) {
  const r = toRoute(f);
  const h = headline(f, r);
  const body = (
    <>
      <Sticker severity={f.severity} />
      <p className="mt-2 text-[19px] font-bold leading-snug">{h.big}</p>
      <p className="mt-1 text-[15px] leading-snug text-ink-soft">{h.small}</p>
      <div className="mt-3 border-t border-rule pt-3">
        <RouteStrip route={r} />
      </div>
    </>
  );
  return to ? (
    <Link to={to} className="block rounded-2xl bg-white p-4 shadow-lift">
      {body}
    </Link>
  ) : (
    <div className="rounded-2xl bg-white p-4 shadow-lift">{body}</div>
  );
}

export const findingHref = (f: Finding) => `/finding/${encodeURIComponent(f.key)}`;

export default function Today() {
  const { findings, talk, doctors, meds } = useGraph();
  const [showMore, setShowMore] = useState(false);
  const urgent = findings.filter((f) => URGENT.has(f.severity));
  const moderate = findings.filter((f) => f.severity === 'moderate');
  const minor = findings.filter((f) => f.severity === 'minor');
  const who = doctors[0];
  const realDoctors = doctors.filter((d) => d.specialty !== 'Self').length;

  return (
    <div>
      <div className="relative">
        <img src="./hero.webp" alt="A daughter and her father at the kitchen table, looking at his medicines on her phone" className="aspect-[7/4] w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ground via-ground/80 to-transparent px-4 pb-1 pt-16">
          <p className="text-[15px] text-ink-soft">{who ? `${who.patient}, ${who.age}` : ''}</p>
          <h1 className="text-[28px] font-bold leading-[1.1]">
            {urgent.length ? `${urgent.length} things to raise with his doctors` : 'Nothing urgent found'}
          </h1>
        </div>
      </div>
      <p className="px-4 pt-2 text-[15px] leading-snug text-ink-soft">
        {meds.length} medicines from {realDoctors} doctors and the store shelf. No one of them sees the whole list. PillPath does.
      </p>

      {talk.length > 0 && (
        <Section title="Who needs to talk" note="Doctors whose prescriptions collide, and what about.">
          <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
            {talk.map((t) => (
              <li key={`${t.a_id}-${t.b_id}`} className="w-[230px] shrink-0 snap-start">
                <Link to={`/doctor/${t.a_id === 'self' ? t.b_id : t.a_id}`} className="block h-full rounded-2xl bg-white p-3 shadow-lift">
                  <span className="flex items-center gap-1" aria-hidden>
                    <span className="h-3 w-8 rounded-full" style={{ background: lineColor(t.a_id) }} />
                    <span className="h-3 w-8 rounded-full" style={{ background: lineColor(t.b_id) }} />
                  </span>
                  <span className="mt-2 block font-bold leading-snug">
                    {doctorLabel(t.doctor_a, t.specialty_a)} and {doctorLabel(t.doctor_b, t.specialty_b)}
                  </span>
                  <span className="mt-1 block text-[14px] leading-snug text-ink-soft">{t.issues.slice(0, 3).join('; ')}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Ask about these soon" note="Serious interactions, enzyme effects, risks that add up, double doses.">
        {urgent.map((f) => (
          <FindingCard key={f.key} f={f} to={findingHref(f)} />
        ))}
        {!urgent.length && <p className="rounded-2xl bg-white p-4">No serious problems found in PillPath's data. Keep the list up to date and ask the pharmacist at each refill.</p>}
      </Section>

      {(moderate.length > 0 || minor.length > 0) && (
        <Section title="Also worth asking" note={`${moderate.length} moderate and ${minor.length} minor or unclear interactions.`}>
          {showMore ? (
            [...moderate, ...minor].map((f) => <FindingCard key={f.key} f={f} to={findingHref(f)} />)
          ) : (
            <button type="button" onClick={() => setShowMore(true)} className="w-full rounded-2xl border-2 border-ink px-4 py-3 font-bold">
              Show {moderate.length + minor.length} more
            </button>
          )}
        </Section>
      )}
      <Disclaimer />
    </div>
  );
}
