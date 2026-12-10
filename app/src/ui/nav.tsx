export const NAV = [
  { to: '/', label: 'Today', long: 'Today', icon: 'M4 12h4l3-7 4 14 3-7h2' },
  { to: '/meds', label: 'Medicines', long: 'His medicines', icon: 'M8.5 15.5l7-7a3.5 3.5 0 0 0-5-5l-7 7a3.5 3.5 0 0 0 5 5zM7 7l5 5' },
  { to: '/check', label: 'Can he?', long: 'Can he have this?', icon: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm5-2 4 4' },
  { to: '/doctors', label: 'Doctors', long: 'Doctors', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0' },
  { to: '/graph', label: 'Map', long: 'His medicine map', icon: 'M6 6l6 12 6-12M6 6h12' },
];

export function NavIcon({ d, bold, className = 'h-6 w-6' }: { d: string; bold?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={bold ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

/** Routes that belong to a tab without being the tab itself. */
export const tabOf = (path: string) =>
  path.startsWith('/finding') ? '/' : path.startsWith('/doctor/') ? '/doctors' : path;
