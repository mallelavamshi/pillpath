import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Q } from './findings/queries';
import { getFindings } from './findings/run';
import type { Finding } from './findings/types';
import { PATIENT, initGraph, onProgress, query } from './relate/client';
import type { Progress } from './relate/protocol';

export type Med = { id: string; name: string; kind: string; dose: string; doctor: string; ingredients: string[] };
export type DoctorRow = { patient: string; age: number; id: string; name: string; specialty: string };
export type TalkRow = { a_id: string; doctor_a: string; specialty_a: string; b_id: string; doctor_b: string; specialty_b: string; issues: string[] };
export type Stats = { nodes: number; rels: number };

type State = {
  progress: Progress | null;
  ready: boolean;
  error: string | null;
  findings: Finding[];
  meds: Med[];
  doctors: DoctorRow[];
  talk: TalkRow[];
  stats: Stats | null;
  rest: number;
  refresh: () => Promise<void>;
};

const Ctx = createContext<State | null>(null);

export function GraphProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [meds, setMeds] = useState<Med[]>([]);
  const [doctors, setDoctors] = useState<DoctorRow[]>([]);
  const [talk, setTalk] = useState<TalkRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  /** Percent of the background interaction load done; 100 once the whole graph is in. */
  const [rest, setRest] = useState(0);

  const refresh = useCallback(async () => {
    const [f, m, d, t] = await Promise.all([
      getFindings(PATIENT),
      query<Med>(Q.medicines, { patient: PATIENT }),
      query<DoctorRow>(Q.doctors, { patient: PATIENT }),
      query<TalkRow>(Q.talkToWhom, { patient: PATIENT }),
    ]);
    setFindings(f);
    setMeds(m);
    setDoctors(d);
    setTalk(t);
  }, []);

  const count = useCallback(async () => {
    const [n] = await query<{ c: number }>('// PillPath: graph size (nodes)\nMATCH (n) RETURN count(n) AS c', undefined, { quiet: true });
    const [r] = await query<{ c: number }>('// PillPath: graph size (relationships)\nMATCH ()-[r]->() RETURN count(r) AS c', undefined, { quiet: true });
    setStats({ nodes: n.c, rels: r.c });
  }, []);

  useEffect(() => {
    const off = onProgress((p) => {
      if (p.stage === 'rest') setRest((old) => (p.pct - old >= 10 ? Math.floor(p.pct / 10) * 10 : old));
      else if (p.stage === 'complete') {
        setRest(100);
        void count();
      } else setProgress(p);
    });
    initGraph()
      .then(refresh)
      .then(async () => {
        setReady(true);
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
    return () => {
      off();
    };
  }, [refresh, count]);

  const value = useMemo(
    () => ({ progress, ready, error, findings, meds, doctors, talk, stats, rest, refresh }),
    [progress, ready, error, findings, meds, doctors, talk, stats, rest, refresh],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useGraph(): State {
  const v = useContext(Ctx);
  if (!v) throw new Error('useGraph outside GraphProvider');
  return v;
}
