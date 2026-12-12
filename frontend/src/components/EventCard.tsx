import { Calendar, Clock, Edit3, MapPin, PlusCircle, Ticket, Trash2, Users } from 'lucide-react';
import type { EventItem } from '../types';
import {
  formatCurrency,
  formatEventDate,
  formatEventTime,
  getCategoryStyle,
  isPastEvent
} from '../utils/format';

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  onBook: (event: EventItem) => void;
  onEdit: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
}

export function EventCard({
  event,
  isAdmin,
  onBook,
  onEdit,
  onAddSeats,
  onDelete
}: EventCardProps) {
  const catStyle = getCategoryStyle(event.category);
  const past = isPastEvent(event.dateTime);
  const soldOut = event.seatsAvailable <= 0;
  const bookingDisabled = past || soldOut;
  const lowSeats = !soldOut && event.seatsAvailable <= 10;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      {/* Top Visual Banner */}
      <div className={`relative bg-gradient-to-r ${catStyle.gradient} px-5 py-4 text-white`}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider backdrop-blur-sm">
            {catStyle.label}
          </span>
          <span className="rounded-md bg-black/25 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-white/95">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 line-clamp-2 text-lg font-extrabold leading-snug text-white">
          {event.name}
        </h3>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-3">
          <div className="space-y-1.5 text-xs font-medium text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-indigo-500" />
              <span className="truncate">{event.venue}</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 shrink-0 text-indigo-500" />
                {formatEventDate(event.dateTime)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 shrink-0 text-indigo-500" />
                {formatEventTime(event.dateTime)}
              </span>
            </div>
          </div>

          {event.description && (
            <p className="line-clamp-2 text-xs leading-relaxed text-slate-500">
              {event.description}
            </p>
          )}
        </div>

        <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
          <div className="flex items-end justify-between">
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Ticket Price
              </span>
              <span className="text-xl font-extrabold text-slate-900">
                {formatCurrency(event.ticketPrice)}
              </span>
            </div>

            <div className="text-right">
              {past ? (
                <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                  Event Started
                </span>
              ) : soldOut ? (
                <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
                  Sold Out
                </span>
              ) : lowSeats ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                  <Users className="h-3.5 w-3.5" />
                  Only {event.seatsAvailable} left
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                  <Users className="h-3.5 w-3.5" />
                  {event.seatsAvailable} seats left
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={bookingDisabled}
            onClick={() => onBook(event)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            <Ticket className="h-4 w-4" />
            {past ? 'Event Started' : soldOut ? 'Sold Out' : 'Book Tickets'}
          </button>

          {isAdmin && (
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100"
              >
                <Edit3 className="h-3 w-3" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => onAddSeats(event)}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1.5 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-100"
              >
                <PlusCircle className="h-3 w-3" />
                Seats
              </button>
              <button
                type="button"
                onClick={() => onDelete(event)}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3 w-3" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
