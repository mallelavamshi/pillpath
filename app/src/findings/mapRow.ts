import type { Finding, FindingRow, PathView, WirePath } from './types';

const isWirePath = (v: unknown): v is WirePath => Array.isArray(v) && (v.length === 0 || (typeof v[0] === 'object' && v[0] !== null && 'kind' in v[0]));

/** One Relate path, or a list of them, as a single de-duplicated node/relationship view. */
export function toPathView(value: WirePath | WirePath[]): PathView {
  const paths: WirePath[] = isWirePath(value) && value.length > 0 ? [value] : (value as WirePath[]);
  const nodes = new Map<string, PathView['nodes'][number]>();
  const rels = new Map<string, PathView['rels'][number]>();
  for (const p of paths) {
    for (const el of p) {
      if (el.kind === 'node') {
        const id = String(el.id);
        if (!nodes.has(id)) nodes.set(id, { id, label: el.labels[0] ?? '', name: String(el.properties.name ?? el.properties.id ?? id), props: el.properties });
      } else {
        const id = String(el.id);
        if (!rels.has(id)) rels.set(id, { id, from: String(el.start_node), to: String(el.end_node), type: el.type, props: el.properties });
      }
    }
  }
  return { nodes: [...nodes.values()], rels: [...rels.values()] };
}

export function mapRow(row: FindingRow, cypher: string): Finding {
  return {
    key: `${row.kind}:${row.title}`,
    kind: row.kind,
    severity: row.severity,
    title: row.title,
    products: row.products,
    prescribers: row.prescribers,
    path: toPathView(row.path),
    cypher,
    why: row.why ?? [],
  };
}
