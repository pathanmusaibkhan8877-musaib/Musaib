import { CalendarDays, LogOut, Plus, ShieldCheck, Ticket, User as UserIcon } from 'lucide-react';
import type { User } from '../types';

export type ActiveTab = 'events' | 'bookings';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  bookingsCount: number;
  onSelectTab: (tab: ActiveTab) => void;
  onCreateEvent: () => void;
  onLogout: () => void;
}

export function Navbar({
  user,
  activeTab,
  bookingsCount,
  onSelectTab,
  onCreateEvent,
  onLogout
}: NavbarProps) {
  const isAdmin = user.role === 'admin';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-lg font-extrabold tracking-tight text-slate-900">
                StagePass
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Live Events &amp; Ticketing
              </span>
            </div>
          </button>

          <nav className="hidden items-center gap-1.5 sm:flex" aria-label="Main navigation">
            <button
              type="button"
              onClick={() => onSelectTab('events')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                activeTab === 'events'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <CalendarDays className="h-4 w-4" />
              Upcoming Events
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('bookings')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                activeTab === 'bookings'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Ticket className="h-4 w-4" />
              My Bookings
              {bookingsCount > 0 && (
                <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">
                  {bookingsCount}
                </span>
              )}
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={onCreateEvent}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              <span>Create Event</span>
            </button>
          )}

          <div className="hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 md:flex">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
              {isAdmin ? <ShieldCheck className="h-4 w-4" /> : <UserIcon className="h-4 w-4" />}
            </div>
            <div className="leading-tight">
              <div className="text-xs font-bold text-slate-900">{user.name}</div>
              <div className="text-[11px] font-medium capitalize text-slate-500">{user.role}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Mobile tab bar */}
      <div className="flex border-t border-slate-200 bg-slate-50/70 px-4 py-2 sm:hidden">
        <button
          type="button"
          onClick={() => onSelectTab('events')}
          className={`flex-1 rounded-lg py-1.5 text-center text-xs font-semibold ${
            activeTab === 'events' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
          }`}
        >
          Upcoming Events
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('bookings')}
          className={`flex-1 rounded-lg py-1.5 text-center text-xs font-semibold ${
            activeTab === 'bookings' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
          }`}
        >
          My Bookings ({bookingsCount})
        </button>
      </div>
    </header>
  );
}
