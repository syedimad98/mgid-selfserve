import { Router } from 'express';
import * as accountController from '../controllers/accountController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/requestValidation.js';
import {
  clientIdQuerySchema,
  saveAccountSchema,
  testConnectionBodySchema
} from '../validators/accountValidators.js';
import { listCampaignsQuerySchema } from '../validators/campaignValidators.js';

const router = Router();

router.use(authenticateJwt);

router.post('/credentials', validateRequest({ body: saveAccountSchema }), accountController.saveCredentials);
router.post(
  '/test-connection',
  validateRequest({ body: testConnectionBodySchema }),
  accountController.testConnection
);
router.get('/status', validateRequest({ query: clientIdQuerySchema }), accountController.getConnectionStatus);
router.get('/campaigns', validateRequest({ query: listCampaignsQuerySchema }), accountController.getAccountCampaigns);

export default router;
