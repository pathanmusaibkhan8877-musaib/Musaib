import { Filter, RotateCcw, Search } from 'lucide-react';
import { useState } from 'react';
import type { EventFilters } from '../types';

interface SearchFiltersProps {
  filters: EventFilters;
  isAdmin: boolean;
  onChange: (next: EventFilters) => void;
  onReset: () => void;
}

const CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'concert', label: 'Concerts' },
  { value: 'conference', label: 'Conferences' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' }
];

export function SearchFilters({ filters, isAdmin, onChange, onReset }: SearchFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const hasActiveFilters = Boolean(
    filters.q ||
      filters.venue ||
      (filters.category && filters.category !== 'all') ||
      filters.dateFrom ||
      filters.dateTo ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.includePast
  );

  return (
    <section
      aria-label="Search and filter events"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      {/* Category quick chips + main search bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            aria-label="Search events by name, venue, or code"
            value={filters.q ?? ''}
            onChange={(e) => onChange({ ...filters, q: e.target.value })}
            placeholder="Search by event name, venue, or event code (e.g. Synthwave, Moscone, CON-2026)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = (filters.category ?? 'all') === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => onChange({ ...filters, category: cat.value })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              showAdvanced
                ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            Filters
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Advanced Filters Drawer */}
      {showAdvanced && (
        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="filter-venue" className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={filters.venue ?? ''}
              onChange={(e) => onChange({ ...filters, venue: e.target.value })}
              placeholder="e.g. San Francisco"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="filter-date-from" className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
              Date From
            </label>
            <input
              id="filter-date-from"
              type="date"
              value={filters.dateFrom ?? ''}
              onChange={(e) => onChange({ ...filters, dateFrom: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="filter-date-to" className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
              Date To
            </label>
            <input
              id="filter-date-to"
              type="date"
              value={filters.dateTo ?? ''}
              onChange={(e) => onChange({ ...filters, dateTo: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="filter-min-price" className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
              Min Price ($)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              step="1"
              value={filters.minPrice ?? ''}
              onChange={(e) => onChange({ ...filters, minPrice: e.target.value })}
              placeholder="0"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="filter-max-price" className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
              Max Price ($)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              step="1"
              value={filters.maxPrice ?? ''}
              onChange={(e) => onChange({ ...filters, maxPrice: e.target.value })}
              placeholder="500"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          {isAdmin && (
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 sm:col-span-2">
              <input
                type="checkbox"
                checked={Boolean(filters.includePast)}
                onChange={(e) => onChange({ ...filters, includePast: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Include past events (Admin view)
            </label>
          )}
        </div>
      )}
    </section>
  );
}
