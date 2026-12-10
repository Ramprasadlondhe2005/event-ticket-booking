import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/authMiddleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { handleAddSeats, handleBookTickets } from '../bookings/booking.controller';
import {
  handleCreateEvent,
  handleDeleteEvent,
  handleGetEvent,
  handleListEvents,
  handleSearchEvents,
  handleUpdateEvent,
} from './event.controller';

const router = Router();

router.use(authenticate);

// Register /search before /:id so Express does not treat "search" as an ID parameter.
router.get('/search', asyncHandler(handleSearchEvents));
router.get('/', asyncHandler(handleListEvents));
router.get('/:id', asyncHandler(handleGetEvent));

router.post('/', requireRole('admin'), asyncHandler(handleCreateEvent));
router.put('/:id', requireRole('admin'), asyncHandler(handleUpdateEvent));
router.delete('/:id', requireRole('admin'), asyncHandler(handleDeleteEvent));
router.post('/:id/book', asyncHandler(handleBookTickets));
router.post('/:id/add-seats', requireRole('admin'), asyncHandler(handleAddSeats));

export default router;
