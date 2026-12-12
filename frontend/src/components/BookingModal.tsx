import { Calendar, CheckCircle2, MapPin, Minus, Plus, Ticket, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTimeFull } from '../utils/format';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<{ bookingCode: string }>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);

  const maxSeats = event.seatsAvailable;
  const total = Number((event.ticketPrice * tickets).toFixed(2));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await onConfirm(event.id, tickets);
      setConfirmedCode(res.bookingCode);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <Ticket className="h-5 w-5 text-indigo-600" />
            <h2 id="booking-modal-title" className="text-lg font-extrabold text-slate-900">
              {confirmedCode ? 'Booking Confirmed!' : 'Reserve Tickets'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmedCode ? (
          <div className="space-y-5 p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-600">
                Your seats for <span className="font-bold text-slate-900">{event.name}</span> are
                confirmed.
              </p>
              <div className="mt-3 inline-block rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 font-mono text-sm font-bold text-indigo-700">
                {confirmedCode}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 text-left text-xs text-slate-600">
              <div className="flex justify-between py-1">
                <span>Tickets Reserved</span>
                <span className="font-bold text-slate-900">{tickets}</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Total Paid</span>
                <span className="font-bold text-slate-900">{formatCurrency(total)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-indigo-600"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 p-6">
            <div className="rounded-2xl bg-slate-50 p-4">
              <span className="font-mono text-[11px] font-bold text-indigo-600">
                {event.eventCode}
              </span>
              <h3 className="mt-0.5 text-base font-extrabold text-slate-900">{event.name}</h3>
              <div className="mt-2 space-y-1 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {event.venue}
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {formatDateTimeFull(event.dateTime)}
                </div>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
              >
                {error}
              </div>
            )}

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="ticket-quantity"
                  className="text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  Number of Tickets
                </label>
                <span className="text-xs font-semibold text-slate-500">
                  {maxSeats} available
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  onClick={() => setTickets((t) => Math.max(1, t - 1))}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="ticket-quantity"
                  type="number"
                  min={1}
                  max={maxSeats}
                  step={1}
                  value={tickets}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    setTickets(Number.isNaN(parsed) ? 1 : Math.max(1, parsed));
                  }}
                  className="h-11 w-full rounded-xl border border-slate-200 text-center text-base font-extrabold text-slate-900 outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  aria-label="Increase tickets"
                  onClick={() => setTickets((t) => Math.min(maxSeats, t + 1))}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-slate-200 p-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  {formatCurrency(event.ticketPrice)} &times; {tickets}{' '}
                  {tickets === 1 ? 'ticket' : 'tickets'}
                </span>
                <span className="font-semibold text-slate-900">{formatCurrency(total)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold text-slate-900">
                <span>Total</span>
                <span className="text-indigo-600">{formatCurrency(total)}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || tickets < 1 || tickets > maxSeats}
                className="flex-1 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
