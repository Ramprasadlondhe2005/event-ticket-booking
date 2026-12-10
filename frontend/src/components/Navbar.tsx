import { Calendar, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();

  if (!user) {
    return null;
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-stone-900 text-white'
        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-stone-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-600 text-white">
              <Ticket className="h-4 w-4" />
            </span>
            <span>StagePass</span>
          </Link>

          <nav className="flex items-center gap-1.5">
            <NavLink to="/" end className={linkClass}>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Events
              </span>
            </NavLink>
            <NavLink to="/my-bookings" className={linkClass}>
              My Bookings
            </NavLink>
            {user.role === 'admin' && (
              <NavLink to="/admin" className={linkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Studio
                </span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-stone-900">{user.name}</p>
            <p className="text-xs uppercase tracking-wider text-stone-500">{user.role}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
