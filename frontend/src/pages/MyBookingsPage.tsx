import { CalendarClock, MapPin, Ticket } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { bookingsApi } from '../api/client';
import { BookingPassModal } from '../components/BookingPassModal';
import { BookingItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/formatters';

export interface MyBookingsApi {
  getMyBookings: () => Promise<BookingItem[]>;
  cancelBooking: (bookingId: string) => Promise<BookingItem>;
}

const DEFAULT_API: MyBookingsApi = {
  getMyBookings: () => bookingsApi.getMyBookings(),
  cancelBooking: (id) => bookingsApi.cancelBooking(id),
};

export function MyBookingsPage({ api = DEFAULT_API }: { api?: MyBookingsApi }) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [selectedPass, setSelectedPass] = useState<BookingItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getMyBookings();
      setBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch your bookings.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    setError(null);
    setNotice(null);
    try {
      const updated = await api.cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? { ...item, status: updated.status } : item))
      );
      setNotice('Booking cancelled and seats returned to inventory.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">
          Pass Wallet
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-stone-900">My Bookings</h1>
      </div>

      {notice && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-2xl border border-stone-200 bg-white" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <Ticket className="mx-auto mb-2 h-8 w-8 text-stone-400" />
          <p className="font-semibold text-stone-800">You have not booked any tickets yet</p>
          <p className="mt-1 text-sm text-stone-500">
            Explore upcoming events and reserve your seats anytime.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted = booking.event
              ? new Date(booking.event.dateTime) <= new Date()
              : false;
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {booking.event?.eventCode && (
                      <span className="font-mono text-xs text-stone-500">
                        {booking.event.eventCode}
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-stone-900">
                    {booking.event?.name ?? 'Event (Removed)'}
                  </h2>

                  {booking.event && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-stone-400" />
                        {booking.event.venue}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="h-3.5 w-3.5 text-stone-400" />
                        {formatEventDate(booking.event.dateTime)}
                      </span>
                    </div>
                  )}

                  <p className="text-xs text-stone-400">
                    Booked on {formatEventDate(booking.bookedAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-stone-500">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="font-mono text-lg font-bold text-stone-900">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {booking.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => setSelectedPass(booking)}
                        className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
                      >
                        View Pass
                      </button>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => handleCancel(booking.id)}
                        className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                      >
                        {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedPass && (
        <BookingPassModal booking={selectedPass} onClose={() => setSelectedPass(null)} />
      )}
    </main>
  );
}
