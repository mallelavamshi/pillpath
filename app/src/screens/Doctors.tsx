import { Link, useNavigate, useParams } from 'react-router-dom';
import { headline, whatToDo } from '../findings/copy';
import { toRoute } from '../findings/route';
import type { Finding } from '../findings/types';
import { useGraph } from '../state';
import { Disclaimer, Header, Sticker } from '../ui/bits';
import { doctorLabel, lineColor } from '../ui/colors';
import { URGENT } from './Today';

const involves = (f: Finding, id: string) => f.prescribers.some((d) => d.id === id);

export function Doctors() {
  const { doctors, findings } = useGraph();
  return (
    <div>
      <Header title="Doctors" />
      <p className="px-4 text-[15px] leading-snug text-ink-soft">Open a doctor to get a one-page visit sheet: his whole list, and only the problems that involve their prescriptions.</p>
      <ul className="mx-4 mt-4 divide-y divide-ink/[.07] overflow-hidden rounded-[22px] bg-white shadow-lift">
        {doctors.map((d) => {
          const mine = findings.filter((f) => involves(f, d.id));
          const urgent = mine.filter((f) => URGENT.has(f.severity)).length;
          return (
            <li key={d.id}>
              <Link to={`/doctor/${d.id}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-ground/60">
                <span className="h-10 w-2 rounded-full" style={{ background: lineColor(d.id) }} aria-hidden />
                <span className="flex-1">
                  <span className="block font-bold">{d.specialty === 'Self' ? 'Store shelf' : d.name}</span>
                  <span className="block text-[14px] text-ink-soft">{d.specialty === 'Self' ? 'For the pharmacist' : d.specialty}</span>
                </span>
                <span className="text-right text-[14px]">
                  <span className="block font-bold">{urgent} serious</span>
                  <span className="block text-ink-soft">{mine.length} in all</span>
                </span>
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-ink-faint" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </Link>
            </li>
          );
        })}
      </ul>
      <Disclaimer />
    </div>
  );
}

/** A printable sheet to bring to one appointment. */
export function DoctorSheet() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const { doctors, meds, findings } = useGraph();
  const d = doctors.find((x) => x.id === id);
  if (!d) return <Header title="Doctor not found" back={() => nav('/doctors')} />;
  const mine = findings.filter((f) => involves(f, id) && f.severity !== 'minor');
  const self = d.specialty === 'Self';
  const name = self ? 'the pharmacist' : d.name;
  const docName = (docId: string) => {
    const x = doctors.find((y) => y.id === docId);
    return x ? doctorLabel(x.name, x.specialty) : '';
  };

  return (
    <div>
      <Header title="Visit sheet" back={() => nav(-1)}>
        <button type="button" onClick={() => window.print()} className="rounded-full bg-ink px-4 py-2 text-[15px] font-bold text-white">
          Print
        </button>
      </Header>
      <article className="print-plain mx-4 rounded-3xl bg-white p-5 shadow-lift">
        <div className="h-2 rounded-full" style={{ background: lineColor(id) }} aria-hidden />
        <p className="mt-3 text-[15px] text-ink-soft">For {self ? 'the pharmacist' : `${d.name}, ${d.specialty}`}</p>
        <h1 className="text-[24px] font-bold leading-tight">
          {d.patient}, {d.age}: {mine.length ? `${mine.length} questions about ${self ? 'store-bought items' : 'your prescriptions'}` : 'his full medicine list'}
        </h1>

        <h2 className="mt-5 font-bold">Everything he takes ({meds.length})</h2>
        <table className="mt-2 w-full text-left text-[14px]">
          <thead>
            <tr className="border-b-2 border-ink">
              <th className="py-1 pr-2">Medicine</th>
              <th className="py-1 pr-2">Contains</th>
              <th className="py-1">From</th>
            </tr>
          </thead>
          <tbody>
            {meds.map((m) => (
              <tr key={m.id} className="border-b border-rule align-top">
                <td className="py-1.5 pr-2 font-semibold">{m.name}</td>
                <td className="py-1.5 pr-2">{m.ingredients.join(', ')}</td>
                <td className="py-1.5">{docName(m.doctor)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className="mt-6 font-bold">Questions for {name}</h2>
        {mine.length === 0 && <p className="mt-1">PillPath found nothing involving {self ? 'store-bought items' : 'these prescriptions'}. Please check the list anyway.</p>}
        <ol className="mt-2 space-y-3">
          {mine.map((f, i) => {
            const r = toRoute(f);
            const h = headline(f, r);
            return (
              <li key={f.key} className="border-l-4 pl-3" style={{ borderColor: lineColor(id) }}>
                <p className="font-bold">
                  {i + 1}. {h.big} <Sticker severity={f.severity} className="ml-1 align-middle" />
                </p>
                <p className="text-[15px] leading-snug">{h.small}</p>
                <p className="mt-1 text-[15px] leading-snug text-ink-soft">{whatToDo(f, r)}</p>
              </li>
            );
          })}
        </ol>
        <p className="mt-6 text-[12px] leading-snug text-ink-soft">
          Made with PillPath from DDInter 2.0, the U.S. FDA interaction table and RxNorm. Not medical advice: for discussion with his care team.
        </p>
      </article>
      <Disclaimer />
    </div>
  );
}
