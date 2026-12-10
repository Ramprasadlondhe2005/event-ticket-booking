import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/authMiddleware';
import { validateObjectId } from '../../middleware/validateObjectId';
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
const requireValidEventId = validateObjectId('id');

router.use(authenticate);

// Register /search before /:id so Express does not treat "search" as an ID parameter.
router.get('/search', asyncHandler(handleSearchEvents));
router.get('/', asyncHandler(handleListEvents));
router.get('/:id', requireValidEventId, asyncHandler(handleGetEvent));

router.post('/', requireRole('admin'), asyncHandler(handleCreateEvent));
router.put('/:id', requireValidEventId, requireRole('admin'), asyncHandler(handleUpdateEvent));
router.delete('/:id', requireValidEventId, requireRole('admin'), asyncHandler(handleDeleteEvent));
router.post('/:id/book', requireValidEventId, asyncHandler(handleBookTickets));
router.post('/:id/add-seats', requireValidEventId, requireRole('admin'), asyncHandler(handleAddSeats));

export default router;
