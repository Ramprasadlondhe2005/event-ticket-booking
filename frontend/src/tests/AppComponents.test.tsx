import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { authApi } from '../api/client';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { SplashScreen } from '../components/SplashScreen';
import { AuthProvider } from '../context/AuthContext';
import { AdminPanel } from '../pages/AdminPanel';
import { AuthPage } from '../pages/AuthPage';
import { EventsDashboard } from '../pages/EventsDashboard';
import { LandingPage } from '../pages/LandingPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { BookingItem, EventItem } from '../types';

const futureIso = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
const pastIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'evt-1',
  eventCode: 'CON-101',
  name: 'Indie Acoustic Night',
  venue: 'Phoenix Arena, Pune',
  category: 'concert',
  dateTime: futureIso,
  ticketPrice: 950,
  seatsAvailable: 25,
  ...overrides,
});

describe('EventCard Component', () => {
  it('renders upcoming event details and allows booking when seats are available', async () => {
    const user = userEvent.setup();
    const onBookClick = vi.fn();

    render(<EventCard event={makeEvent()} onBookClick={onBookClick} />);

    expect(screen.getByText('Indie Acoustic Night')).toBeInTheDocument();
    expect(screen.getByText('CON-101')).toBeInTheDocument();
    expect(screen.getByText(/25 seats left/i)).toBeInTheDocument();

    const bookBtn = screen.getByRole('button', { name: /book/i });
    expect(bookBtn).toBeEnabled();

    await user.click(bookBtn);
    expect(onBookClick).toHaveBeenCalledWith(expect.objectContaining({ id: 'evt-1' }));
  });

  it('disables the Book button when the event is sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBookClick={vi.fn()} />);

    const bookBtn = screen.getByRole('button', { name: /sold out/i });
    expect(bookBtn).toBeDisabled();
  });

  it('disables the Book button when the event has already started', () => {
    render(<EventCard event={makeEvent({ dateTime: pastIso })} onBookClick={vi.fn()} />);

    const bookBtn = screen.getByRole('button', { name: /started/i });
    expect(bookBtn).toBeDisabled();
  });
});

describe('BookingModal Component', () => {
  it('calculates total price dynamically and submits chosen ticket count', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);

    render(
      <BookingModal
        event={makeEvent({ ticketPrice: 500, seatsAvailable: 6 })}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />
    );

    const input = screen.getByLabelText(/number of tickets/i);
    await user.clear(input);
    await user.type(input, '3');

    expect(screen.getByText(/₹1,500/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(3);
  });
});

describe('EventsDashboard Search & Filtering', () => {
  it('fetches upcoming events and triggers search with category and keyword filters', async () => {
    const user = userEvent.setup();
    const listEvents = vi.fn().mockResolvedValue([makeEvent()]);
    const searchEvents = vi.fn().mockResolvedValue([
      makeEvent({ id: 'evt-2', eventCode: 'CNF-202', name: 'AI Craft Conf', category: 'conference' }),
    ]);

    render(
      <MemoryRouter>
        <EventsDashboard
          api={{
            listEvents,
            searchEvents,
            bookTickets: vi.fn(),
          }}
        />
      </MemoryRouter>
    );

    expect(await screen.findByText('Indie Acoustic Night')).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/search by event name/i), 'Craft');
    await user.selectOptions(screen.getByLabelText(/category/i), 'conference');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    expect(searchEvents).toHaveBeenCalledWith(
      expect.objectContaining({
        q: 'Craft',
        category: 'conference',
      })
    );
    expect(await screen.findByText('AI Craft Conf')).toBeInTheDocument();
  });
});

describe('MyBookingsPage', () => {
  it('shows Cancel button only for confirmed upcoming bookings and hides it for cancelled or past bookings', async () => {
    const user = userEvent.setup();
    const bookings: BookingItem[] = [
      {
        id: 'bk-1',
        userId: 'u-1',
        eventId: 'evt-1',
        tickets: 2,
        totalPrice: 1900,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        event: makeEvent({ name: 'Upcoming Jazz' }),
      },
      {
        id: 'bk-2',
        userId: 'u-1',
        eventId: 'evt-2',
        tickets: 1,
        totalPrice: 950,
        bookedAt: new Date().toISOString(),
        status: 'cancelled',
        event: makeEvent({ id: 'evt-2', name: 'Cancelled Rock' }),
      },
      {
        id: 'bk-3',
        userId: 'u-1',
        eventId: 'evt-3',
        tickets: 1,
        totalPrice: 950,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        event: makeEvent({ id: 'evt-3', name: 'Past Theatre', dateTime: pastIso }),
      },
    ];

    const cancelBooking = vi.fn().mockResolvedValue({ ...bookings[0], status: 'cancelled' });

    render(
      <MyBookingsPage
        api={{
          getMyBookings: vi.fn().mockResolvedValue(bookings),
          cancelBooking,
        }}
      />
    );

    expect(await screen.findByText('Upcoming Jazz')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Rock')).toBeInTheDocument();
    expect(screen.getByText('Past Theatre')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    expect(cancelBooking).toHaveBeenCalledWith('bk-1');
  });
});

describe('AdminPanel', () => {
  it('renders admin management actions and submits add-seats form', async () => {
    const user = userEvent.setup();
    const addSeats = vi.fn().mockResolvedValue(makeEvent({ seatsAvailable: 75 }));

    render(
      <AdminPanel
        api={{
          listAllEvents: vi.fn().mockResolvedValue([makeEvent()]),
          createEvent: vi.fn(),
          updateEvent: vi.fn(),
          deleteEvent: vi.fn(),
          addSeats,
        }}
      />
    );

    expect(await screen.findByText('Indie Acoustic Night')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /\+ seats/i }));
    const seatsInput = screen.getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '50');
    await user.click(screen.getByRole('button', { name: /confirm add seats/i }));

    expect(addSeats).toHaveBeenCalledWith('evt-1', 50);
  });
});

describe('AuthPage Registration Flow', () => {
  it('switches to Sign In mode instead of auto-entering dashboard after creating an account', async () => {
    const user = userEvent.setup();
    localStorage.clear();

    const registerSpy = vi.spyOn(authApi, 'register').mockResolvedValue({
      token: 'new-user-jwt',
      user: {
        id: 'u-new',
        name: 'Neha Joshi',
        email: 'neha@example.com',
        role: 'user',
      },
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <Routes>
            <Route path="/register" element={<AuthPage initialMode="register" />} />
            <Route path="/login" element={<AuthPage initialMode="login" />} />
            <Route path="/" element={<div>Dashboard Reached</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/full name/i), 'Neha Joshi');
    await user.type(screen.getByLabelText(/email address/i), 'neha@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Secret123!');

    const createButtons = screen.getAllByRole('button', { name: /create account/i });
    await user.click(createButtons[createButtons.length - 1]);

    expect(registerSpy).toHaveBeenCalledWith({
      name: 'Neha Joshi',
      email: 'neha@example.com',
      password: 'Secret123!',
    });
    expect(await screen.findByText(/account created/i)).toBeInTheDocument();
    expect(screen.queryByText('Dashboard Reached')).not.toBeInTheDocument();
    expect(localStorage.getItem('stagepass_auth_token')).toBeNull();
    registerSpy.mockRestore();
  });
});

describe('Enhancements: Category Pills, Sorting, E-Ticket Pass & Admin Delete Confirm', () => {
  it('supports one-click category filter pills and client-side price sorting on EventsDashboard', async () => {
    const user = userEvent.setup();
    const listEvents = vi.fn().mockResolvedValue([
      makeEvent({ id: 'e1', name: 'Expensive Gala', ticketPrice: 3000, category: 'concert' }),
      makeEvent({ id: 'e2', name: 'Budget Match', ticketPrice: 400, category: 'sports' }),
    ]);
    const searchEvents = vi.fn().mockResolvedValue([
      makeEvent({ id: 'e2', name: 'Budget Match', ticketPrice: 400, category: 'sports' }),
    ]);

    render(
      <MemoryRouter>
        <EventsDashboard
          api={{
            listEvents,
            searchEvents,
            bookTickets: vi.fn(),
          }}
        />
      </MemoryRouter>
    );

    expect(await screen.findByText('Expensive Gala')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/sort by/i), 'price-asc');
    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings.map((h) => h.textContent)).toEqual(['Budget Match', 'Expensive Gala']);

    await user.click(screen.getByRole('button', { name: /^sports$/i }));
    expect(searchEvents).toHaveBeenCalledWith(expect.objectContaining({ category: 'sports' }));
  });

  it('opens an E-Ticket Pass modal when View Pass is clicked on a confirmed booking', async () => {
    const user = userEvent.setup();
    const bookings: BookingItem[] = [
      {
        id: '65f1a2b3c4d5e6f7a8b9c012',
        userId: 'u-1',
        eventId: 'evt-1',
        tickets: 2,
        totalPrice: 1900,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        event: makeEvent({ name: 'Jazz Stage Live', eventCode: 'CON-909' }),
      },
    ];

    render(
      <MyBookingsPage
        api={{
          getMyBookings: vi.fn().mockResolvedValue(bookings),
          cancelBooking: vi.fn(),
        }}
      />
    );

    expect(await screen.findByText('Jazz Stage Live')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /view pass/i }));

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('PASS-B9C012');
    expect(dialog).toHaveTextContent('CON-909');
  });

  it('requires confirmation before deleting an event in AdminPanel and displays summary metrics', async () => {
    const user = userEvent.setup();
    const deleteEvent = vi.fn().mockResolvedValue(undefined);

    render(
      <AdminPanel
        api={{
          listAllEvents: vi.fn().mockResolvedValue([
            makeEvent({ id: 'evt-1', name: 'Indie Acoustic Night', seatsAvailable: 25 }),
            makeEvent({ id: 'evt-2', name: 'Sold Out Show', seatsAvailable: 0 }),
          ]),
          createEvent: vi.fn(),
          updateEvent: vi.fn(),
          deleteEvent,
          addSeats: vi.fn(),
        }}
      />
    );

    expect(await screen.findByText('Indie Acoustic Night')).toBeInTheDocument();
    expect(screen.getByText(/total available seats/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /delete indie acoustic night/i }));
    expect(deleteEvent).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /confirm delete/i }));
    expect(deleteEvent).toHaveBeenCalledWith('evt-1');
  });
});

describe('SplashScreen & LandingPage', () => {
  it('renders SplashScreen on every page load/refresh and dismisses when Enter StagePass is clicked', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();

    render(<SplashScreen onFinish={onDone} />);

    expect(screen.getByText('StagePass')).toBeInTheDocument();
    expect(screen.getByText(/curated live experiences/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /enter stagepass/i }));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('splash-screen')).not.toBeInTheDocument();
  });

  it('auto-dismisses SplashScreen after the configured intro timer', () => {
    vi.useFakeTimers();
    const onDone = vi.fn();

    try {
      render(<SplashScreen durationMs={1500} onFinish={onDone} />);
      expect(screen.getByTestId('splash-screen')).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1500);
      });
      expect(onDone).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('splash-screen')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders an attractive LandingPage splash welcome with Sign In and Create Account CTAs', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /book unforgettable live events/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: /create account/i })).toHaveAttribute('href', '/register');
  });
});
