import { mgidAccountService } from '../services/mgid/mgidAccountService.js';
import { mgidDictionaryService } from '../services/mgid/mgidDictionaryService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getBrowsers = asyncHandler(async (_req, res) => {
  const data = await mgidDictionaryService.getBrowsers();
  res.status(200).json({ success: true, message: 'Browsers retrieved', data });
});

export const getCountries = asyncHandler(async (_req, res) => {
  const data = await mgidDictionaryService.getCountries();
  res.status(200).json({ success: true, message: 'Countries retrieved', data });
});

export const getRegions = asyncHandler(async (req, res) => {
  const data = await mgidDictionaryService.getRegions(req.validated.params.countryId);
  res.status(200).json({ success: true, message: 'Regions retrieved', data });
});

export const getLanguages = asyncHandler(async (req, res) => {
  const data = await mgidDictionaryService.getLanguages(req.validated.query.lang);
  res.status(200).json({ success: true, message: 'Languages retrieved', data });
});

export const getOperatingSystems = asyncHandler(async (_req, res) => {
  const data = await mgidDictionaryService.getOperatingSystems();
  res.status(200).json({ success: true, message: 'Operating systems retrieved', data });
});

export const getSearchFeedProviders = asyncHandler(async (_req, res) => {
  const data = await mgidDictionaryService.getSearchFeedProviders();
  res.status(200).json({ success: true, message: 'Search feed providers retrieved', data });
});

export const getTrackingMacros = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const data = await mgidDictionaryService.getTrackingMacros(clientId, token);
  res.status(200).json({ success: true, message: 'Tracking macros retrieved', data });
});

export const getCallToActions = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const data = await mgidDictionaryService.getCallToActions(
    clientId,
    req.validated.params.campaignId,
    token
  );
  res.status(200).json({ success: true, message: 'Call-to-actions retrieved', data });
});
