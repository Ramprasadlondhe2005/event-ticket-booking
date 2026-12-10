import { BookingItem, EventItem, EventPayload, EventSearchFilters, User } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';
const TOKEN_STORAGE_KEY = 'stagepass_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message ?? 'Request failed. Please try again.';
    throw new Error(message);
  }

  return data as T;
}

export const authApi = {
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  async register(payload: {
    name: string;
    email: string;
    password: string;
    adminInviteCode?: string;
  }): Promise<{ token: string; user: User }> {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async me(): Promise<User> {
    const data = await apiRequest<{ user: User }>('/auth/me');
    return data.user;
  },
};

export const eventsApi = {
  async listEvents(includePast = false): Promise<EventItem[]> {
    const query = includePast ? '?includePast=true' : '';
    const data = await apiRequest<{ events: EventItem[] }>(`/events${query}`);
    return data.events;
  },

  async searchEvents(filters: EventSearchFilters): Promise<EventItem[]> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, value);
      }
    });
    const qs = params.toString();
    const data = await apiRequest<{ events: EventItem[] }>(`/events/search${qs ? `?${qs}` : ''}`);
    return data.events;
  },

  async createEvent(payload: EventPayload): Promise<EventItem> {
    const data = await apiRequest<{ event: EventItem }>('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.event;
  },

  async updateEvent(id: string, payload: Partial<EventPayload>): Promise<EventItem> {
    const data = await apiRequest<{ event: EventItem }>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return data.event;
  },

  async deleteEvent(id: string): Promise<void> {
    await apiRequest(`/events/${id}`, { method: 'DELETE' });
  },

  async addSeats(id: string, seats: number): Promise<EventItem> {
    const data = await apiRequest<{ event: EventItem }>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    });
    return data.event;
  },

  async bookTickets(id: string, tickets: number): Promise<{ booking: BookingItem; event: EventItem }> {
    return apiRequest(`/events/${id}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    });
  },
};

export const bookingsApi = {
  async getMyBookings(): Promise<BookingItem[]> {
    const data = await apiRequest<{ bookings: BookingItem[] }>('/bookings/me');
    return data.bookings;
  },

  async cancelBooking(bookingId: string): Promise<BookingItem> {
    const data = await apiRequest<{ booking: BookingItem }>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
    });
    return data.booking;
  },
};
