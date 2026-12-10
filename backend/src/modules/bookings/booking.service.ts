import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../errors/AppError';
import { EventModel, PublicEvent, toPublicEvent } from '../events/event.model';
import { BookingModel, PublicBooking, toPublicBooking } from './booking.model';

export interface BookTicketsResult {
  booking: PublicBooking;
  event: PublicEvent;
}

/**
 * Reserves seats atomically using a conditional MongoDB update so concurrent
 * requests cannot oversell remaining inventory.
 */
export async function bookTickets(
  userId: string,
  eventId: string,
  tickets: number
): Promise<BookTicketsResult> {
  const now = new Date();

  const updatedEvent = await EventModel.findOneAndUpdate(
    {
      _id: eventId,
      dateTime: { $gt: now },
      seatsAvailable: { $gte: tickets },
    },
    { $inc: { seatsAvailable: -tickets } },
    { new: true }
  );

  if (!updatedEvent) {
    const existing = await EventModel.findById(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }
    if (existing.dateTime <= now) {
      throw new BadRequestError('Past or already started events cannot be booked');
    }
    throw new ConflictError(`Only ${existing.seatsAvailable} seat(s) available for this event`);
  }

  try {
    const totalPrice = Number((updatedEvent.ticketPrice * tickets).toFixed(2));
    const booking = await BookingModel.create({
      user: userId,
      event: updatedEvent._id,
      tickets,
      totalPrice,
      bookedAt: now,
      status: 'confirmed',
    });

    return {
      booking: toPublicBooking(booking),
      event: toPublicEvent(updatedEvent),
    };
  } catch (err) {
    // Compensate seat deduction if persisting the booking record fails.
    await EventModel.findByIdAndUpdate(eventId, { $inc: { seatsAvailable: tickets } });
    throw err;
  }
}

export async function addSeatsToEvent(eventId: string, seats: number): Promise<PublicEvent> {
  const updated = await EventModel.findByIdAndUpdate(
    eventId,
    { $inc: { seatsAvailable: seats } },
    { new: true }
  );

  if (!updated) {
    throw new NotFoundError('Event not found');
  }

  return toPublicEvent(updated);
}

export async function getUserBookings(userId: string): Promise<PublicBooking[]> {
  const bookings = await BookingModel.find({ user: userId })
    .populate('event')
    .sort({ bookedAt: -1 });

  return bookings.map(toPublicBooking);
}

/**
 * Transitions a booking from confirmed to cancelled atomically so double
 * cancellations cannot restore seats multiple times.
 */
export async function cancelBooking(userId: string, bookingId: string): Promise<PublicBooking> {
  const existing = await BookingModel.findById(bookingId);
  if (!existing) {
    throw new NotFoundError('Booking not found');
  }

  if (existing.user.toString() !== userId) {
    throw new ForbiddenError('Only the user who made this booking can cancel it');
  }

  if (existing.status === 'cancelled') {
    throw new ConflictError('Booking has already been cancelled');
  }

  const event = await EventModel.findById(existing.event);
  if (event && event.dateTime <= new Date()) {
    throw new BadRequestError('Cannot cancel a booking after the event has started');
  }

  const cancelled = await BookingModel.findOneAndUpdate(
    { _id: bookingId, user: userId, status: 'confirmed' },
    { $set: { status: 'cancelled' } },
    { new: true }
  ).populate('event');

  if (!cancelled) {
    throw new ConflictError('Booking has already been cancelled');
  }

  if (event) {
    await EventModel.findByIdAndUpdate(event._id, {
      $inc: { seatsAvailable: cancelled.tickets },
    });
  }

  return toPublicBooking(cancelled);
}
