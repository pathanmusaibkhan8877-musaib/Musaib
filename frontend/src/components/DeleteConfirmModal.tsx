import { AlertTriangle, X } from 'lucide-react';
import { useState } from 'react';
import type { EventItem } from '../types';

interface DeleteConfirmModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: number) => Promise<void>;
}

export function DeleteConfirmModal({ event, onClose, onConfirm }: DeleteConfirmModalProps) {
  const [submitting, setSubmitting] = useState(false);

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await onConfirm(event.id);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
            <AlertTriangle className="h-6 w-6" />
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

        <h2 id="delete-modal-title" className="mt-4 text-lg font-extrabold text-slate-900">
          Delete Event?
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Are you sure you want to delete{' '}
          <span className="font-bold text-slate-900">{event.name}</span> ({event.eventCode})? This
          action cannot be undone.
        </p>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Keep Event
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleDelete}
            className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {submitting ? 'Deleting...' : 'Delete Event'}
          </button>
        </div>
      </div>
    </div>
  );
}
