import { Router } from 'express';
import * as conversionController from '../controllers/conversionController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/requestValidation.js';
import { clientIdQuerySchema } from '../validators/commonValidators.js';
import { createTargetSchema, listTargetsQuerySchema } from '../validators/conversionValidators.js';

const router = Router();

router.use(authenticateJwt);

router.get('/targets', validateRequest({ query: listTargetsQuerySchema }), conversionController.listTargets);
router.post(
  '/targets',
  validateRequest({ query: clientIdQuerySchema, body: createTargetSchema }),
  conversionController.createTarget
);

export default router;
