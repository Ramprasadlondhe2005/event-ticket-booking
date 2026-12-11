import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  MapPin,
  Mic2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Theater,
  Presentation,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const CATEGORIES = [
  {
    name: 'Concerts',
    desc: 'Arena tours, acoustic nights, and live festivals.',
    icon: Mic2,
    accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  },
  {
    name: 'Conferences',
    desc: 'Engineering summits, AI keynotes, and workshops.',
    icon: Presentation,
    accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  },
  {
    name: 'Sports',
    desc: 'Stadium finals, marathons, and championship nights.',
    icon: Trophy,
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
  {
    name: 'Theatre',
    desc: 'Stage revivals, plays, and intimate auditorium shows.',
    icon: Theater,
    accent: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  },
];

const HIGHLIGHTS = [
  {
    title: 'Atomic Seat Reservation',
    desc: 'Real-time conditional locking prevents double-booking even when the final seats sell fast.',
    icon: ShieldCheck,
  },
  {
    title: 'Instant E-Ticket Pass',
    desc: 'Every confirmed order issues a verifiable PASS reference with locked-in booking price.',
    icon: Ticket,
  },
  {
    title: '1-Click Cancellation',
    desc: 'Plans changed? Cancel confirmed upcoming bookings before showtime and release seats instantly.',
    icon: RefreshCw,
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-stone-950 text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-600 text-white shadow-md shadow-amber-600/25">
            <Ticket className="h-4 w-4" />
          </span>
          <span>StagePass</span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="rounded-xl px-4 py-2 text-sm font-medium text-stone-300 transition hover:bg-stone-900 hover:text-white"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-500"
          >
            Create Account
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:pt-14">
        <section className="relative grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="pointer-events-none absolute -left-20 -top-12 h-72 w-72 rounded-full bg-amber-600/15 blur-3xl" />

          <div className="relative space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-stone-800 bg-stone-900 px-3.5 py-1 text-xs font-medium text-amber-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Real-Time Seat Availability · Zero Overbooking</span>
            </div>

            <h1 className="text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Book Unforgettable Live Events Without the Chaos.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-stone-300 sm:text-lg">
              Discover upcoming concerts, tech conferences, sports finals, and theatre shows. Filter
              by venue or budget, reserve verified seats in seconds, and carry instant digital
              passes in one clean wallet.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-amber-600/25 transition hover:bg-amber-500"
              >
                <span>Explore Upcoming Events</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-stone-700 bg-stone-900 px-5 py-3 text-sm font-semibold text-stone-200 transition hover:border-stone-500 hover:bg-stone-800"
              >
                Create Free Account
              </Link>
            </div>
          </div>

          <div className="relative lg:col-span-5">
            <div className="rounded-3xl border border-stone-800 bg-stone-900/90 p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-stone-800 pb-4">
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                  Featured Show
                </span>
                <span className="font-mono text-xs text-stone-400">CON-PUN-101</span>
              </div>

              <div className="mt-5 space-y-3">
                <h2 className="text-2xl font-bold text-white">Prateek Kuhad — Silhouettes Tour</h2>
                <div className="space-y-1.5 text-sm text-stone-400">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-amber-500" />
                    <span>Mahalaxmi Lawns, Pune</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-amber-500" />
                    <span>Upcoming Schedule · Instant Pass</span>
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-dashed border-stone-700 pt-5">
                <div>
                  <p className="text-xs uppercase tracking-wider text-stone-500">From</p>
                  <p className="font-mono text-2xl font-bold text-white">₹1,499</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verified Inventory
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.name}
                className="rounded-2xl border border-stone-800 bg-stone-900/60 p-5 transition hover:border-stone-700"
              >
                <div
                  className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border ${item.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-white">{item.name}</h3>
                <p className="mt-1 text-sm text-stone-400">{item.desc}</p>
              </div>
            );
          })}
        </section>

        <section className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-stone-800/80 bg-stone-900/40 p-5"
              >
                <Icon className="mb-3 h-5 w-5 text-amber-400" />
                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-400">{item.desc}</p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
