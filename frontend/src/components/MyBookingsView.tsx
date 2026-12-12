import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { BookingWithEvent } from '../types';
import { formatCurrency, formatDateTimeFull, getCategoryStyle, isPastEvent } from '../utils/format';

interface MyBookingsViewProps {
  bookings: BookingWithEvent[];
  loading: boolean;
  onCancelBooking: (bookingId: number) => Promise<void>;
  onExploreEvents: () => void;
}

export function MyBookingsView({
  bookings,
  loading,
  onCancelBooking,
  onExploreEvents
}: MyBookingsViewProps) {
  const [filter, setFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const filtered = bookings.filter((b) => (filter === 'all' ? true : b.status === filter));

  const handleCancel = async (bookingId: number) => {
    setCancellingId(bookingId);
    try {
      await onCancelBooking(bookingId);
      setConfirmingId(null);
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ))}
      </div>
    );
  }

  return (
    <section aria-label="My bookings" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">My Bookings</h2>
          <p className="mt-1 text-sm text-slate-500">
            View your reserved passes, locked prices, and cancel eligible bookings before start
            time.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                filter === tab
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-slate-900">No bookings found</h3>
          <p className="mt-1 text-sm text-slate-500">
            {filter === 'all'
              ? 'You have not booked any event tickets yet.'
              : `No ${filter} bookings to display.`}
          </p>
          <button
            type="button"
            onClick={onExploreEvents}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700"
          >
            Browse Upcoming Events
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((booking) => {
            const catStyle = getCategoryStyle(booking.event.category);
            const past = isPastEvent(booking.event.dateTime);
            const canCancel = booking.status === 'confirmed' && !past;
            const isConfirming = confirmingId === booking.id;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md md:flex-row md:items-center"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${catStyle.badge}`}>
                      {catStyle.label}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      {booking.bookingCode}
                    </span>
                    {booking.status === 'confirmed' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirmed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                        <XCircle className="h-3.5 w-3.5" />
                        Cancelled
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">{booking.event.name}</h3>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                        {booking.event.venue}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                        {formatDateTimeFull(booking.event.dateTime)}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Booked on {formatDateTimeFull(booking.bookedAt)} &middot; Event Code:{' '}
                    <span className="font-mono">{booking.event.eventCode}</span>
                  </p>
                </div>

                <div className="flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-4 md:items-end md:border-t-0 md:pt-0">
                  <div className="md:text-right">
                    <div className="text-xs font-semibold text-slate-500">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} &times;{' '}
                      {formatCurrency(booking.unitPrice)}
                    </div>
                    <div className="text-xl font-extrabold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </div>
                  </div>

                  {canCancel && (
                    <div>
                      {isConfirming ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={cancellingId === booking.id}
                            onClick={() => handleCancel(booking.id)}
                            className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
                          >
                            {cancellingId === booking.id ? 'Cancelling...' : 'Confirm Cancel'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingId(null)}
                            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmingId(booking.id)}
                          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
