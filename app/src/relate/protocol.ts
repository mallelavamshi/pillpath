export type Params = Record<string, unknown>;
/** `products`: ids the patient has on this device beyond the shipped demo (catalog ids or 'ing:<name>'), so the
 * worker loads their interactions before it reports ready. */
export type Request =
  | { id: number; type: 'init'; base: string; products?: string[] }
  | { id: number; type: 'query'; cypher: string; params?: Params }
  | { id: number; type: 'ensure'; products?: string[]; names?: string[] }
  | { id: number; type: 'reset' };
/** 'rest' runs after 'ready': the interactions that touch none of the patient's ingredients, streamed in between queries. */
export type Progress = { stage: 'engine' | 'download' | 'load' | 'ready' | 'rest' | 'complete'; pct: number; mode?: StoreMode };
export type StoreMode = 'bundle' | 'opfs' | 'memory';
export type Ok = { id: number; ok: true; rows?: unknown[]; mode?: StoreMode };
export type Fail = { id: number; ok: false; error: string };
export type ProgressMsg = { id: -1; ok?: undefined; progress: Progress };
export type Response = Ok | Fail | ProgressMsg;
type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;
export type Outgoing = DistributiveOmit<Request, 'id'>;
