import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { logOut } from '../../firebase/auth.js';
import { useNow } from '../../hooks/useEnvironment.js';
import { formatHijri } from '../../lib/dates.js';
import StarPattern from '../background/StarPattern.jsx';
import Logo from './Logo.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import { ChartIcon, HomeIcon, LogoutIcon, SettingsIcon, TargetIcon } from '../ui/Icons.jsx';

const NAV = [
  { to: '/app', label: 'Dashboard', icon: HomeIcon, end: true },
  { to: '/app/goals', label: 'Goals', icon: TargetIcon },
  { to: '/app/reports', label: 'Reports', icon: ChartIcon },
  { to: '/app/settings', label: 'Settings', icon: SettingsIcon },
];

/** Gregorian + Hijri date, in the user's chosen timezone. */
export function HeaderDate({ className = '' }) {
  const { settings } = useAuth();
  const now = useNow();
  const tz = settings.timezone;
  let greg = '';
  try {
    greg = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: tz }).format(now);
  } catch {
    greg = now.toDateString();
  }
  return (
    <div className={`text-right leading-tight ${className}`}>
      <p className="text-xs font-semibold text-navy-800 dark:text-ivory-100">{greg}</p>
      <p className="text-xs text-jade-600 dark:text-gold-300">{formatHijri(now, tz)}</p>
    </div>
  );
}

function UserMenu() {
  const { user, profile, displayName } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (e.type === 'keydown' && e.key !== 'Escape') return;
      if (e.type === 'mousedown' && ref.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const photo = user?.photoURL || profile?.photoURL;
  const initial = (displayName || '?').trim().charAt(0).toUpperCase();

  const onSignOut = async () => {
    setOpen(false);
    await logOut();
    navigate('/', { replace: true });
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-gold-500/50 bg-jade-600 text-sm font-bold text-ivory-50"
      >
        {photo ? <img src={photo} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : initial}
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-gold-500/30 bg-ivory-50 shadow-xl dark:bg-navy-800"
        >
          <div className="border-b border-gold-500/15 px-4 py-3">
            <p className="truncate text-sm font-semibold">{displayName}</p>
            <p className="muted truncate text-xs">{user?.email}</p>
          </div>
          <Link
            role="menuitem"
            to="/app/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-gold-500/10"
          >
            <SettingsIcon className="h-4 w-4" /> Settings
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-rose-700 hover:bg-rose-500/10 dark:text-rose-300"
          >
            <LogoutIcon className="h-4 w-4" /> Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Shell for every signed-in page: header, desktop nav, mobile bottom nav. */
export default function AppLayout() {
  const location = useLocation();

  // Scroll to top on page change (but not on hash/filters).
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="relative isolate min-h-screen pb-24 md:pb-12">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-gold-500 px-4 py-2 text-navy-900 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <StarPattern />

      <header className="no-print sticky top-0 z-30 border-b border-gold-500/15 bg-ivory-100/85 backdrop-blur-md dark:bg-navy-900/85">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-2.5">
          <Link to="/app" aria-label="Mizan dashboard">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-gold-500/15 text-jade-700 dark:text-gold-300'
                      : 'text-navy-800/75 hover:text-navy-900 dark:text-ivory-200/70 dark:hover:text-ivory-50'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <HeaderDate className="hidden sm:block" />
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 py-6 md:py-8">
        <Outlet />
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Main"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-gold-500/20 bg-ivory-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden dark:bg-navy-900/95"
      >
        <ul className="grid grid-cols-4">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${
                    isActive ? 'text-jade-600 dark:text-gold-300' : 'text-navy-800/60 dark:text-ivory-200/60'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
