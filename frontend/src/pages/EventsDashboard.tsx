import { Filter, Search, TicketCheck } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { eventsApi } from '../api/client';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { EventItem, EventSearchFilters } from '../types';

export interface EventsDashboardApi {
  listEvents: () => Promise<EventItem[]>;
  searchEvents: (filters: EventSearchFilters) => Promise<EventItem[]>;
  bookTickets: (id: string, tickets: number) => Promise<{ event: EventItem }>;
}

const DEFAULT_API: EventsDashboardApi = {
  listEvents: () => eventsApi.listEvents(false),
  searchEvents: (filters) => eventsApi.searchEvents(filters),
  bookTickets: (id, tickets) => eventsApi.bookTickets(id, tickets),
};

const EMPTY_FILTERS: EventSearchFilters = {
  q: '',
  venue: '',
  category: '',
  minPrice: '',
  maxPrice: '',
  startDate: '',
  endDate: '',
};

const CATEGORY_PILLS = [
  { label: 'All', value: '' },
  { label: 'Concert', value: 'concert' },
  { label: 'Conference', value: 'conference' },
  { label: 'Sports', value: 'sports' },
  { label: 'Theatre', value: 'theatre' },
  { label: 'Workshop', value: 'workshop' },
];

type SortOption = 'date-asc' | 'price-asc' | 'price-desc' | 'seats-desc';

export function EventsDashboard({ api = DEFAULT_API }: { api?: EventsDashboardApi }) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const [sortBy, setSortBy] = useState<SortOption>('date-asc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [bookingBanner, setBookingBanner] = useState<string | null>(null);

  const loadUpcoming = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.listEvents();
      setEvents(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load upcoming events.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadUpcoming();
  }, [loadUpcoming]);

  const runSearch = async (nextFilters: EventSearchFilters) => {
    setLoading(true);
    setError(null);
    try {
      const hasAnyFilter = Object.values(nextFilters).some((value) => Boolean(value && value.trim()));
      const data = hasAnyFilter ? await api.searchEvents(nextFilters) : await api.listEvents();
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilters = async (e: React.FormEvent) => {
    e.preventDefault();
    await runSearch(filters);
  };

  const handleCategoryPillClick = async (categoryValue: string) => {
    const nextFilters = { ...filters, category: categoryValue };
    setFilters(nextFilters);
    await runSearch(nextFilters);
  };

  const handleResetFilters = async () => {
    setFilters(EMPTY_FILTERS);
    setSortBy('date-asc');
    await loadUpcoming();
  };

  const sortedEvents = useMemo(() => {
    const copy = [...events];
    switch (sortBy) {
      case 'price-asc':
        return copy.sort((a, b) => a.ticketPrice - b.ticketPrice);
      case 'price-desc':
        return copy.sort((a, b) => b.ticketPrice - a.ticketPrice);
      case 'seats-desc':
        return copy.sort((a, b) => b.seatsAvailable - a.seatsAvailable);
      default:
        return copy.sort(
          (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
        );
    }
  }, [events, sortBy]);

  const handleConfirmBooking = async (tickets: number) => {
    if (!selectedEvent) return;
    const result = await api.bookTickets(selectedEvent.id, tickets);
    setEvents((prev) =>
      prev.map((evt) => (evt.id === selectedEvent.id ? result.event : evt))
    );
    setBookingBanner(
      `Booked ${tickets} ticket(s) for "${selectedEvent.name}". Check My Bookings anytime.`
    );
    setSelectedEvent(null);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">
            Upcoming Schedule
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            Discover & Book Live Events
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="sort-by" className="text-xs font-medium text-stone-500">
              Sort by
            </label>
            <select
              id="sort-by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 focus:border-amber-600 focus:outline-none"
            >
              <option value="date-asc">Soonest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="seats-desc">Most Seats</option>
            </select>
          </div>
          <p className="font-mono text-sm text-stone-500">
            {sortedEvents.length} {sortedEvents.length === 1 ? 'event' : 'events'} available
          </p>
        </div>
      </div>

      {bookingBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span className="inline-flex items-center gap-2 font-medium">
            <TicketCheck className="h-4 w-4 text-emerald-700" />
            {bookingBanner}
          </span>
          <Link
            to="/my-bookings"
            className="font-semibold text-emerald-800 underline underline-offset-4"
          >
            View My Bookings →
          </Link>
        </div>
      )}

      <form
        onSubmit={handleApplyFilters}
        className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="sm:col-span-2 lg:col-span-5">
            <label htmlFor="filter-q" className="mb-1 block text-xs font-medium text-stone-500">
              Keyword
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                id="filter-q"
                type="text"
                value={filters.q ?? ''}
                onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
                placeholder="Search by event name, venue, or code..."
                className="w-full rounded-xl border border-stone-300 py-2 pl-9 pr-3 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="filter-category" className="mb-1 block text-xs font-medium text-stone-500">
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            >
              <option value="">All Categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
              <option value="workshop">Workshop</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-min-price" className="mb-1 block text-xs font-medium text-stone-500">
              Min Price (₹)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              value={filters.minPrice ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, minPrice: e.target.value }))}
              placeholder="0"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-max-price" className="mb-1 block text-xs font-medium text-stone-500">
              Max Price (₹)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              value={filters.maxPrice ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
              placeholder="5000"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-stone-100 pt-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <label htmlFor="filter-venue" className="mb-1 block text-xs font-medium text-stone-500">
              Venue City / Hall
            </label>
            <input
              id="filter-venue"
              type="text"
              value={filters.venue ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, venue: e.target.value }))}
              placeholder="e.g. Pune, Mumbai"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="filter-start-date" className="mb-1 block text-xs font-medium text-stone-500">
              From Date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="filter-end-date" className="mb-1 block text-xs font-medium text-stone-500">
              To Date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>

          <div className="flex items-end gap-2 lg:col-span-3">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-stone-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-amber-600"
            >
              <Filter className="h-3.5 w-3.5 shrink-0" />
              Apply Filters
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="whitespace-nowrap rounded-xl border border-stone-200 px-3.5 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100"
            >
              Reset
            </button>
          </div>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        {CATEGORY_PILLS.map((pill) => {
          const active = (filters.category ?? '').toLowerCase() === pill.value;
          return (
            <button
              key={pill.label}
              type="button"
              aria-pressed={active}
              onClick={() => void handleCategoryPillClick(pill.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-stone-900 text-white'
                  : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-100'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-60 animate-pulse rounded-2xl border border-stone-200 bg-white p-5"
            />
          ))}
        </div>
      ) : sortedEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-stone-800">No matching upcoming events found</p>
          <p className="mt-1 text-sm text-stone-500">
            Try clearing filters or check back once an organizer publishes new shows.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {sortedEvents.map((event) => (
            <EventCard key={event.id} event={event} onBookClick={setSelectedEvent} />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </main>
  );
}
