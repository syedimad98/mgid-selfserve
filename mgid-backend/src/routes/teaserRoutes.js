import { Router } from 'express';
import * as teaserController from '../controllers/teaserController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/requestValidation.js';
import { clientIdQuerySchema, teaserIdParamSchema } from '../validators/commonValidators.js';
import {
  changeTeaserStatusSchema,
  createTeaserSchema,
  getTeaserQuerySchema,
  listTeasersQuerySchema,
  patchTeaserSchema,
  teaserStatsQuerySchema
} from '../validators/teaserValidators.js';

const router = Router();

router.use(authenticateJwt);

router.get('/local', validateRequest({ query: clientIdQuerySchema }), teaserController.listLocalTeasers);
router.post('/local/sync', validateRequest({ query: clientIdQuerySchema }), teaserController.syncLocalTeasers);
router.get('/', validateRequest({ query: listTeasersQuerySchema }), teaserController.listTeasers);
router.post(
  '/',
  validateRequest({ query: clientIdQuerySchema, body: createTeaserSchema }),
  teaserController.createTeaser
);
router.get(
  '/:teaserId',
  validateRequest({ params: teaserIdParamSchema, query: getTeaserQuerySchema }),
  teaserController.getTeaser
);
router.patch(
  '/:teaserId',
  validateRequest({ params: teaserIdParamSchema, query: clientIdQuerySchema, body: patchTeaserSchema }),
  teaserController.updateTeaser
);
router.delete(
  '/:teaserId',
  validateRequest({ params: teaserIdParamSchema, query: clientIdQuerySchema }),
  teaserController.deleteTeaser
);
router.patch(
  '/:teaserId/status',
  validateRequest({ params: teaserIdParamSchema, query: clientIdQuerySchema, body: changeTeaserStatusSchema }),
  teaserController.changeTeaserStatus
);
router.get(
  '/:teaserId/statistics',
  validateRequest({ params: teaserIdParamSchema, query: teaserStatsQuerySchema }),
  teaserController.getTeaserStatistics
);

export default router;
