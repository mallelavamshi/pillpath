import '@fontsource-variable/atkinson-hyperlegible-next';
import { useEffect, useRef, useState } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { onLog, type LogEntry } from './relate/client';
import CanHave from './screens/CanHave';
import { DoctorSheet, Doctors } from './screens/Doctors';
import FindingDetail from './screens/FindingDetail';
import Graph from './screens/Graph';
import Medicines from './screens/Medicines';
import Today from './screens/Today';
import { GraphProvider, useGraph } from './state';
import { Loader } from './ui/Loader';
import { TabBar } from './ui/TabBar';

export const REPO = 'https://github.com/mallelavamshi/pillpath';

function Screens() {
  const { ready, progress, error } = useGraph();
  const loc = useLocation();
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [loc.pathname]);
  if (!ready) return <Loader progress={progress} error={error} />;
  return (
    <div className="flex h-full flex-col">
      <div ref={scroller} className="flex-1 overflow-y-auto">
        <Routes>
          <Route path="/" element={<Today />} />
          <Route path="/finding/:key" element={<FindingDetail />} />
          <Route path="/meds" element={<Medicines />} />
          <Route path="/check" element={<CanHave />} />
          <Route path="/doctors" element={<Doctors />} />
          <Route path="/doctor/:id" element={<DoctorSheet />} />
          <Route path="/graph" element={<Graph />} />
        </Routes>
      </div>
      <TabBar />
    </div>
  );
}

/** Beside the phone on a desktop: what judges are looking at, and every Cypher statement Relate just ran. */
function Guide() {
  const { stats } = useGraph();
  const [log, setLog] = useState<LogEntry[]>([]);
  useEffect(() => {
    const off = onLog(setLog);
    return () => {
      off();
    };
  }, []);
  return (
    <aside className="no-print hidden w-[380px] shrink-0 flex-col gap-6 py-10 lg:flex">
      <div>
        <img src="./icon-192.png" alt="" className="h-14 w-14 rounded-2xl" />
        <h1 className="mt-4 text-[34px] font-bold leading-[1.05]">PillPath</h1>
        <p className="mt-2 text-[18px] leading-snug text-ink-soft">
          Walter, 78, sees four specialists and buys his own sleep aids. No doctor sees the whole list. PillPath connects it into one graph and shows every risky
          combination as a path, with the doctors who need to talk.
        </p>
      </div>
      <ol className="space-y-2 text-[15px] leading-snug">
        <li><b>Today:</b> open a finding to see its path, then press <i>Show the Cypher</i>.</li>
        <li><b>Can he?</b> Try grapefruit juice or St. John's wort.</li>
        <li><b>Medicines:</b> remove Advil PM and watch the findings change.</li>
        <li><b>Doctors:</b> print a visit sheet for Dr. Rao.</li>
      </ol>
      <div className="rounded-2xl bg-white p-4 shadow-lift">
        <p className="font-bold">Relate, running in this tab</p>
        <p className="text-[13px] text-ink-soft">
          {stats ? `${stats.nodes.toLocaleString()} nodes, ${stats.rels.toLocaleString()} relationships. ` : ''}WebAssembly, no server. Last queries:
        </p>
        <ul className="mt-2 max-h-[300px] space-y-1 overflow-y-auto text-[13px]">
          {[...log].reverse().slice(0, 14).map((e) => (
            <li key={e.seq} className="flex justify-between gap-3 border-b border-rule pb-1">
              <span className="truncate">{e.label}</span>
              <span className="shrink-0 tabular-nums text-ink-soft">{e.rows} rows, {e.ms} ms</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-[14px]">
        <a className="font-bold underline" href={REPO}>Source, data and CLI queries on GitHub</a>
        <br />
        <span className="text-ink-soft">Not medical advice.</span>
      </p>
    </aside>
  );
}

export default function App() {
  return (
    <GraphProvider>
      <HashRouter>
        <div className="flex h-[100dvh] justify-center gap-14 lg:items-center lg:px-10">
          <div className="print-plain relative h-full w-full overflow-hidden bg-ground lg:h-[860px] lg:max-h-[calc(100dvh-48px)] lg:w-[400px] lg:rounded-[44px] lg:border-[10px] lg:border-ink lg:shadow-2xl">
            <Screens />
          </div>
          <Guide />
        </div>
      </HashRouter>
    </GraphProvider>
  );
}
