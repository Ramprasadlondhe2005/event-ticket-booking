import { z } from 'zod';

const isoDateField = z.coerce.date({
  errorMap: () => ({ message: 'Invalid dateTime format' }),
});

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code is required').max(40),
  name: z.string().trim().min(2, 'Event name is required').max(150),
  venue: z.string().trim().min(2, 'Venue is required').max(200),
  category: z.string().trim().min(2, 'Category is required').max(60),
  dateTime: isoDateField,
  ticketPrice: z.number().finite().min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z
    .number()
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative'),
});

export const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
);

const optionalNumberParam = z.preprocess(
  (val) => (val === '' || val === undefined ? undefined : Number(val)),
  z.number().finite().min(0).optional()
);

const optionalDateParam = z.preprocess(
  (val) => (val === '' || val === undefined ? undefined : val),
  isoDateField.optional()
);

export const searchEventsSchema = z.object({
  q: z.string().trim().optional(),
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.string().trim().optional(),
  startDate: optionalDateParam,
  endDate: optionalDateParam,
  minPrice: optionalNumberParam,
  maxPrice: optionalNumberParam,
  includePast: z.string().optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsSchema>;
