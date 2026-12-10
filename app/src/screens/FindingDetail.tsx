import { useNavigate, useParams } from 'react-router-dom';
import { headline, whatToDo } from '../findings/copy';
import { toRoute } from '../findings/route';
import { PATIENT } from '../relate/client';
import { useGraph } from '../state';
import { CypherToggle, Disclaimer, Header, Sticker } from '../ui/bits';
import { RouteMap } from '../ui/Route';

export default function FindingDetail() {
  const { key } = useParams();
  const nav = useNavigate();
  const { findings } = useGraph();
  const f = findings.find((x) => x.key === decodeURIComponent(key ?? ''));
  if (!f) {
    return (
      <div>
        <Header title="Not found" back={() => nav('/')} />
        <p className="px-4">This finding is gone, probably because the medicine list changed.</p>
      </div>
    );
  }
  const r = toRoute(f);
  const h = headline(f, r);
  return (
    <div>
      <Header title="" back={() => nav(-1)} />
      <div className="px-4">
        <Sticker severity={f.severity} />
        <h1 className="mt-2 text-[26px] font-bold leading-[1.15]">{h.big}</h1>
        <p className="mt-2 text-[17px] leading-snug text-ink-soft">{h.small}</p>

        <div className="mt-5 rounded-3xl bg-white p-4 shadow-lift">
          <RouteMap route={r} />
        </div>

        <div className="mt-4 rounded-2xl bg-ink p-4 text-white">
          <p className="text-[14px] font-bold text-white/70">What to do</p>
          <p className="mt-1 text-[18px] leading-snug">{whatToDo(f, r)}</p>
        </div>

        <div className="mt-4">
          <CypherToggle cypher={f.cypher} params={{ patient: PATIENT }} />
        </div>
        <p className="mt-3 text-[13px] leading-snug text-ink-soft">
          Sources: {f.kind === 'enzyme' ? 'U.S. FDA table of substrates, inhibitors and inducers' : f.kind === 'stacked' ? 'FDA prescribing information (curated)' : 'DDInter 2.0'}; product ingredients from RxNorm.
        </p>
      </div>
      <Disclaimer />
    </div>
  );
}
