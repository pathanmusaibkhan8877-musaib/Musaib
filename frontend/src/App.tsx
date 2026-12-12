import { CalendarCheck2, CheckCircle2, Sparkles, Ticket, Users, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from './api/client';
import { AddSeatsModal } from './components/AddSeatsModal';
import { AuthView } from './components/AuthView';
import { BookingModal } from './components/BookingModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { EventCard } from './components/EventCard';
import { EventFormModal } from './components/EventFormModal';
import { MyBookingsView } from './components/MyBookingsView';
import { Navbar, type ActiveTab } from './components/Navbar';
import { SearchFilters } from './components/SearchFilters';
import { AuthProvider, useAuth } from './context/AuthContext';
import type { BookingWithEvent, EventFilters, EventItem, EventPayload } from './types';

interface ToastState {
  id: number;
  type: 'success' | 'error';
  message: string;
}

const INITIAL_FILTERS: EventFilters = {
  q: '',
  venue: '',
  category: 'all',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
  includePast: false
};

export function Dashboard() {
  const { user, token, isLoading: authLoading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [filters, setFilters] = useState<EventFilters>(INITIAL_FILTERS);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  const [addingSeatsEvent, setAddingSeatsEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchEvents = useCallback(
    async (authToken: string, currentFilters: EventFilters) => {
      setEventsLoading(true);
      try {
        const hasSearchFilters = Boolean(
          currentFilters.q ||
            currentFilters.venue ||
            (currentFilters.category && currentFilters.category !== 'all') ||
            currentFilters.dateFrom ||
            currentFilters.dateTo ||
            currentFilters.minPrice ||
            currentFilters.maxPrice
        );

        const res = hasSearchFilters
          ? await api.searchEvents(authToken, currentFilters)
          : await api.listEvents(authToken, Boolean(currentFilters.includePast));
        setEvents(res.events);
      } catch (err) {
        notify('error', err instanceof ApiError ? err.message : 'Failed to load events');
      } finally {
        setEventsLoading(false);
      }
    },
    [notify]
  );

  const fetchBookings = useCallback(
    async (authToken: string) => {
      setBookingsLoading(true);
      try {
        const res = await api.getMyBookings(authToken);
        setBookings(res.bookings);
      } catch (err) {
        notify('error', err instanceof ApiError ? err.message : 'Failed to load bookings');
      } finally {
        setBookingsLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    if (!token || !user) return;
    const timer = setTimeout(() => {
      void fetchEvents(token, filters);
    }, 150);
    return () => clearTimeout(timer);
  }, [token, user, filters, fetchEvents]);

  useEffect(() => {
    if (!token || !user) return;
    void fetchBookings(token);
  }, [token, user, fetchBookings]);

  const confirmedBookingsCount = useMemo(
    () => bookings.filter((b) => b.status === 'confirmed').length,
    [bookings]
  );

  const totalOpenSeats = useMemo(
    () => events.reduce((sum, evt) => sum + evt.seatsAvailable, 0),
    [events]
  );

  const handleLogout = useCallback(() => {
    setActiveTab('events');
    setFilters(INITIAL_FILTERS);
    logout();
  }, [logout]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          <span className="text-sm font-semibold text-slate-700">Loading StagePass...</span>
        </div>
      </div>
    );
  }

  if (!user || !token) {
    return <AuthView />;
  }

  const isAdmin = user.role === 'admin';

  const handleConfirmBooking = async (eventId: number, tickets: number) => {
    const res = await api.bookTickets(token, eventId, tickets);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    await fetchBookings(token);
    notify('success', `Booked ${tickets} ticket(s)! Confirmation ${res.booking.bookingCode}`);
    return { bookingCode: res.booking.bookingCode };
  };

  const handleCancelBooking = async (bookingId: number) => {
    try {
      const res = await api.cancelBooking(token, bookingId);
      setEvents((prev) => prev.map((e) => (e.id === res.event.id ? res.event : e)));
      await fetchBookings(token);
      notify('success', 'Booking cancelled and seats returned to inventory.');
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Unable to cancel booking');
    }
  };

  const handleSaveEvent = async (payload: EventPayload, eventId?: number) => {
    if (eventId) {
      const res = await api.updateEvent(token, eventId, payload);
      setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
      notify('success', `Updated "${res.event.name}"`);
    } else {
      await api.createEvent(token, payload);
      await fetchEvents(token, filters);
      notify('success', `Published "${payload.name}"`);
    }
  };

  const handleAddSeats = async (eventId: number, seats: number) => {
    const res = await api.addSeats(token, eventId, seats);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    notify('success', `Added ${seats} seats to "${res.event.name}"`);
  };

  const handleDeleteEvent = async (eventId: number) => {
    await api.deleteEvent(token, eventId);
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    await fetchBookings(token);
    notify('success', 'Event deleted.');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        user={user}
        activeTab={activeTab}
        bookingsCount={confirmedBookingsCount}
        onSelectTab={setActiveTab}
        onCreateEvent={() => setIsCreatingEvent(true)}
        onLogout={handleLogout}
      />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-bold text-white shadow-xl ${
            toast.type === 'success' ? 'bg-slate-900' : 'bg-rose-600'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <XCircle className="h-4 w-4 text-white" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'events' ? (
          <div className="space-y-6">
            {/* Hero Stats Banner */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-violet-950 p-6 text-white shadow-lg sm:p-8">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    Welcome back, {user.name}
                  </div>
                  <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Upcoming Live Events
                  </h1>
                  <p className="max-w-xl text-sm text-slate-300">
                    Explore curated concerts, tech conferences, sports finals, and theatre premieres
                    with guaranteed real-time seat inventory.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                  <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-sm">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-200">
                      <CalendarCheck2 className="h-3.5 w-3.5" />
                      Events
                    </div>
                    <div className="mt-1 text-2xl font-extrabold">{events.length}</div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-sm">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-200">
                      <Users className="h-3.5 w-3.5" />
                      Open Seats
                    </div>
                    <div className="mt-1 text-2xl font-extrabold">{totalOpenSeats}</div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-sm">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-200">
                      <Ticket className="h-3.5 w-3.5" />
                      My Passes
                    </div>
                    <div className="mt-1 text-2xl font-extrabold">{confirmedBookingsCount}</div>
                  </div>
                </div>
              </div>
            </section>

            <SearchFilters
              filters={filters}
              isAdmin={isAdmin}
              onChange={setFilters}
              onReset={() => setFilters(INITIAL_FILTERS)}
            />

            {eventsLoading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((idx) => (
                  <div
                    key={idx}
                    className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center">
                <CalendarCheck2 className="mx-auto h-10 w-10 text-slate-300" />
                <h2 className="mt-3 text-lg font-bold text-slate-900">No matching events</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Try clearing your search query or adjusting the price and date filters.
                </p>
                <button
                  type="button"
                  onClick={() => setFilters(INITIAL_FILTERS)}
                  className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-600"
                >
                  Show All Upcoming Events
                </button>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isAdmin={isAdmin}
                    onBook={setBookingEvent}
                    onEdit={setEditingEvent}
                    onAddSeats={setAddingSeatsEvent}
                    onDelete={setDeletingEvent}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <MyBookingsView
            bookings={bookings}
            loading={bookingsLoading}
            onCancelBooking={handleCancelBooking}
            onExploreEvents={() => setActiveTab('events')}
          />
        )}
      </main>

      {bookingEvent && (
        <BookingModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      )}

      {(isCreatingEvent || editingEvent) && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => {
            setIsCreatingEvent(false);
            setEditingEvent(null);
          }}
          onSubmit={handleSaveEvent}
        />
      )}

      {addingSeatsEvent && (
        <AddSeatsModal
          event={addingSeatsEvent}
          onClose={() => setAddingSeatsEvent(null)}
          onConfirm={handleAddSeats}
        />
      )}

      {deletingEvent && (
        <DeleteConfirmModal
          event={deletingEvent}
          onClose={() => setDeletingEvent(null)}
          onConfirm={handleDeleteEvent}
        />
      )}
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <Dashboard />
    </AuthProvider>
  );
}

export default App;
