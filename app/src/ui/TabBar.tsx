import clsx from 'clsx';
import { Link, useLocation } from 'react-router-dom';
import { NAV, NavIcon, tabOf } from './nav';

/** Phone navigation: a floating, frosted pill bar. */
export function TabBar() {
  const here = tabOf(useLocation().pathname);
  return (
    <nav
      className="no-print fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+10px)] z-30 grid grid-cols-5 gap-1 rounded-[28px] bg-white/85 p-1.5 shadow-float backdrop-blur-xl lg:hidden"
      aria-label="Main"
    >
      {NAV.map((t) => {
        const on = here === t.to;
        return (
          <Link
            key={t.to}
            to={t.to}
            aria-current={on ? 'page' : undefined}
            className={clsx(
              'flex flex-col items-center gap-0.5 rounded-[22px] py-1.5 text-[11.5px] transition-colors duration-200',
              on ? 'bg-ink font-bold text-white' : 'text-ink-soft',
            )}
          >
            <NavIcon d={t.icon} bold={on} className="h-[22px] w-[22px]" />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
