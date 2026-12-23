import { Router } from 'express';
import * as campaignController from '../controllers/campaignController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/requestValidation.js';
import {
  campaignStatsQuerySchema,
  changeCampaignStatusSchema,
  createCampaignSchema,
  listCampaignsQuerySchema,
  updateCampaignSchema
} from '../validators/campaignValidators.js';
import { campaignIdParamSchema, clientIdQuerySchema } from '../validators/commonValidators.js';

const router = Router();

router.use(authenticateJwt);

router.get('/local', validateRequest({ query: clientIdQuerySchema }), campaignController.listLocalCampaigns);
router.post('/local/sync', validateRequest({ query: clientIdQuerySchema }), campaignController.syncLocalCampaigns);
router.get('/', validateRequest({ query: listCampaignsQuerySchema }), campaignController.listCampaigns);
router.post(
  '/',
  validateRequest({ query: clientIdQuerySchema, body: createCampaignSchema }),
  campaignController.createCampaign
);
router.get(
  '/:campaignId',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema }),
  campaignController.getCampaign
);
router.patch(
  '/:campaignId',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: updateCampaignSchema }),
  campaignController.updateCampaign
);
router.delete(
  '/:campaignId',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema }),
  campaignController.deleteCampaign
);
router.patch(
  '/:campaignId/status',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: changeCampaignStatusSchema }),
  campaignController.changeCampaignStatus
);
router.get(
  '/:campaignId/statistics',
  validateRequest({ params: campaignIdParamSchema, query: campaignStatsQuerySchema }),
  campaignController.getCampaignStatistics
);

export default router;
