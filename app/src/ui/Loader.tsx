import type { Progress } from '../relate/protocol';

const STEPS: Record<Progress['stage'], string> = {
  engine: 'Getting ready',
  download: 'Opening the medicine library',
  load: 'Checking 1,971 medicines and 234,981 known interactions',
  ready: 'Ready',
  rest: 'Ready',
  complete: 'Ready',
};
const COLORS = ['#E0457B', '#2F7BD8', '#1FA37A', '#F2A900', '#6B5BD2'];
const PATHS = [
  'M-20 120 C 120 130, 160 330, 200 360 S 330 520, 420 560',
  'M-20 640 C 110 620, 150 420, 200 380 S 300 200, 420 170',
  'M90 -20 C 120 200, 180 300, 200 370 S 250 700, 260 880',
  'M-20 400 C 100 410, 150 380, 200 372 S 320 360, 420 380',
  'M380 -20 C 330 160, 240 300, 200 375 S 110 640, 80 880',
];

/** First-load screen: the logo, and the five doctors' lines filling in as the medicine library opens. */
export function Loader({ progress, error }: { progress: Progress | null; error: string | null }) {
  const stage = progress?.stage ?? 'engine';
  const pct = stage === 'load' ? progress!.pct : stage === 'engine' || stage === 'download' ? 0 : 100;
  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-ground px-8 text-ink">
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice" aria-hidden>
        {COLORS.map((c, i) => (
          <path key={c} d={PATHS[i]} fill="none" stroke={c} strokeWidth={10} strokeLinecap="round" opacity={0.12} />
        ))}
      </svg>
      <div className="relative flex w-full max-w-[340px] flex-col items-center text-center">
        <img src="./icon-192.png" alt="" className="h-24 w-24 rounded-[26px] shadow-float" />
        <h1 className="mt-6 text-[34px] font-bold leading-none tracking-[-0.02em]">PillPath</h1>
        <p className="mt-2 text-[18px] leading-snug text-ink-soft">Every medicine, every doctor, one picture.</p>
        <div className="mt-12 w-full" role="status" aria-live="polite">
          <div className="flex h-[6px] gap-1">
            {COLORS.map((c, i) => (
              <span key={c} className="flex-1 overflow-hidden rounded-full bg-ink/[.08]">
                <span className="block h-full rounded-full transition-[width] duration-300" style={{ background: c, width: `${Math.max(0, Math.min(100, (pct - i * 20) * 5))}%` }} />
              </span>
            ))}
          </div>
          <p className="mt-3 text-[15px]">{error ? `Could not open the medicine library: ${error}` : STEPS[stage]}</p>
          <p className="mt-1 text-[13px] text-ink-soft">Works offline. Nothing about him leaves this device.</p>
        </div>
      </div>
    </div>
  );
}
