import type { Finding, Kind, PathNode } from './types';

/** One doctor's line on the transit map: doctor -> product -> ingredient(s) -> hub. */
export type Branch = { doctorId: string; doctor: string; specialty: string; product: string; ingredients: string[]; link: string };
/** Where the lines meet: the interaction, the enzyme, the shared risk or the shared ingredient. */
export type Hub = { kind: Kind; name: string; detail: string };
export type Route = { branches: Branch[]; hub: Hub };

const VERB: Record<string, string> = {
  INHIBITS: 'slows',
  INDUCES: 'speeds up',
  METABOLIZED_BY: 'cleared by',
  RAISES_RISK_OF: 'raises risk',
  INTERACTS_WITH: 'interacts',
  CONTAINS: 'contains',
};
const CAUSE = new Set(['INHIBITS', 'INDUCES']);

export function toRoute(f: Finding): Route {
  const { nodes, rels } = f.path;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const hubNode: PathNode | undefined =
    nodes.find((n) => n.label === 'Effect' || n.label === 'Enzyme') ??
    (f.kind === 'duplicate' ? nodes.find((n) => n.label === 'Ingredient') : undefined);
  const interaction = rels.find((r) => r.type === 'INTERACTS_WITH');

  const linkOf = (ingredientId: string): { verb: string; type: string } => {
    const r = hubNode ? rels.find((x) => (x.from === ingredientId && x.to === hubNode.id) || (x.to === ingredientId && x.from === hubNode.id)) : interaction;
    return { verb: r ? VERB[r.type] ?? r.type.toLowerCase() : 'interacts', type: r?.type ?? '' };
  };

  const covered = new Set<string>();
  const branches: (Branch & { cause: boolean })[] = [];
  for (const p of nodes.filter((n) => n.label === 'Product')) {
    const doc = rels.filter((r) => r.type === 'PRESCRIBED' && r.to === p.id).map((r) => byId.get(r.from))[0];
    const ings = rels.filter((r) => r.type === 'CONTAINS' && r.from === p.id).map((r) => byId.get(r.to)!).filter((i) => i && i.id !== hubNode?.id);
    ings.forEach((i) => covered.add(i.id));
    const link = f.kind === 'duplicate' ? { verb: 'contains', type: 'CONTAINS' } : ings[0] ? linkOf(ings[0].id) : { verb: '', type: '' };
    branches.push({
      doctorId: String(doc?.props.id ?? ''), doctor: doc?.name ?? '', specialty: String(doc?.props.specialty ?? ''),
      product: p.name, ingredients: ings.map((i) => i.name), link: link.verb, cause: CAUSE.has(link.type),
    });
  }
  // A "Can he have this?" candidate is not on the patient's list, so its ingredient has no product in the path.
  for (const i of nodes.filter((n) => n.label === 'Ingredient' && !covered.has(n.id) && n.id !== hubNode?.id)) {
    const link = linkOf(i.id);
    branches.unshift({ doctorId: 'candidate', doctor: '', specialty: '', product: f.products[0] ?? i.name, ingredients: [i.name], link: link.verb, cause: CAUSE.has(link.type) });
  }
  // A "Can he have this?" duplicate: the candidate product is not in the path, its ingredient is the hub.
  const cand = f.products[0];
  if (f.kind === 'duplicate' && cand && cand.toLowerCase() !== hubNode?.name.toLowerCase() && !branches.some((b) => b.product === cand)) {
    branches.unshift({ doctorId: 'candidate', doctor: '', specialty: '', product: cand, ingredients: [], link: 'contains', cause: false });
  }
  branches.sort((a, b) => Number(b.cause) - Number(a.cause) || Number(b.doctorId === 'candidate') - Number(a.doctorId === 'candidate'));

  const hub: Hub = hubNode
    ? { kind: f.kind, name: hubNode.name, detail: String(hubNode.props.plain ?? '') }
    : { kind: f.kind, name: String(interaction?.props.level ?? 'Interaction'), detail: '' };
  return { branches: branches.map(({ cause: _c, ...b }) => b), hub };
}
