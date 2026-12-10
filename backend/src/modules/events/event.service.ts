import { FilterQuery } from 'mongoose';
import { BadRequestError, ConflictError, NotFoundError } from '../../errors/AppError';
import { EventDocument, EventModel, PublicEvent, toPublicEvent } from './event.model';
import { CreateEventInput, SearchEventsQuery, UpdateEventInput } from './event.validator';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeCode(code: string): string {
  return code.trim().toLowerCase();
}

export async function createEvent(input: CreateEventInput): Promise<PublicEvent> {
  const eventCode = input.eventCode.trim();
  const eventCodeNormalized = normalizeCode(eventCode);

  const duplicate = await EventModel.findOne({ eventCodeNormalized });
  if (duplicate) {
    throw new ConflictError('An event with this event code already exists');
  }

  const created = await EventModel.create({
    eventCode,
    eventCodeNormalized,
    name: input.name.trim(),
    venue: input.venue.trim(),
    category: input.category.trim().toLowerCase(),
    dateTime: input.dateTime,
    ticketPrice: input.ticketPrice,
    seatsAvailable: input.seatsAvailable,
  });

  return toPublicEvent(created);
}

export async function listEvents(options: { includePast: boolean }): Promise<PublicEvent[]> {
  const filter: FilterQuery<EventDocument> = options.includePast
    ? {}
    : { dateTime: { $gt: new Date() } };

  const events = await EventModel.find(filter).sort({ dateTime: 1 });
  return events.map(toPublicEvent);
}

export async function getEventById(eventId: string): Promise<PublicEvent> {
  const event = await EventModel.findById(eventId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  return toPublicEvent(event);
}

export async function searchEvents(
  query: SearchEventsQuery,
  options: { isAdmin: boolean }
): Promise<PublicEvent[]> {
  if (
    query.minPrice !== undefined &&
    query.maxPrice !== undefined &&
    query.minPrice > query.maxPrice
  ) {
    throw new BadRequestError('minPrice cannot exceed maxPrice');
  }

  if (query.startDate && query.endDate && query.startDate > query.endDate) {
    throw new BadRequestError('startDate cannot be later than endDate');
  }

  const filter: FilterQuery<EventDocument> = {};
  const includePast = options.isAdmin && query.includePast === 'true';

  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: pattern }, { venue: pattern }, { eventCode: pattern }];
  }

  if (query.name) {
    filter.name = new RegExp(escapeRegex(query.name), 'i');
  }

  if (query.venue) {
    filter.venue = new RegExp(escapeRegex(query.venue), 'i');
  }

  if (query.category) {
    filter.category = new RegExp(`^${escapeRegex(query.category)}$`, 'i');
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.ticketPrice = {
      ...(query.minPrice !== undefined ? { $gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { $lte: query.maxPrice } : {}),
    };
  }

  const now = new Date();
  const dateFilter: { $gt?: Date; $gte?: Date; $lte?: Date } = {};

  if (!includePast) {
    if (query.startDate && query.startDate > now) {
      dateFilter.$gte = query.startDate;
    } else {
      dateFilter.$gt = now;
    }
  } else if (query.startDate) {
    dateFilter.$gte = query.startDate;
  }

  if (query.endDate) {
    dateFilter.$lte = query.endDate;
  }

  if (Object.keys(dateFilter).length > 0) {
    filter.dateTime = dateFilter;
  }

  const events = await EventModel.find(filter).sort({ dateTime: 1 });
  return events.map(toPublicEvent);
}

export async function updateEvent(
  eventId: string,
  input: UpdateEventInput
): Promise<PublicEvent> {
  const existing = await EventModel.findById(eventId);
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  const updates: Record<string, unknown> = { ...input };

  if (input.eventCode !== undefined) {
    const trimmedCode = input.eventCode.trim();
    const normalized = normalizeCode(trimmedCode);
    const conflict = await EventModel.findOne({
      eventCodeNormalized: normalized,
      _id: { $ne: eventId },
    });

    if (conflict) {
      throw new ConflictError('An event with this event code already exists');
    }

    updates.eventCode = trimmedCode;
    updates.eventCodeNormalized = normalized;
  }

  if (input.category !== undefined) {
    updates.category = input.category.trim().toLowerCase();
  }

  const updated = await EventModel.findByIdAndUpdate(
    eventId,
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new NotFoundError('Event not found');
  }

  return toPublicEvent(updated);
}

export async function deleteEvent(eventId: string): Promise<void> {
  const deleted = await EventModel.findByIdAndDelete(eventId);
  if (!deleted) {
    throw new NotFoundError('Event not found');
  }
}
