import { Router } from 'express';
import { authenticate } from '../../middleware/authMiddleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { handleGetMe, handleLogin, handleRegister } from './auth.controller';

const router = Router();

router.post('/register', asyncHandler(handleRegister));
router.post('/login', asyncHandler(handleLogin));
router.get('/me', authenticate, asyncHandler(handleGetMe));

export default router;
