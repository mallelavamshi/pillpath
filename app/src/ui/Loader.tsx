import type { Progress } from '../relate/protocol';

const STEPS: Record<Progress['stage'], string> = {
  engine: 'Starting Relate in this tab',
  download: 'Fetching the medicine graph',
  load: 'Connecting 1,971 medicines and 234,981 known interactions',
  ready: 'Ready',
  rest: 'Ready',
  complete: 'Ready',
};
const COLORS = ['#E0457B', '#2F7BD8', '#1FA37A', '#F2A900', '#6B5BD2'];

/** First-load screen. The graph is built in this tab; nothing about the patient leaves the device. */
export function Loader({ progress, error }: { progress: Progress | null; error: string | null }) {
  const pct = progress?.stage === 'load' ? progress.pct : progress?.stage === 'ready' ? 100 : 0;
  return (
    <div className="flex min-h-[100dvh] flex-col bg-ink px-6 pb-14 text-white lg:items-center lg:justify-center lg:pb-0">
      <div className="flex w-full max-w-[520px] flex-1 flex-col lg:flex-none">
      <img src="./icon-192.png" alt="" className="mt-16 h-20 w-20 rounded-[22px] lg:mt-0" />
      <div className="mt-auto lg:mt-12">
        <h1 className="text-[34px] font-bold leading-[1.1]">PillPath</h1>
        <p className="mt-2 max-w-[22ch] text-[19px] leading-snug text-white/80">Every medicine, every doctor, one picture.</p>
        <div className="mt-10" role="status" aria-live="polite">
          <p className="text-[15px]">{error ? `Could not open the graph: ${error}` : STEPS[progress?.stage ?? 'engine']}</p>
          <div className="mt-3 flex h-[6px] gap-1">
            {COLORS.map((c, i) => (
              <span key={c} className="flex-1 overflow-hidden rounded-full bg-white/15">
                <span className="block h-full rounded-full transition-[width] duration-300" style={{ background: c, width: `${Math.max(0, Math.min(100, (pct - i * 20) * 5))}%` }} />
              </span>
            ))}
          </div>
          <p className="mt-3 text-[13px] text-white/60">Runs on this device. Nothing about him is sent anywhere.</p>
        </div>
      </div>
      </div>
    </div>
  );
}
