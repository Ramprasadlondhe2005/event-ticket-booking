import { Pencil, Plus, Trash2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { eventsApi } from '../api/client';
import { EventFormModal } from '../components/EventFormModal';
import { EventItem, EventPayload } from '../types';
import { formatCurrency, formatEventDate } from '../utils/formatters';

export interface AdminPanelApi {
  listAllEvents: () => Promise<EventItem[]>;
  createEvent: (payload: EventPayload) => Promise<EventItem>;
  updateEvent: (id: string, payload: Partial<EventPayload>) => Promise<EventItem>;
  deleteEvent: (id: string) => Promise<void>;
  addSeats: (id: string, seats: number) => Promise<EventItem>;
}

const DEFAULT_API: AdminPanelApi = {
  listAllEvents: () => eventsApi.listEvents(true),
  createEvent: (payload) => eventsApi.createEvent(payload),
  updateEvent: (id, payload) => eventsApi.updateEvent(id, payload),
  deleteEvent: (id) => eventsApi.deleteEvent(id),
  addSeats: (id, seats) => eventsApi.addSeats(id, seats),
};

export function AdminPanel({ api = DEFAULT_API }: { api?: AdminPanelApi }) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [seatsToAdd, setSeatsToAdd] = useState('25');

  const summary = useMemo(() => {
    const now = Date.now();
    return {
      totalEvents: events.length,
      upcomingEvents: events.filter((e) => new Date(e.dateTime).getTime() > now).length,
      soldOutEvents: events.filter((e) => e.seatsAvailable <= 0).length,
      totalSeats: events.reduce((acc, e) => acc + e.seatsAvailable, 0),
    };
  }, [events]);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listAllEvents();
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load events.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleSaveEvent = async (payload: EventPayload) => {
    if (editingEvent) {
      const updated = await api.updateEvent(editingEvent.id, payload);
      setEvents((prev) => prev.map((e) => (e.id === editingEvent.id ? updated : e)));
    } else {
      const created = await api.createEvent(payload);
      setEvents((prev) => [...prev, created]);
    }
    setShowFormModal(false);
    setEditingEvent(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError(null);
    setDeleting(true);
    try {
      await api.deleteEvent(deleteTarget.id);
      setEvents((prev) => prev.filter((e) => e.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete event.');
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmAddSeats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seatTarget) return;
    const count = Number(seatsToAdd);
    if (!Number.isInteger(count) || count < 1) {
      setError('Seats to add must be a whole number of at least 1.');
      return;
    }

    setError(null);
    try {
      const updated = await api.addSeats(seatTarget.id, count);
      setEvents((prev) => prev.map((ev) => (ev.id === seatTarget.id ? updated : ev)));
      setSeatTarget(null);
      setSeatsToAdd('25');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add seats.');
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">
            Organizer Controls
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">Admin Studio</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setShowFormModal(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-600"
        >
          <Plus className="h-4 w-4" />
          New Event
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Total Events</p>
          <p className="mt-1 font-mono text-2xl font-bold text-stone-900">{summary.totalEvents}</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Upcoming</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{summary.upcomingEvents}</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Sold Out</p>
          <p className="mt-1 font-mono text-2xl font-bold text-rose-600">{summary.soldOutEvents}</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
            Total Available Seats
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700">{summary.totalSeats}</p>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-stone-200 bg-white" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Schedule</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {events.map((evt) => (
                <tr key={evt.id} className="hover:bg-stone-50/70">
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold text-stone-600">
                    {evt.eventCode}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-stone-900">{evt.name}</p>
                    <p className="text-xs text-stone-500">
                      {evt.venue} · <span className="capitalize">{evt.category}</span>
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-stone-600">
                    {formatEventDate(evt.dateTime)}
                  </td>
                  <td className="px-4 py-3.5 font-mono font-medium text-stone-900">
                    {formatCurrency(evt.ticketPrice)}
                  </td>
                  <td className="px-4 py-3.5 font-mono font-semibold text-stone-900">
                    {evt.seatsAvailable}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSeatTarget(evt);
                          setSeatsToAdd('25');
                        }}
                        className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        + Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(evt);
                          setShowFormModal(true);
                        }}
                        aria-label={`Edit ${evt.name}`}
                        className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(evt)}
                        aria-label={`Delete ${evt.name}`}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showFormModal && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => {
            setShowFormModal(false);
            setEditingEvent(null);
          }}
          onSubmit={handleSaveEvent}
        />
      )}

      {seatTarget && (
        <div className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleConfirmAddSeats}
            className="w-full max-w-sm space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-stone-900">
              Add Seats — {seatTarget.name}
            </h2>
            <div>
              <label htmlFor="seats-add-input" className="mb-1 block text-sm font-medium text-stone-700">
                Seats to add
              </label>
              <input
                id="seats-add-input"
                type="number"
                min={1}
                step={1}
                required
                value={seatsToAdd}
                onChange={(e) => setSeatsToAdd(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 font-mono text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSeatTarget(null)}
                className="rounded-xl border border-stone-200 px-3.5 py-2 text-sm text-stone-700 hover:bg-stone-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600"
              >
                Confirm Add Seats
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-confirm-title"
            className="w-full max-w-sm space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-xl"
          >
            <div>
              <p className="font-mono text-xs font-semibold text-rose-600">
                {deleteTarget.eventCode}
              </p>
              <h2 id="delete-confirm-title" className="text-lg font-bold text-stone-900">
                Delete {deleteTarget.name}?
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                This removes the event from upcoming listings. Historical booking records stay intact.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-stone-200 px-3.5 py-2 text-sm text-stone-700 hover:bg-stone-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
