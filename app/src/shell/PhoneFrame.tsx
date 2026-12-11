// The hosted web app on a wide screen (a judge's laptop): the real app runs inside a phone, beside a short guide,
// the same way the EverThere web build does. The app is loaded in a phone-sized iframe, so it sees a 390 x 844
// viewport and lays out exactly as on a phone. A phone browser and the Android app are never framed.
// ?frame=0 opens the full-width app.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { LogEntry } from '../relate/client';

export const PHONE_W = 390;
export const PHONE_H = 844;
const BEZEL = 12;
const MIN_WIDTH = 700;

import { APK, REPO } from '../platform';

export { REPO };

export function shouldFrame(o: { native: boolean; isTop: boolean; width: number; search: string }): boolean {
  if (o.native || !o.isTop || o.width < MIN_WIDTH) return false;
  return new URLSearchParams(o.search).get('frame') !== '0';
}

/** Shrinks the phone (never grows it) so it fits the window's height with a margin. */
export function phoneScale(windowHeight: number): number {
  return Math.min(1, (windowHeight - 64) / (PHONE_H + BEZEL * 2));
}

const LEFT_W = 400;
const RIGHT_W = 340;
const GAP = 48;

/** Whether the guide fits on both sides of the phone (the phone shrinks on short windows, which frees width). */
export function twoColumns(width: number, height: number): boolean {
  const phone = (PHONE_W + BEZEL * 2) * phoneScale(height);
  return width >= LEFT_W + RIGHT_W + GAP * 2 + 64 + 24 + phone;
}

/** True while part of a scrolled column is still hidden below (drives the "More below" hint). */
export function moreBelow(el: { scrollTop: number; clientHeight: number; scrollHeight: number }): boolean {
  return el.scrollTop + el.clientHeight < el.scrollHeight - 8;
}

/** A column beside the phone that scrolls on short screens, with a visible scrollbar and a "More below" hint. */
function Column({ className, width, children }: { className: string; width: number; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setMore(moreBelow(el));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    for (const c of Array.from(el.children)) ro.observe(c);
    el.addEventListener('scroll', update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, []);
  return (
    <aside ref={ref} style={{ width }} className={`guide-scroll relative max-h-[100dvh] overflow-y-auto py-10 pr-3 [@media(max-height:780px)]:py-6 ${className}`}>
      <div>{children}</div>
      <div
        className={`pointer-events-none sticky -bottom-10 -mt-14 flex h-14 items-end justify-center bg-gradient-to-b from-transparent to-[#EDF1F5] pb-1 transition-opacity ${more ? 'opacity-100' : 'opacity-0'}`}
        aria-hidden
      >
        <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[13px] font-semibold shadow-lift">
          More below
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </div>
    </aside>
  );
}

/** Faint transit lines in the doctors' colours, meeting behind the phone: the app's one picture, as wallpaper. */
function Lines() {
  const lines = [
    { c: '#E0457B', d: 'M-80 140 C 380 140, 560 420, 980 430 S 1500 700, 1900 720' },
    { c: '#2F7BD8', d: 'M-80 820 C 420 800, 600 470, 980 450 S 1520 210, 1900 180' },
    { c: '#1FA37A', d: 'M300 -60 C 420 300, 820 380, 980 440 S 1180 900, 1240 1100' },
    { c: '#F2A900', d: 'M-80 520 C 380 540, 640 460, 980 440 S 1500 420, 1900 440' },
    { c: '#6B5BD2', d: 'M1500 -60 C 1360 260, 1140 400, 980 445 S 640 760, 520 1100' },
  ];
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1800 1000" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {lines.map((l) => (
        <path key={l.c} d={l.d} fill="none" stroke={l.c} strokeWidth={14} strokeLinecap="round" opacity={0.13} />
      ))}
    </svg>
  );
}

function Point({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-[3px] grid h-5 w-5 shrink-0 place-items-center rounded-full bg-line-kim text-white" aria-hidden>
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 12 5 5 9-10" />
        </svg>
      </span>
      <span>
        <b>{title}</b> <span className="text-ink-soft">{children}</span>
      </span>
    </li>
  );
}

export function PhoneFrame() {
  const [scale, setScale] = useState(() => phoneScale(window.innerHeight));
  const [two, setTwo] = useState(() => twoColumns(window.innerWidth, window.innerHeight));
  const [log, setLog] = useState<LogEntry[]>([]);
  useEffect(() => {
    const onResize = () => {
      setScale(phoneScale(window.innerHeight));
      setTwo(twoColumns(window.innerWidth, window.innerHeight));
    };
    // The app inside the phone reports every Cypher statement it runs (client.ts); same origin only.
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== 'pillpath-log') return;
      setLog(e.data.log as LogEntry[]);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('message', onMessage);
    };
  }, []);
  const src = location.pathname + location.search + location.hash;
  const outerW = PHONE_W + BEZEL * 2;
  const outerH = PHONE_H + BEZEL * 2;
  const recent = [...log].reverse().slice(0, 6);

  return (
    <div className="relative flex h-[100dvh] items-center justify-center gap-12 overflow-hidden bg-[linear-gradient(160deg,#F6F8FA_0%,#E9EEF3_100%)] px-8 text-ink">
      <Lines />
      <Column className="hidden shrink-0 min-[1000px]:block" width={LEFT_W}>
        <div className="flex items-center gap-3">
          <img src="./icon-192.png" alt="" className="h-12 w-12 rounded-[14px] shadow-lift" />
          <span className="text-[36px] font-bold tracking-[-0.02em]">PillPath</span>
        </div>
        <p className="mt-3 text-[21px] font-bold leading-tight">Every medicine, every doctor, one picture.</p>
        <p className="mt-1.5 text-[16px] leading-snug text-ink-soft [@media(max-height:780px)]:hidden">
          Walter, 78, has four doctors and a store shelf. PillPath shows his caregiver every risky combination as a path,
          and which doctors need to talk.
        </p>

        <div className="mt-5 rounded-[20px] bg-ink p-4 text-white shadow-float">
          <p className="text-[16px] font-bold leading-snug">This is the web version of the PillPath Android app.</p>
          <p className="mt-1 text-[14px] leading-snug text-white/75">Same app, code and medicine graph. The APK runs it on an Android phone.</p>
          <a href={APK} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded-full bg-white px-4 py-1.5 text-[14px] font-bold text-ink">
            Download the Android APK
          </a>
        </div>

        <ul className="mt-5 space-y-2.5 text-[15px] leading-snug">
          <Point title="Relate runs inside this page.">
            Neo4j's embedded graph database, as WebAssembly, holds the whole medicine graph in this tab. Every screen is a Cypher query.
          </Point>
          <Point title="Relate is inside the Android app too.">Same engine and graph in the APK. It works in airplane mode.</Point>
          <Point title="No AI model, no server, no API keys.">
            Answers are graph paths over published data (DDInter 2.0, U.S. FDA, RxNorm). Nothing about him is sent anywhere.
          </Point>
          <Point title="Why not SQLite?">
            Same answer from both, but in Relate the query is the path drawn here. In SQL it is 19 joins, a flipped table and a union.{' '}
            <a className="font-semibold text-ink underline underline-offset-2" href={`${REPO}/blob/main/docs/why-a-graph.md`} target="_blank" rel="noreferrer">
              See both
            </a>
          </Point>
          <Point title="This page works offline too.">After one visit it opens with Wi-Fi off.</Point>
        </ul>

        {!two && <Extras recent={recent} />}
      </Column>

      <div style={{ width: outerW * scale, height: outerH * scale }} className="relative shrink-0">
        <div
          className="rounded-[56px] bg-ink shadow-[0_30px_80px_rgba(27,36,51,0.35)]"
          style={{ width: outerW, height: outerH, padding: BEZEL, transform: `scale(${scale})`, transformOrigin: 'top left' }}
        >
          <iframe title="PillPath app" src={src} className="block rounded-[44px] border-0 bg-ground" style={{ width: `${PHONE_W}px`, height: `${PHONE_H}px` }} />
        </div>
      </div>

      {two && (
        <Column className="shrink-0" width={RIGHT_W}>
          <Extras recent={recent} first />
        </Column>
      )}
    </div>
  );
}

/** Try-it steps, the live Relate log and the links: right of the phone on wide screens, under the points otherwise. */
function Extras({ recent, first = false }: { recent: LogEntry[]; first?: boolean }) {
  return (
    <>
      <p className={`${first ? '' : 'mt-6 '}text-[15px] font-bold`}>Try it</p>
      <ol className="mt-1.5 space-y-1 text-[15px] leading-snug">
        <li>
          <b>1.</b> On <b>Today</b>, open a finding to see its path.
        </li>
        <li>
          <b>2.</b> In <b>Can he?</b>, try <b>tequila</b>, <b>grapefruit</b> or any brand name.
        </li>
        <li>
          <b>3.</b> In <b>Medicines</b>, remove <b>Advil PM</b> and watch Today change.
        </li>
        <li>
          <b>4.</b> In <b>Doctors</b>, open <b>Dr. Rao</b>'s visit sheet.
        </li>
      </ol>

      <div className="mt-6 rounded-[20px] bg-white/85 p-4 shadow-lift backdrop-blur">
        <p className="text-[15px] font-bold">Relate, live in this tab</p>
        <p className="text-[13px] text-ink-soft">The Cypher behind each screen. Click one to read it.</p>
        {recent.length ? (
          <ul className="mt-2 space-y-1 text-[13px]">
            {recent.map((e) => (
              <li key={e.seq}>
                <details>
                  <summary className="flex cursor-pointer list-none justify-between gap-3">
                    <span className="truncate font-semibold">{e.label}</span>
                    <span className="shrink-0 tabular-nums text-ink-soft">
                      {e.rows} {e.rows === 1 ? 'row' : 'rows'}, {e.ms} ms
                    </span>
                  </summary>
                  <pre className="mt-1 max-h-56 overflow-auto whitespace-pre-wrap rounded-lg bg-ink p-2.5 text-[11.5px] leading-relaxed text-[#E8EEF5]">{e.cypher.trim()}</pre>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-[13px] text-ink-soft">Queries appear here as you use the app.</p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-semibold">
        <a className="underline decoration-2 underline-offset-4" href={REPO} target="_blank" rel="noreferrer">
          Source, data and Relate store
        </a>
        <a className="underline decoration-2 underline-offset-4" href="./?frame=0">
          Full-width view
        </a>
      </div>
      <p className="mt-4 text-[13px] text-ink-soft">Not medical advice. Data: DDInter 2.0 (CC BY-NC-SA 4.0), U.S. FDA, RxNorm.</p>
    </>
  );
}
