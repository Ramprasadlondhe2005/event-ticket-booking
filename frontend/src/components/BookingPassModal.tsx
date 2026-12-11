import { CalendarClock, MapPin, Printer, Ticket, X } from 'lucide-react';
import { BookingItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/formatters';

interface BookingPassModalProps {
  booking: BookingItem;
  onClose: () => void;
}

export function BookingPassModal({ booking, onClose }: BookingPassModalProps) {
  const passReference = `PASS-${booking.id.slice(-6).toUpperCase()}`;

  return (
    <div className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-pass-title"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl"
      >
        <div className="flex items-center justify-between bg-stone-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-600">
              <Ticket className="h-4 w-4 text-white" />
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-stone-400">StagePass E-Ticket</p>
              <p id="booking-pass-title" className="font-mono text-sm font-bold tracking-wider">
                {passReference}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pass modal"
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-700">
              {booking.status}
            </span>
            {booking.event?.eventCode && (
              <span className="font-mono text-xs font-medium text-stone-500">
                {booking.event.eventCode}
              </span>
            )}
          </div>

          <div>
            <h2 className="text-xl font-bold text-stone-900">
              {booking.event?.name ?? 'Event (Removed)'}
            </h2>
            {booking.event && (
              <div className="mt-2 space-y-1 text-sm text-stone-600">
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-stone-400" />
                  <span>{booking.event.venue}</span>
                </p>
                <p className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 shrink-0 text-stone-400" />
                  <span>{formatEventDate(booking.event.dateTime)}</span>
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-dashed border-stone-300 pt-4">
            <div className="grid grid-cols-2 gap-4 rounded-xl bg-stone-50 p-3.5 text-sm">
              <div>
                <p className="text-xs text-stone-500">Admits</p>
                <p className="font-mono font-bold text-stone-900">
                  {booking.tickets} {booking.tickets === 1 ? 'Guest' : 'Guests'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-stone-500">Total Paid</p>
                <p className="font-mono font-bold text-stone-900">
                  {formatCurrency(booking.totalPrice)}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-stone-400">
              Issued on {formatEventDate(booking.bookedAt)}
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
            >
              <Printer className="h-4 w-4" />
              Print Pass
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
