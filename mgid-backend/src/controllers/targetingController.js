import { mgidAccountService } from '../services/mgid/mgidAccountService.js';
import { mgidTargetingService } from '../services/mgid/mgidTargetingService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function makeHandler(serviceMethod, message, { hasBody = false, statusCode = 200 } = {}) {
  return asyncHandler(async (req, res) => {
    const { clientId, token } = await mgidAccountService.getAccountWithToken(
      req.user._id,
      req.validated.query.clientId
    );
    const { clientId: _c, ...query } = req.validated.query;
    const args = hasBody
      ? [clientId, req.validated.params.campaignId, token, req.validated.body]
      : [clientId, req.validated.params.campaignId, token, query];

    const data = await mgidTargetingService[serviceMethod](...args);
    res.status(statusCode).json({ success: true, message, data: data ?? {} });
  });
}

// Providers (Push campaigns)
export const getProvidersFilter = makeHandler('getProvidersFilter', 'Providers filter retrieved');
export const replaceProvidersFilter = makeHandler('replaceProvidersFilter', 'Providers filter replaced', { hasBody: true });
export const upsertProvidersFilter = makeHandler('upsertProvidersFilter', 'Providers filter updated', { hasBody: true });
export const deleteProvidersFilter = makeHandler('deleteProvidersFilter', 'Providers filter disabled');
export const batchDeleteProvidersFilter = makeHandler('batchDeleteProvidersFilter', 'Providers removed from filter', { hasBody: true });
export const getProvidersQualityFactors = makeHandler('getProvidersQualityFactors', 'Providers quality factors retrieved');
export const updateProvidersQualityFactors = makeHandler('updateProvidersQualityFactors', 'Providers quality factors updated', { hasBody: true });
export const getProvidersSelectiveBiddingStats = makeHandler('getProvidersSelectiveBiddingStats', 'Providers selective bidding statistics retrieved');

// Sources
export const getSourcesFilter = makeHandler('getSourcesFilter', 'Sources filter retrieved');
export const replaceSourcesFilter = makeHandler('replaceSourcesFilter', 'Sources filter replaced', { hasBody: true });
export const upsertSourcesFilter = makeHandler('upsertSourcesFilter', 'Sources filter updated', { hasBody: true });
export const deleteSourcesFilter = makeHandler('deleteSourcesFilter', 'Sources filter disabled');
export const batchDeleteSourcesFilter = makeHandler('batchDeleteSourcesFilter', 'Sources removed from filter', { hasBody: true });
export const getSourcesQualityFactors = makeHandler('getSourcesQualityFactors', 'Sources quality factors retrieved');
export const updateSourcesQualityFactors = makeHandler('updateSourcesQualityFactors', 'Sources quality factors updated', { hasBody: true });
export const getSourcesSelectiveBiddingStats = makeHandler('getSourcesSelectiveBiddingStats', 'Sources selective bidding statistics retrieved');

// Widgets
export const getWidgetsFilter = makeHandler('getWidgetsFilter', 'Widgets filter retrieved');
export const replaceWidgetsFilter = makeHandler('replaceWidgetsFilter', 'Widgets filter replaced', { hasBody: true });
export const upsertWidgetsFilter = makeHandler('upsertWidgetsFilter', 'Widgets filter updated', { hasBody: true });
export const deleteWidgetsFilter = makeHandler('deleteWidgetsFilter', 'Widgets filter disabled');
export const batchDeleteWidgetsFilter = makeHandler('batchDeleteWidgetsFilter', 'Widgets removed from filter', { hasBody: true });
export const getWidgetsQualityFactors = makeHandler('getWidgetsQualityFactors', 'Widgets quality factors retrieved');
export const updateWidgetsQualityFactors = makeHandler('updateWidgetsQualityFactors', 'Widgets quality factors updated', { hasBody: true });
export const getWidgetsSelectiveBiddingStats = makeHandler('getWidgetsSelectiveBiddingStats', 'Widgets selective bidding statistics retrieved');
