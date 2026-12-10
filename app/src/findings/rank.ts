import type { Finding, Severity } from './types';

export const SEVERITY_ORDER: Severity[] = ['major', 'strong', 'stacked', 'moderate', 'minor'];

export function rankFindings(findings: Finding[]): Finding[] {
  return [...findings].sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) || b.prescribers.length - a.prescribers.length,
  );
}
