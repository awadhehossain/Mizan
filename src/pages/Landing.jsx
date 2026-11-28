import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import StarPattern from '../components/background/StarPattern.jsx';
import ErrorBoundary from '../components/ui/ErrorBoundary.jsx';
import Logo from '../components/layout/Logo.jsx';
import ThemeToggle from '../components/layout/ThemeToggle.jsx';
import StarIcon from '../components/ui/StarIcon.jsx';
import { ChartIcon, PlusIcon, ShieldIcon, TargetIcon } from '../components/ui/Icons.jsx';

// The 3D scene is the heaviest thing on this page — load it after the text has painted.
const HeroScene = lazy(() => import('../components/background/HeroScene.jsx'));

const FEATURES = [
  { icon: PlusIcon, title: 'Log in two taps', text: 'Pick good or bad, tap a preset. Add a weight from 1 to 5 and an optional private note.' },
  { icon: TargetIcon, title: 'Daily to yearly goals', text: 'Aim for good points and set a limit for bad ones — per day, week, month or year.' },
  { icon: StarIcon, title: 'A face that feels it', text: 'A 3D face brightens as good deeds grow and saddens when bad ones pile up.' },
  { icon: ChartIcon, title: 'Reports to reflect on', text: 'Trends, categories, a calendar heatmap and streaks. Export to PDF or CSV.' },
];

export default function Landing() {
  const { user } = useAuth();
  const cta = user ? { to: '/app', label: 'Open my dashboard' } : { to: '/login', label: 'Begin with Bismillah' };

  return (
    <div className="relative isolate">
      {/* ---------------- hero (always a night sky, in both themes) ---------------- */}
      <section className="relative flex min-h-[92vh] flex-col overflow-hidden bg-[radial-gradient(ellipse_at_70%_30%,#1a3450_0%,#0b1b2b_55%,#06111c_100%)] text-ivory-50">
        <div className="absolute inset-0">
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <HeroScene />
            </Suspense>
          </ErrorBoundary>
        </div>

        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4">
          <Logo onDark />
          <div className="flex items-center gap-2 [&_.icon-btn]:text-ivory-100 [&_.icon-btn:hover]:bg-white/10">
            <ThemeToggle />
            <Link to={cta.to} className="btn-ghost border-gold-400/50 text-ivory-50">
              {user ? 'Dashboard' : 'Sign in'}
            </Link>
          </div>
        </header>

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-4 pb-16">
          <div className="max-w-xl rounded-3xl bg-navy-950/35 p-6 text-center backdrop-blur-[2px] md:bg-transparent md:p-0 md:text-left md:backdrop-blur-none">
            <p lang="ar" dir="rtl" className="arabic text-xl text-gold-300 md:text-2xl">
              بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
            </p>
            <h1 className="mt-4 font-display text-5xl leading-tight font-bold md:text-6xl">
              Weigh your days.
              <span className="block text-gold-400">Grow your good.</span>
            </h1>
            <p className="mt-5 text-lg text-ivory-100/80">
              <span className="font-semibold text-gold-300">Mizan</span> (ميزان, “the scale”) is a private space to track your everyday good
              and bad deeds, set goals, and reflect — with a face that smiles as your good grows.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start">
              <Link to={cta.to} className="btn-primary px-6 py-3 text-base">
                {cta.label}
              </Link>
              <a href="#features" className="btn-ghost border-ivory-100/30 px-6 py-3 text-base text-ivory-50">
                How it works
              </a>
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-b from-transparent to-ivory-100 dark:to-navy-900" />
      </section>

      {/* ---------------- features ---------------- */}
      <main className="relative">
        <StarPattern fixed={false} />
        <section id="features" className="mx-auto max-w-6xl px-4 py-20">
          <h2 className="heading text-center text-3xl md:text-4xl">Everything you need to reflect, nothing you don’t</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <article key={title} className="arch-card text-center">
                <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gold-500/15 text-gold-600 dark:text-gold-300">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="font-display text-lg font-bold">{title}</h3>
                <p className="muted mt-2 text-sm">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-4 pb-20">
          <div className="plain-card flex flex-col items-center gap-4 p-8 text-center md:flex-row md:text-left">
            <ShieldIcon className="h-14 w-14 shrink-0 text-jade-600 dark:text-jade-300" />
            <div>
              <h2 className="heading text-2xl">Private by design</h2>
              <p className="muted mt-2 text-sm">
                Your deeds are visible to you alone — guarded by database security rules, with no public profiles and no sharing. In
                keeping with the Islamic value of covering one’s faults, Mizan is for your own reflection. Export or delete everything at
                any time.
              </p>
            </div>
          </div>
          <div className="mt-12 text-center">
            <Link to={cta.to} className="btn-primary px-8 py-3 text-base">
              {cta.label}
            </Link>
          </div>
        </section>

        <footer className="border-t border-gold-500/15 py-8 text-center text-xs">
          <p className="muted">Mizan — a personal deeds tracker. Made with care.</p>
        </footer>
      </main>
    </div>
  );
}
