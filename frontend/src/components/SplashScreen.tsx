import { ArrowRight, Sparkles, Ticket } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

const SPLASH_STORAGE_KEY = 'stagepass_splash_seen';

interface SplashScreenProps {
  durationMs?: number;
  onFinish?: () => void;
}

export function SplashScreen({ durationMs = 2000, onFinish }: SplashScreenProps) {
  const [visible, setVisible] = useState<boolean>(
    () => sessionStorage.getItem(SPLASH_STORAGE_KEY) !== '1'
  );
  const finishedRef = useRef(false);

  const dismiss = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    sessionStorage.setItem(SPLASH_STORAGE_KEY, '1');
    setVisible(false);
    onFinish?.();
  }, [onFinish]);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(dismiss, durationMs);
    return () => window.clearTimeout(timer);
  }, [visible, durationMs, dismiss]);

  if (!visible) {
    return null;
  }

  return (
    <div
      data-testid="splash-screen"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-stone-950 px-6 text-white"
    >
      <div className="pointer-events-none absolute -top-24 h-80 w-80 rounded-full bg-amber-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 h-72 w-72 rounded-full bg-orange-500/10 blur-3xl" />

      <div className="relative z-10 flex max-w-lg flex-col items-center text-center animate-fade-in-up">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-600 shadow-lg shadow-amber-600/30">
          <Ticket className="h-8 w-8 text-white" />
        </div>

        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-stone-800 bg-stone-900/80 px-3 py-1 text-xs font-medium text-amber-400">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Instant Verified Ticketing</span>
        </div>

        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">StagePass</h1>
        <p className="mt-3 text-base text-stone-300 sm:text-lg">
          Curated Live Experiences. Verified Real-Time Seats.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs text-stone-400">
          <span className="rounded-full border border-stone-800 bg-stone-900 px-3 py-1">
            Concerts & Tours
          </span>
          <span className="rounded-full border border-stone-800 bg-stone-900 px-3 py-1">
            Tech Conferences
          </span>
          <span className="rounded-full border border-stone-800 bg-stone-900 px-3 py-1">
            Sports & Theatre
          </span>
        </div>

        <div className="mt-8 h-1 w-48 overflow-hidden rounded-full bg-stone-800">
          <div
            className="h-full rounded-full bg-amber-500 animate-splash-progress"
            style={{ animationDuration: `${durationMs}ms` }}
          />
        </div>

        <button
          type="button"
          onClick={dismiss}
          className="mt-6 inline-flex items-center gap-2 rounded-xl border border-stone-700 bg-stone-900 px-4 py-2 text-xs font-semibold text-stone-200 transition hover:border-amber-500 hover:bg-stone-800 hover:text-white"
        >
          <span>Enter StagePass</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
