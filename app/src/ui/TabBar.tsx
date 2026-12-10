import clsx from 'clsx';
import { NavLink } from 'react-router-dom';

const TABS = [
  { to: '/', label: 'Today', icon: 'M4 12h4l3-7 4 14 3-7h2' },
  { to: '/meds', label: 'Medicines', icon: 'M8.5 15.5l7-7a3.5 3.5 0 0 0-5-5l-7 7a3.5 3.5 0 0 0 5 5zM7 7l5 5' },
  { to: '/check', label: 'Can he?', icon: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm5-2 4 4' },
  { to: '/doctors', label: 'Doctors', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0' },
  { to: '/graph', label: 'Graph', icon: 'M6 6l6 12 6-12M6 6h12' },
];

export function TabBar() {
  return (
    <nav className="no-print sticky bottom-0 z-30 grid grid-cols-5 border-t border-rule bg-white pb-[env(safe-area-inset-bottom)]" aria-label="Main">
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.to === '/'}
          className={({ isActive }) => clsx('flex flex-col items-center gap-0.5 py-2 text-[12px]', isActive ? 'font-bold text-ink' : 'text-ink-soft')}
        >
          {({ isActive }) => (
            <>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={isActive ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={t.icon} />
              </svg>
              {t.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
