import { Request, Response } from 'express';
import {
  createEvent,
  deleteEvent,
  getEventById,
  listEvents,
  searchEvents,
  updateEvent,
} from './event.service';
import { createEventSchema, searchEventsSchema, updateEventSchema } from './event.validator';

export async function handleCreateEvent(req: Request, res: Response): Promise<void> {
  const parsed = createEventSchema.parse(req.body);
  const event = await createEvent(parsed);
  res.status(201).json({ event });
}

export async function handleListEvents(req: Request, res: Response): Promise<void> {
  const includePast = req.user?.role === 'admin' && req.query.includePast === 'true';
  const events = await listEvents({ includePast });
  res.status(200).json({ events });
}

export async function handleSearchEvents(req: Request, res: Response): Promise<void> {
  const parsed = searchEventsSchema.parse(req.query);
  const events = await searchEvents(parsed, { isAdmin: req.user?.role === 'admin' });
  res.status(200).json({ events });
}

export async function handleGetEvent(req: Request, res: Response): Promise<void> {
  const event = await getEventById(req.params.id);
  res.status(200).json({ event });
}

export async function handleUpdateEvent(req: Request, res: Response): Promise<void> {
  const parsed = updateEventSchema.parse(req.body);
  const event = await updateEvent(req.params.id, parsed);
  res.status(200).json({ event });
}

export async function handleDeleteEvent(req: Request, res: Response): Promise<void> {
  await deleteEvent(req.params.id);
  res.status(200).json({ message: 'Event deleted successfully' });
}
