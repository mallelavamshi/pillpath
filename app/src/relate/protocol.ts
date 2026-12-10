export type Params = Record<string, unknown>;
export type Request =
  | { id: number; type: 'init'; base: string }
  | { id: number; type: 'query'; cypher: string; params?: Params }
  | { id: number; type: 'reset' };
export type Progress = { stage: 'engine' | 'download' | 'load' | 'ready'; pct: number; mode?: StoreMode };
export type StoreMode = 'bundle' | 'opfs' | 'memory';
export type Ok = { id: number; ok: true; rows?: unknown[]; mode?: StoreMode };
export type Fail = { id: number; ok: false; error: string };
export type ProgressMsg = { id: -1; ok?: undefined; progress: Progress };
export type Response = Ok | Fail | ProgressMsg;
type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;
export type Outgoing = DistributiveOmit<Request, 'id'>;
