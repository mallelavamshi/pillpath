const LINE: Record<string, string> = {
  rao: '#E0457B', lopez: '#2F7BD8', kim: '#1FA37A', patel: '#F2A900', self: '#6B5BD2', candidate: '#1B2433',
};
const SPARE = ['#0E9AA7', '#B5541C', '#7A8B1F'];

/** Each prescriber is a transit line with its own colour; the store shelf is violet, a checked item is ink. */
export function lineColor(doctorId: string | undefined): string {
  if (!doctorId) return '#8A94A6';
  if (LINE[doctorId]) return LINE[doctorId];
  let h = 0;
  for (const c of doctorId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return SPARE[h % SPARE.length];
}

export function doctorLabel(name: string, specialty?: string): string {
  if (specialty === 'Self') return 'Store-bought';
  return specialty ? `${name}, ${specialty.toLowerCase()}` : name;
}
