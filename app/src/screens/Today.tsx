import { useState } from 'react';
import { Link } from 'react-router-dom';
import { headline } from '../findings/copy';
import { toRoute } from '../findings/route';
import type { Finding } from '../findings/types';
import { APK, inFrame, isNative } from '../platform';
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
    <Link to={to} className="block h-full rounded-[22px] bg-white p-4 shadow-lift transition-shadow hover:shadow-float">
      {body}
    </Link>
  ) : (
    <div className="h-full rounded-[22px] bg-white p-4 shadow-lift">{body}</div>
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
      <div className="relative overflow-hidden lg:mx-4 lg:mt-4 lg:rounded-[28px] lg:shadow-lift">
        <img src="./hero.webp" alt="A daughter and her father at the kitchen table, looking at his medicines on her phone" className="aspect-[7/4] w-full object-cover lg:aspect-[16/7]" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ground via-ground/85 to-transparent px-4 pb-1 pt-20 lg:px-7 lg:pb-5">
          <p className="text-[15px] font-semibold text-ink-soft">{who ? `${who.patient}, ${who.age}` : ''}</p>
          <h1 className="max-w-[18ch] text-[30px] font-bold leading-[1.05] tracking-[-0.02em] lg:text-[40px]">
            {urgent.length ? `${urgent.length} things to raise with his doctors` : 'Nothing urgent found'}
          </h1>
        </div>
      </div>
      <p className="px-4 pt-3 text-[16px] leading-snug text-ink-soft lg:px-7">
        {meds.length} medicines from {realDoctors} doctors and the store shelf. No one of them sees the whole list. PillPath does.
      </p>
      {urgent.length > 0 && (
        <ul className="flex flex-wrap gap-2 px-4 pt-4 lg:px-7" aria-label="Summary">
          {(['major', 'strong', 'stacked'] as const).map((sev) => {
            const n = urgent.filter((f) => f.severity === sev).length;
            return n ? (
              <li key={sev}>
                <Sticker severity={sev} className="!rotate-0 !rounded-full !px-3 !py-1 !text-[14px]" />
                <span className="ml-1.5 text-[15px] font-bold tabular-nums">{n}</span>
              </li>
            ) : null;
          })}
        </ul>
      )}

      {talk.length > 0 && (
        <Section title="Who needs to talk" note="Doctors whose prescriptions collide, and what about.">
          <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
            {talk.map((t) => (
              <li key={`${t.a_id}-${t.b_id}`} className="w-[230px] shrink-0 snap-start lg:w-auto">
                <Link to={`/doctor/${t.a_id === 'self' ? t.b_id : t.a_id}`} className="block h-full rounded-[20px] bg-white p-3.5 shadow-lift transition-shadow hover:shadow-float">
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

      <Section grid title="Ask about these soon" note="Serious interactions, enzyme effects, risks that add up, double doses.">
        {urgent.map((f) => (
          <FindingCard key={f.key} f={f} to={findingHref(f)} />
        ))}
        {!urgent.length && <p className="rounded-2xl bg-white p-4">No serious problems found in PillPath's data. Keep the list up to date and ask the pharmacist at each refill.</p>}
      </Section>

      {(moderate.length > 0 || minor.length > 0) && (
        <Section grid title="Also worth asking" note={`${moderate.length} moderate and ${minor.length} minor or unclear interactions.`}>
          {showMore ? (
            [...moderate, ...minor].map((f) => <FindingCard key={f.key} f={f} to={findingHref(f)} />)
          ) : (
            <button type="button" onClick={() => setShowMore(true)} className="w-full rounded-full bg-white px-4 py-3 font-bold shadow-lift lg:col-span-2">
              Show {moderate.length + minor.length} more
            </button>
          )}
        </Section>
      )}
      {!isNative() && !inFrame() && <WebVersion />}
      <Disclaimer />
    </div>
  );
}

/** Web visitors on a phone browser: what this page is, and where the Android app is. */
function WebVersion() {
  return (
    <div className="mx-4 mt-8 rounded-[22px] bg-white p-5 shadow-lift">
      <p className="font-bold">You are using PillPath on the web</p>
      <p className="mt-1 text-[15px] leading-snug text-ink-soft">
        This is the web version of the PillPath Android app. Its medicine library runs inside your browser (Relate, an
        embedded graph database), so it keeps working offline, needs no AI service, and nothing about him is sent anywhere.
      </p>
      <a href={APK} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded-full bg-ink px-4 py-2 text-[15px] font-bold text-white">
        Get the Android app
      </a>
    </div>
  );
}
