export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount);
}

export function formatEventDate(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

export function formatEventTime(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);
}

export function formatDateTimeFull(iso: string): string {
  return `${formatEventDate(iso)} • ${formatEventTime(iso)}`;
}

export function isPastEvent(iso: string): boolean {
  return new Date(iso).getTime() <= Date.now();
}

export function toLocalDateTimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const CATEGORY_STYLES: Record<
  string,
  { badge: string; gradient: string; label: string }
> = {
  concert: {
    badge: 'bg-fuchsia-50 text-fuchsia-700 ring-1 ring-fuchsia-200',
    gradient: 'from-violet-600 via-fuchsia-600 to-pink-500',
    label: 'Concert'
  },
  conference: {
    badge: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
    gradient: 'from-indigo-600 via-blue-600 to-cyan-500',
    label: 'Conference'
  },
  sports: {
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    gradient: 'from-emerald-600 via-teal-600 to-cyan-600',
    label: 'Sports'
  },
  theatre: {
    badge: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
    gradient: 'from-rose-600 via-orange-500 to-amber-500',
    label: 'Theatre'
  }
};

export function getCategoryStyle(category: string) {
  const key = category.toLowerCase();
  return (
    CATEGORY_STYLES[key] ?? {
      badge: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
      gradient: 'from-slate-700 via-slate-600 to-slate-500',
      label: category.charAt(0).toUpperCase() + category.slice(1)
    }
  );
}
