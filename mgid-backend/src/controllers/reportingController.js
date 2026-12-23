import { mgidAccountService } from '../services/mgid/mgidAccountService.js';
import { mgidReportingService } from '../services/mgid/mgidReportingService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCampaignStatistics = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const { clientId: _c, ...query } = req.validated.query;
  const data = await mgidReportingService.getCampaignStatistics(
    clientId,
    req.validated.params.campaignId,
    token,
    query
  );
  res.status(200).json({ success: true, message: 'Campaign statistics retrieved', data });
});

export const getCustomReport = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const { clientId: _c, ...query } = req.validated.query;
  const data = await mgidReportingService.getCustomReport(clientId, token, query);
  res.status(200).json({ success: true, message: 'Custom report retrieved', data });
});
