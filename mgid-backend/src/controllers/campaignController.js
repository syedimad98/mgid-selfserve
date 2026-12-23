import { mgidAccountService } from '../services/mgid/mgidAccountService.js';
import { mgidCampaignService } from '../services/mgid/mgidCampaignService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAudit } from '../utils/audit.js';

export const listLocalCampaigns = asyncHandler(async (req, res) => {
  const { account } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const data = await mgidCampaignService.listLocalCampaigns(req.user._id, account._id);
  res.status(200).json({ success: true, message: 'Local campaigns retrieved', data });
});

export const syncLocalCampaigns = asyncHandler(async (req, res) => {
  const { account, clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const data = await mgidCampaignService.syncLocalCampaigns(req.user._id, account._id, clientId, token);
  res.status(200).json({ success: true, message: 'Local campaigns synced with MGID', data });
});

export const listCampaigns = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const { clientId: _c, ...query } = req.validated.query;
  const data = await mgidCampaignService.listCampaigns(clientId, token, query);
  res.status(200).json({ success: true, message: 'Campaigns retrieved', data });
});

export const createCampaign = asyncHandler(async (req, res) => {
  const { account, clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const data = await mgidCampaignService.createCampaign({
    userId: req.user._id,
    mgidAccountId: account._id,
    clientId,
    token,
    payload: req.validated.body
  });

  await recordAudit({
    userId: req.user._id,
    mgidAccountId: account._id,
    operation: 'CREATE_CAMPAIGN',
    resourceType: 'Campaign',
    resourceId: data.mgid?.id,
    success: true
  });

  res.status(201).json({ success: true, message: 'Campaign created', data });
});

export const getCampaign = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const data = await mgidCampaignService.getCampaign(
    clientId,
    req.validated.params.campaignId,
    token
  );
  res.status(200).json({ success: true, message: 'Campaign retrieved', data });
});

export const updateCampaign = asyncHandler(async (req, res) => {
  const { account, clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const campaignId = req.validated.params.campaignId;
  const data = await mgidCampaignService.updateCampaign({
    userId: req.user._id,
    mgidAccountId: account._id,
    clientId,
    campaignId,
    token,
    payload: req.validated.body
  });

  await recordAudit({
    userId: req.user._id,
    mgidAccountId: account._id,
    operation: 'UPDATE_CAMPAIGN',
    resourceType: 'Campaign',
    resourceId: campaignId,
    success: true
  });

  res.status(200).json({ success: true, message: 'Campaign updated', data });
});

export const deleteCampaign = asyncHandler(async (req, res) => {
  const { account, clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const campaignId = req.validated.params.campaignId;
  const data = await mgidCampaignService.deleteCampaign({
    userId: req.user._id,
    mgidAccountId: account._id,
    clientId,
    campaignId,
    token
  });

  await recordAudit({
    userId: req.user._id,
    mgidAccountId: account._id,
    operation: 'DELETE_CAMPAIGN',
    resourceType: 'Campaign',
    resourceId: campaignId,
    success: true
  });

  res.status(200).json({ success: true, message: 'Campaign deleted', data });
});

export const changeCampaignStatus = asyncHandler(async (req, res) => {
  const { account, clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const campaignId = req.validated.params.campaignId;
  const status = req.validated.body.status;
  const data = await mgidCampaignService.changeCampaignStatus({
    userId: req.user._id,
    mgidAccountId: account._id,
    clientId,
    campaignId,
    token,
    status
  });

  await recordAudit({
    userId: req.user._id,
    mgidAccountId: account._id,
    operation: `CAMPAIGN_STATUS_${status.toUpperCase()}`,
    resourceType: 'Campaign',
    resourceId: campaignId,
    success: true
  });

  res.status(200).json({ success: true, message: 'Campaign status updated', data });
});

export const getCampaignStatistics = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const { clientId: _c, ...query } = req.validated.query;
  const data = await mgidCampaignService.getCampaignStatistics(
    clientId,
    req.validated.params.campaignId,
    token,
    query
  );
  res.status(200).json({ success: true, message: 'Campaign statistics retrieved', data });
});
