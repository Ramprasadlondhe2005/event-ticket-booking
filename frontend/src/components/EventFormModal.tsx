import { X } from 'lucide-react';
import React, { useState } from 'react';
import { EventItem, EventPayload } from '../types';
import { toDateTimeLocalValue } from '../utils/formatters';

interface EventFormModalProps {
  initialEvent?: EventItem | null;
  onClose: () => void;
  onSubmit: (payload: EventPayload) => Promise<void>;
}

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'workshop'];

export function EventFormModal({ initialEvent, onClose, onSubmit }: EventFormModalProps) {
  const [eventCode, setEventCode] = useState(initialEvent?.eventCode ?? '');
  const [name, setName] = useState(initialEvent?.name ?? '');
  const [venue, setVenue] = useState(initialEvent?.venue ?? '');
  const [category, setCategory] = useState(initialEvent?.category ?? 'concert');
  const [dateTime, setDateTime] = useState(toDateTimeLocalValue(initialEvent?.dateTime));
  const [ticketPrice, setTicketPrice] = useState(String(initialEvent?.ticketPrice ?? 500));
  const [seatsAvailable, setSeatsAvailable] = useState(String(initialEvent?.seatsAvailable ?? 100));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedSeats = Number(seatsAvailable);
    const parsedPrice = Number(ticketPrice);
    if (!Number.isInteger(parsedSeats) || parsedSeats < 0) {
      setError('Seats available must be a whole number of 0 or greater.');
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Ticket price must be a non-negative number.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        eventCode: eventCode.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category: category.trim(),
        dateTime: new Date(dateTime).toISOString(),
        ticketPrice: parsedPrice,
        seatsAvailable: parsedSeats,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-stone-900">
            {initialEvent ? 'Edit Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-code" className="mb-1 block text-xs font-semibold text-stone-700">
                Event Code
              </label>
              <input
                id="evt-code"
                required
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="CON-2026-01"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="evt-cat" className="mb-1 block text-xs font-semibold text-stone-700">
                Category
              </label>
              <select
                id="evt-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm capitalize focus:border-amber-600 focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="evt-name" className="mb-1 block text-xs font-semibold text-stone-700">
              Event Name
            </label>
            <input
              id="evt-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Indie Rock Night"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="evt-venue" className="mb-1 block text-xs font-semibold text-stone-700">
              Venue
            </label>
            <input
              id="evt-venue"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Phoenix Arena, Pune"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label htmlFor="evt-price" className="mb-1 block text-xs font-semibold text-stone-700">
                Ticket Price (₹)
              </label>
              <input
                id="evt-price"
                type="number"
                min={0}
                step="0.01"
                required
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-1">
              <label htmlFor="evt-seats" className="mb-1 block text-xs font-semibold text-stone-700">
                Seats Available
              </label>
              <input
                id="evt-seats"
                type="number"
                min={0}
                step={1}
                required
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-1">
              <label htmlFor="evt-date" className="mb-1 block text-xs font-semibold text-stone-700">
                Date & Time
              </label>
              <input
                id="evt-date"
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-2.5 py-2 text-xs focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
            >
              {saving ? 'Saving...' : initialEvent ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
