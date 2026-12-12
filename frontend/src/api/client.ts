import type {
  BookingRecord,
  BookingWithEvent,
  EventFilters,
  EventItem,
  EventPayload,
  User
} from '../types';

const API_BASE = '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      data.error ?? `Request failed (${response.status})`,
      response.status,
      data.code
    );
  }
  return data as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }) {
    return request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  login(payload: { email: string; password: string }) {
    return request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  getMe(token: string) {
    return request<{ user: User }>('/auth/me', {}, token);
  },

  listEvents(token: string, includePast = false) {
    const query = includePast ? '?includePast=true' : '';
    return request<{ events: EventItem[] }>(`/events${query}`, {}, token);
  },

  searchEvents(token: string, filters: EventFilters) {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.name) params.set('name', filters.name);
    if (filters.venue) params.set('venue', filters.venue);
    if (filters.category && filters.category !== 'all') {
      params.set('category', filters.category);
    }
    if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.set('dateTo', filters.dateTo);
    if (filters.minPrice) params.set('minPrice', filters.minPrice);
    if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
    if (filters.includePast) params.set('includePast', 'true');

    const qs = params.toString();
    return request<{ events: EventItem[] }>(`/events/search${qs ? `?${qs}` : ''}`, {}, token);
  },

  createEvent(token: string, payload: EventPayload) {
    return request<{ event: EventItem }>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateEvent(token: string, id: number, payload: Partial<EventPayload>) {
    return request<{ event: EventItem }>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  deleteEvent(token: string, id: number) {
    return request<{ message: string; id: number }>(
      `/events/${id}`,
      { method: 'DELETE' },
      token
    );
  },

  addSeats(token: string, id: number, seats: number) {
    return request<{ event: EventItem }>(
      `/events/${id}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  bookTickets(token: string, eventId: number, tickets: number) {
    return request<{ booking: BookingRecord; event: EventItem }>(
      `/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    );
  },

  getMyBookings(token: string) {
    return request<{ bookings: BookingWithEvent[] }>('/bookings/me', {}, token);
  },

  cancelBooking(token: string, bookingId: number) {
    return request<{ booking: BookingRecord; event: EventItem }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  }
};
