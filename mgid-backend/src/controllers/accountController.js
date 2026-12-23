import { mgidAccountService } from '../services/mgid/mgidAccountService.js';
import { mgidCampaignService } from '../services/mgid/mgidCampaignService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAudit } from '../utils/audit.js';

export const saveCredentials = asyncHandler(async (req, res) => {
  const account = await mgidAccountService.saveCredentials(req.user._id, req.validated.body);

  await recordAudit({
    userId: req.user._id,
    mgidAccountId: account.id,
    operation: 'SAVE_CREDENTIALS',
    resourceType: 'MgidAccount',
    resourceId: account.clientId,
    success: true
  });

  res.status(200).json({
    success: true,
    message: 'MGID account credentials saved securely',
    data: account
  });
});

export const testConnection = asyncHandler(async (req, res) => {
  const clientId = req.validated.body.clientId;
  const result = await mgidAccountService.testConnection(req.user._id, clientId);

  await recordAudit({
    userId: req.user._id,
    mgidAccountId: result.account.id,
    operation: 'TEST_CONNECTION',
    resourceType: 'MgidAccount',
    resourceId: result.account.clientId,
    success: true
  });

  res.status(200).json({
    success: true,
    message: 'MGID account connection verified',
    data: result
  });
});

export const getConnectionStatus = asyncHandler(async (req, res) => {
  const accounts = await mgidAccountService.getConnectionStatus(
    req.user._id,
    req.validated.query.clientId
  );
  res.status(200).json({
    success: true,
    message: 'MGID account connection status retrieved',
    data: accounts
  });
});

export const getAccountCampaigns = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const { clientId: _c, ...query } = req.validated.query;
  const result = await mgidCampaignService.listCampaigns(clientId, token, query);
  res.status(200).json({
    success: true,
    message: 'Account campaigns retrieved',
    data: result
  });
});
