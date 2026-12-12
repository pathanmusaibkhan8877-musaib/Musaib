import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import type { EventItem } from '../types';

const futureIso = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

const sampleEvents: EventItem[] = [
  {
    id: 1,
    eventCode: 'CON-101',
    name: 'Synthwave Live Tour',
    venue: 'Chase Center',
    category: 'concert',
    description: 'Live electronic concert',
    dateTime: futureIso(10),
    ticketPrice: 80,
    seatsAvailable: 25,
    createdAt: futureIso(-1),
    updatedAt: futureIso(-1)
  },
  {
    id: 2,
    eventCode: 'CON-SOLD',
    name: 'Midnight Jazz Sold Out',
    venue: 'Blue Note',
    category: 'concert',
    description: 'Acoustic evening',
    dateTime: futureIso(12),
    ticketPrice: 60,
    seatsAvailable: 0,
    createdAt: futureIso(-1),
    updatedAt: futureIso(-1)
  }
];

describe('StagePass Frontend SPA', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders login/register view when unauthenticated', () => {
    render(<App />);
    expect(screen.getByText(/Welcome back/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In to StagePass/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Demo User/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Demo Admin/i })).toBeInTheDocument();
  });

  it('logs in, displays upcoming events, disables sold out button, and books tickets', async () => {
    const user = userEvent.setup();
    let bookingsList = [
      {
        id: 10,
        bookingCode: 'TKT-ABC123',
        userId: 2,
        eventId: 1,
        tickets: 2,
        unitPrice: 80,
        totalPrice: 160,
        bookedAt: futureIso(-1),
        status: 'confirmed',
        cancelledAt: null,
        event: {
          id: 1,
          eventCode: 'CON-101',
          name: 'Synthwave Live Tour',
          venue: 'Chase Center',
          category: 'concert',
          dateTime: sampleEvents[0].dateTime,
          ticketPrice: 80
        }
      }
    ];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/auth/login')) {
        return new Response(
          JSON.stringify({
            token: 'fake-jwt-token',
            user: {
              id: 2,
              name: 'Alex Rivera',
              email: 'alex@stagepass.io',
              role: 'user',
              createdAt: futureIso(-5)
            }
          }),
          { status: 200 }
        );
      }
      if (url.endsWith('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            user: {
              id: 2,
              name: 'Alex Rivera',
              email: 'alex@stagepass.io',
              role: 'user',
              createdAt: futureIso(-5)
            }
          }),
          { status: 200 }
        );
      }
      if (url.endsWith('/api/events')) {
        return new Response(JSON.stringify({ events: sampleEvents }), { status: 200 });
      }
      if (url.endsWith('/api/bookings/me')) {
        return new Response(JSON.stringify({ bookings: bookingsList }), { status: 200 });
      }
      if (url.endsWith('/api/events/1/book') && init?.method === 'POST') {
        const updatedEvent = { ...sampleEvents[0], seatsAvailable: 23 };
        bookingsList = [
          ...bookingsList,
          {
            id: 11,
            bookingCode: 'TKT-NEW999',
            userId: 2,
            eventId: 1,
            tickets: 2,
            unitPrice: 80,
            totalPrice: 160,
            bookedAt: new Date().toISOString(),
            status: 'confirmed',
            cancelledAt: null,
            event: {
              id: 1,
              eventCode: 'CON-101',
              name: 'Synthwave Live Tour',
              venue: 'Chase Center',
              category: 'concert',
              dateTime: sampleEvents[0].dateTime,
              ticketPrice: 80
            }
          }
        ];
        return new Response(
          JSON.stringify({
            booking: bookingsList[1],
            event: updatedEvent
          }),
          { status: 201 }
        );
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await user.click(screen.getByRole('button', { name: /Demo User/i }));

    await waitFor(() => {
      expect(screen.getByText('Synthwave Live Tour')).toBeInTheDocument();
    });

    // Sold out event has disabled button
    const soldOutButtons = screen.getAllByRole('button', { name: /Sold Out/i });
    expect(soldOutButtons[0]).toBeDisabled();

    // Available event has enabled Book Tickets button
    const bookButtons = screen.getAllByRole('button', { name: /Book Tickets/i });
    expect(bookButtons[0]).toBeEnabled();
    await user.click(bookButtons[0]);

    expect(screen.getByText(/Reserve Tickets/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(screen.getByText('TKT-NEW999')).toBeInTheDocument();
    });
  });

  it('shows Admin event controls when logged in as admin', async () => {
    const user = userEvent.setup();

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/api/auth/login') || url.endsWith('/api/auth/me')) {
          return new Response(
            JSON.stringify({
              token: 'admin-jwt',
              user: {
                id: 1,
                name: 'Elena Vance',
                email: 'admin@stagepass.io',
                role: 'admin',
                createdAt: futureIso(-5)
              }
            }),
            { status: 200 }
          );
        }
        if (url.endsWith('/api/events')) {
          return new Response(JSON.stringify({ events: [sampleEvents[0]] }), { status: 200 });
        }
        if (url.endsWith('/api/bookings/me')) {
          return new Response(JSON.stringify({ bookings: [] }), { status: 200 });
        }
        return new Response(JSON.stringify({}), { status: 404 });
      })
    );

    render(<App />);
    await user.click(screen.getByRole('button', { name: /Demo Admin/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Create Event/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Edit$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Seats$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Delete$/i })).toBeInTheDocument();
    });
  });
});
