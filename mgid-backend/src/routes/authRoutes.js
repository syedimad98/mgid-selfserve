import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateRequest } from '../middleware/requestValidation.js';
import { loginSchema, registerSchema } from '../validators/authValidators.js';

const router = Router();

router.post('/register', authRateLimiter, validateRequest({ body: registerSchema }), authController.register);
router.post('/login', authRateLimiter, validateRequest({ body: loginSchema }), authController.login);
router.get('/me', authenticateJwt, authController.getCurrentUser);
router.post('/logout', authenticateJwt, authController.logout);

export default router;
