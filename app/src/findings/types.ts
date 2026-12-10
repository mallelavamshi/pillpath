export type Kind = 'direct' | 'enzyme' | 'stacked' | 'duplicate';
export type Severity = 'major' | 'strong' | 'stacked' | 'moderate' | 'minor';
export type Doctor = { id?: string; name: string; specialty: string };
export type PathNode = { id: string; label: string; name: string; props: Record<string, unknown> };
export type PathRel = { id: string; from: string; to: string; type: string; props: Record<string, unknown> };
export type PathView = { nodes: PathNode[]; rels: PathRel[] };
export type Finding = {
  key: string;
  kind: Kind;
  severity: Severity;
  title: string;
  products: string[];
  prescribers: Doctor[];
  path: PathView;
  cypher: string;
  /** Risks both ingredients raise (direct interactions only). */
  why: string[];
};
/** One element of a Relate WASM path value: nodes and relationships alternate. */
export type WireNode = { kind: 'node'; id: number; labels: string[]; properties: Record<string, unknown> };
export type WireRel = { kind: 'relationship'; id: number; type: string; start_node: number; end_node: number; properties: Record<string, unknown> };
export type WirePath = Array<WireNode | WireRel>;
export type FindingRow = { kind: Kind; severity: Severity; title: string; path: WirePath | WirePath[]; products: string[]; prescribers: Doctor[]; why?: string[] };
