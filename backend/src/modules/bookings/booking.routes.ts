import { Router } from 'express';
import { authenticate } from '../../middleware/authMiddleware';
import { validateObjectId } from '../../middleware/validateObjectId';
import { asyncHandler } from '../../utils/asyncHandler';
import { handleCancelBooking, handleGetMyBookings } from './booking.controller';

const router = Router();

router.use(authenticate);

router.get('/me', asyncHandler(handleGetMyBookings));
router.post('/:id/cancel', validateObjectId('id'), asyncHandler(handleCancelBooking));

export default router;
