import { Router } from 'express';
import * as targetingController from '../controllers/targetingController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/requestValidation.js';
import { campaignIdParamSchema, clientIdQuerySchema } from '../validators/commonValidators.js';
import {
  batchDeleteProvidersFilterSchema,
  batchDeleteSourcesFilterSchema,
  batchDeleteWidgetsFilterSchema,
  selectiveBiddingStatsQuerySchema,
  targetingListQuerySchema,
  updateProvidersFilterSchema,
  updateProvidersQualityFactorSchema,
  updateSourcesFilterSchema,
  updateSourcesQualityFactorSchema,
  updateWidgetsFilterSchema,
  updateWidgetsQualityFactorSchema
} from '../validators/targetingValidators.js';

const router = Router();

router.use(authenticateJwt);

// Providers (Push campaigns)
router.get(
  '/campaigns/:campaignId/providers/filters',
  validateRequest({ params: campaignIdParamSchema, query: targetingListQuerySchema }),
  targetingController.getProvidersFilter
);
router.put(
  '/campaigns/:campaignId/providers/filters',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: updateProvidersFilterSchema }),
  targetingController.replaceProvidersFilter
);
router.patch(
  '/campaigns/:campaignId/providers/filters',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: updateProvidersFilterSchema }),
  targetingController.upsertProvidersFilter
);
router.delete(
  '/campaigns/:campaignId/providers/filters',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema }),
  targetingController.deleteProvidersFilter
);
router.patch(
  '/campaigns/:campaignId/providers/filters/batch-delete',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: batchDeleteProvidersFilterSchema }),
  targetingController.batchDeleteProvidersFilter
);
router.get(
  '/campaigns/:campaignId/providers/quality-factors',
  validateRequest({ params: campaignIdParamSchema, query: targetingListQuerySchema }),
  targetingController.getProvidersQualityFactors
);
router.patch(
  '/campaigns/:campaignId/providers/quality-factors',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: updateProvidersQualityFactorSchema }),
  targetingController.updateProvidersQualityFactors
);
router.get(
  '/campaigns/:campaignId/providers/selective-bidding-statistics',
  validateRequest({ params: campaignIdParamSchema, query: selectiveBiddingStatsQuerySchema }),
  targetingController.getProvidersSelectiveBiddingStats
);

// Sources
router.get(
  '/campaigns/:campaignId/sources/filters',
  validateRequest({ params: campaignIdParamSchema, query: targetingListQuerySchema }),
  targetingController.getSourcesFilter
);
router.put(
  '/campaigns/:campaignId/sources/filters',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: updateSourcesFilterSchema }),
  targetingController.replaceSourcesFilter
);
router.patch(
  '/campaigns/:campaignId/sources/filters',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: updateSourcesFilterSchema }),
  targetingController.upsertSourcesFilter
);
router.delete(
  '/campaigns/:campaignId/sources/filters',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema }),
  targetingController.deleteSourcesFilter
);
router.patch(
  '/campaigns/:campaignId/sources/filters/batch-delete',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: batchDeleteSourcesFilterSchema }),
  targetingController.batchDeleteSourcesFilter
);
router.get(
  '/campaigns/:campaignId/sources/quality-factors',
  validateRequest({ params: campaignIdParamSchema, query: targetingListQuerySchema }),
  targetingController.getSourcesQualityFactors
);
router.patch(
  '/campaigns/:campaignId/sources/quality-factors',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: updateSourcesQualityFactorSchema }),
  targetingController.updateSourcesQualityFactors
);
router.get(
  '/campaigns/:campaignId/sources/selective-bidding-statistics',
  validateRequest({ params: campaignIdParamSchema, query: selectiveBiddingStatsQuerySchema }),
  targetingController.getSourcesSelectiveBiddingStats
);

// Widgets
router.get(
  '/campaigns/:campaignId/widgets/filters',
  validateRequest({ params: campaignIdParamSchema, query: targetingListQuerySchema }),
  targetingController.getWidgetsFilter
);
router.put(
  '/campaigns/:campaignId/widgets/filters',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: updateWidgetsFilterSchema }),
  targetingController.replaceWidgetsFilter
);
router.patch(
  '/campaigns/:campaignId/widgets/filters',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: updateWidgetsFilterSchema }),
  targetingController.upsertWidgetsFilter
);
router.delete(
  '/campaigns/:campaignId/widgets/filters',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema }),
  targetingController.deleteWidgetsFilter
);
router.patch(
  '/campaigns/:campaignId/widgets/filters/batch-delete',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: batchDeleteWidgetsFilterSchema }),
  targetingController.batchDeleteWidgetsFilter
);
router.get(
  '/campaigns/:campaignId/widgets/quality-factors',
  validateRequest({ params: campaignIdParamSchema, query: targetingListQuerySchema }),
  targetingController.getWidgetsQualityFactors
);
router.patch(
  '/campaigns/:campaignId/widgets/quality-factors',
  validateRequest({ params: campaignIdParamSchema, query: clientIdQuerySchema, body: updateWidgetsQualityFactorSchema }),
  targetingController.updateWidgetsQualityFactors
);
router.get(
  '/campaigns/:campaignId/widgets/selective-bidding-statistics',
  validateRequest({ params: campaignIdParamSchema, query: selectiveBiddingStatsQuerySchema }),
  targetingController.getWidgetsSelectiveBiddingStats
);

export default router;
