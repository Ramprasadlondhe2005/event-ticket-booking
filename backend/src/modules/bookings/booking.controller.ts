import { Request, Response } from 'express';
import {
  addSeatsToEvent,
  bookTickets,
  cancelBooking,
  getUserBookings,
} from './booking.service';
import { addSeatsSchema, bookTicketsSchema } from './booking.validator';

export async function handleBookTickets(req: Request, res: Response): Promise<void> {
  const { tickets } = bookTicketsSchema.parse(req.body);
  const result = await bookTickets(req.user!.id, req.params.id, tickets);
  res.status(201).json(result);
}

export async function handleAddSeats(req: Request, res: Response): Promise<void> {
  const { seats } = addSeatsSchema.parse(req.body);
  const event = await addSeatsToEvent(req.params.id, seats);
  res.status(200).json({ event });
}

export async function handleGetMyBookings(req: Request, res: Response): Promise<void> {
  const bookings = await getUserBookings(req.user!.id);
  res.status(200).json({ bookings });
}

export async function handleCancelBooking(req: Request, res: Response): Promise<void> {
  const booking = await cancelBooking(req.user!.id, req.params.id);
  res.status(200).json({ booking });
}
