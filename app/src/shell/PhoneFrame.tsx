// The hosted web app on a wide screen (a judge's laptop): the real app runs inside a phone, beside a short guide,
// the same way the EverThere web build does. The app is loaded in a phone-sized iframe, so it sees a 390 x 844
// viewport and lays out exactly as on a phone. A phone browser and the Android app are never framed.
// ?frame=0 opens the full-width app.
import { useEffect, useState } from 'react';
import type { LogEntry } from '../relate/client';

export const PHONE_W = 390;
export const PHONE_H = 844;
const BEZEL = 12;
const MIN_WIDTH = 700;

export const REPO = 'https://github.com/mallelavamshi/pillpath';
const APK = `${REPO}/releases/latest`;

export function shouldFrame(o: { native: boolean; isTop: boolean; width: number; search: string }): boolean {
  if (o.native || !o.isTop || o.width < MIN_WIDTH) return false;
  return new URLSearchParams(o.search).get('frame') !== '0';
}

/** Shrinks the phone (never grows it) so it fits the window's height with a margin. */
export function phoneScale(windowHeight: number): number {
  return Math.min(1, (windowHeight - 64) / (PHONE_H + BEZEL * 2));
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

export function PhoneFrame() {
  const [scale, setScale] = useState(() => phoneScale(window.innerHeight));
  const [log, setLog] = useState<LogEntry[]>([]);
  useEffect(() => {
    const onResize = () => setScale(phoneScale(window.innerHeight));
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
  const recent = [...log].reverse().slice(0, 5);

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center gap-16 overflow-hidden bg-[linear-gradient(160deg,#F6F8FA_0%,#E9EEF3_100%)] px-8 text-ink">
      <Lines />
      <aside className="relative hidden max-w-[420px] min-[1000px]:block">
        <div className="flex items-center gap-3">
          <img src="./icon-192.png" alt="" className="h-14 w-14 rounded-[16px] shadow-lift" />
          <span className="text-[40px] font-bold tracking-[-0.02em]">PillPath</span>
        </div>
        <p className="mt-5 text-[24px] font-bold leading-tight">Every medicine, every doctor, one picture.</p>
        <p className="mt-3 text-[18px] leading-snug text-ink-soft">
          Walter, 78, sees four specialists and buys his own sleep aids. No doctor sees the whole list. PillPath puts it in one
          Relate graph on the device and shows every risky combination as a path. This is the real app, running live.
        </p>
        <ol className="mt-7 space-y-3 text-[17px] leading-snug">
          <li>
            <b>1.</b> On <b>Today</b>, open a finding, then tap <b>Show the Cypher</b>.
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

        <div className="mt-7 rounded-[20px] bg-white/80 p-4 shadow-lift backdrop-blur">
          <p className="text-[15px] font-bold">Live from Relate, in this tab</p>
          {recent.length ? (
            <ul className="mt-2 space-y-1 text-[13px]">
              {recent.map((e) => (
                <li key={e.seq} className="flex justify-between gap-3">
                  <span className="truncate">{e.label}</span>
                  <span className="shrink-0 tabular-nums text-ink-soft">
                    {e.rows} rows, {e.ms} ms
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-[13px] text-ink-soft">Graph queries appear here as you use the app.</p>
          )}
        </div>

        <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[16px] font-semibold">
          <a className="underline decoration-2 underline-offset-4" href={APK} target="_blank" rel="noreferrer">
            Android APK
          </a>
          <a className="underline decoration-2 underline-offset-4" href={REPO} target="_blank" rel="noreferrer">
            Source and data
          </a>
          <a className="underline decoration-2 underline-offset-4" href="./?frame=0">
            Full-width view
          </a>
        </div>
        <p className="mt-5 text-[14px] text-ink-soft">Not medical advice. Data: DDInter 2.0, U.S. FDA, RxNorm.</p>
      </aside>

      <div style={{ width: outerW * scale, height: outerH * scale }} className="relative shrink-0">
        <div
          className="rounded-[56px] bg-ink shadow-[0_30px_80px_rgba(27,36,51,0.35)]"
          style={{ width: outerW, height: outerH, padding: BEZEL, transform: `scale(${scale})`, transformOrigin: 'top left' }}
        >
          <iframe title="PillPath app" src={src} className="block rounded-[44px] border-0 bg-ground" style={{ width: `${PHONE_W}px`, height: `${PHONE_H}px` }} />
        </div>
      </div>
    </div>
  );
}
