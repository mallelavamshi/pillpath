import { ensureItems, query } from '../relate/client';
import { mapRow } from './mapRow';
import { FINDING_QUERIES, Q } from './queries';
import { rankFindings } from './rank';
import type { Finding, FindingRow } from './types';

export async function getFindings(patient: string): Promise<Finding[]> {
  const all = await Promise.all(
    Object.values(FINDING_QUERIES).map(async (cy) => (await query<FindingRow>(cy, { patient })).map((r) => mapRow(r, cy))),
  );
  return rankFindings(all.flat());
}

export async function canHave(patient: string, name: string): Promise<Finding[]> {
  await ensureItems([name]);
  const rows = await query<FindingRow>(Q.canHave, { patient, q: name.toLowerCase() });
  return rankFindings(rows.map((r) => mapRow(r, Q.canHave)));
}
