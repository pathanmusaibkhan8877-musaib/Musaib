import { PlusCircle, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { EventItem } from '../types';

interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: number, seats: number) => Promise<void>;
}

export function AddSeatsModal({ event, onClose, onConfirm }: AddSeatsModalProps) {
  const [seats, setSeats] = useState(25);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, seats);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add seats');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-title"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-indigo-600" />
            <h2 id="add-seats-title" className="text-lg font-extrabold text-slate-900">
              Add Seats
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
            <div className="font-bold text-slate-900">{event.name}</div>
            <div className="mt-1 text-slate-500">
              Current availability:{' '}
              <span className="font-bold text-slate-900">{event.seatsAvailable} seats</span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="add-seats-count" className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
              Seats to Add
            </label>
            <input
              id="add-seats-count"
              type="number"
              min={1}
              step={1}
              required
              value={seats}
              onChange={(e) => setSeats(Number.parseInt(e.target.value, 10) || 1)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-base font-bold outline-none focus:border-indigo-500"
            />
            <div className="mt-2 flex gap-2">
              {[10, 25, 50, 100].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSeats(preset)}
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 py-1 text-xs font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  +{preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || seats < 1}
              className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Updating...' : `Add ${seats} Seats`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
