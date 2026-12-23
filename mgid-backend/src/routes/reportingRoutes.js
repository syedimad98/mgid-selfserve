import { Router } from 'express';
import * as reportingController from '../controllers/reportingController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/requestValidation.js';
import { campaignStatsQuerySchema } from '../validators/campaignValidators.js';
import { campaignIdParamSchema } from '../validators/commonValidators.js';
import { customReportQuerySchema } from '../validators/reportingValidators.js';

const router = Router();

router.use(authenticateJwt);

router.get(
  '/campaigns/:campaignId/statistics',
  validateRequest({ params: campaignIdParamSchema, query: campaignStatsQuerySchema }),
  reportingController.getCampaignStatistics
);
router.get(
  '/reports',
  validateRequest({ query: customReportQuerySchema }),
  reportingController.getCustomReport
);

export default router;
