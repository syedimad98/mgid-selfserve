import { Router } from 'express';
import * as dictionaryController from '../controllers/dictionaryController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/requestValidation.js';
import {
  campaignIdParamSchema,
  clientIdQuerySchema,
  countryIdParamSchema,
  languagesQuerySchema
} from '../validators/commonValidators.js';

const router = Router();

// Public MGID dictionaries
router.get('/browsers', dictionaryController.getBrowsers);
router.get('/countries', dictionaryController.getCountries);
router.get(
  '/countries/:countryId/regions',
  validateRequest({ params: countryIdParamSchema }),
  dictionaryController.getRegions
);
router.get('/languages', validateRequest({ query: languagesQuerySchema }), dictionaryController.getLanguages);
router.get('/operating-systems', dictionaryController.getOperatingSystems);
router.get('/search-feed-providers', dictionaryController.getSearchFeedProviders);

// Account-scoped dictionaries
router.get(
  '/tracking-macros',
  authenticateJwt,
  validateRequest({ query: clientIdQuerySchema }),
  dictionaryController.getTrackingMacros
);
router.get(
  '/campaigns/:campaignId/call-to-actions',
  authenticateJwt,
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema }),
  dictionaryController.getCallToActions
);

export default router;
