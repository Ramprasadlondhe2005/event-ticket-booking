import mongoose, { Document, Schema } from 'mongoose';
import { EventDocument, PublicEvent, toPublicEvent } from '../events/event.model';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingDocument extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  event: mongoose.Types.ObjectId | EventDocument;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface PublicBooking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  event?: PublicEvent | null;
}

const bookingSchema = new Schema<BookingDocument>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    event: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    tickets: {
      type: Number,
      required: true,
      min: 1,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    bookedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      required: true,
      default: 'confirmed',
    },
  },
  {
    timestamps: true,
  }
);

export const BookingModel = mongoose.model<BookingDocument>('Booking', bookingSchema);

function isPopulatedEvent(value: mongoose.Types.ObjectId | EventDocument): value is EventDocument {
  return value !== null && typeof value === 'object' && 'eventCode' in value;
}

export function toPublicBooking(booking: BookingDocument): PublicBooking {
  const populated = isPopulatedEvent(booking.event);
  const eventId = populated
    ? booking.event._id.toString()
    : booking.event
      ? booking.event.toString()
      : '';

  return {
    id: booking._id.toString(),
    userId: booking.user.toString(),
    eventId,
    tickets: booking.tickets,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
    ...(populated ? { event: toPublicEvent(booking.event as EventDocument) } : {}),
  };
}
