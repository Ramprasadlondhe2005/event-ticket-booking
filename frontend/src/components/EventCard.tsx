import { CalendarClock, MapPin, Users } from 'lucide-react';
import { EventItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-amber-50 text-amber-800 border-amber-200',
  conference: 'bg-sky-50 text-sky-800 border-sky-200',
  sports: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  theatre: 'bg-rose-50 text-rose-800 border-rose-200',
};

export function EventCard({ event, onBookClick }: EventCardProps) {
  const hasStarted = new Date(event.dateTime) <= new Date();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut;

  const badgeStyle =
    CATEGORY_STYLES[event.category.toLowerCase()] ?? 'bg-stone-100 text-stone-700 border-stone-200';

  const buttonLabel = hasStarted
    ? 'Event Started'
    : isSoldOut
      ? 'Sold Out'
      : 'Book Tickets';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-stone-300 hover:shadow-md">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStyle}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs font-medium text-stone-500">{event.eventCode}</span>
        </div>

        <h3 className="mb-2 text-lg font-bold leading-snug text-stone-900">{event.name}</h3>

        <div className="space-y-1.5 text-sm text-stone-600">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-stone-400" />
            <span>{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 shrink-0 text-stone-400" />
            <span>{formatEventDate(event.dateTime)}</span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-stone-400" />
            <span
              className={
                isSoldOut
                  ? 'font-medium text-rose-600'
                  : event.seatsAvailable <= 10
                    ? 'font-medium text-amber-700'
                    : 'text-stone-600'
              }
            >
              {isSoldOut ? '0 seats left' : `${event.seatsAvailable} seats left`}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-stone-400">Ticket Price</p>
          <p className="font-mono text-lg font-bold text-stone-900">
            {formatCurrency(event.ticketPrice)}
          </p>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBookClick(event)}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            isDisabled
              ? 'cursor-not-allowed bg-stone-100 text-stone-400'
              : 'bg-stone-900 text-white hover:bg-amber-600'
          }`}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
