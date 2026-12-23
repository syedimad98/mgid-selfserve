import { mgidAccountService } from '../services/mgid/mgidAccountService.js';
import { mgidTeaserService } from '../services/mgid/mgidTeaserService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAudit } from '../utils/audit.js';

export const listLocalTeasers = asyncHandler(async (req, res) => {
  const { account } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const data = await mgidTeaserService.listLocalTeasers(req.user._id, account._id);
  res.status(200).json({ success: true, message: 'Local teasers retrieved', data });
});

export const syncLocalTeasers = asyncHandler(async (req, res) => {
  const { account, clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const data = await mgidTeaserService.syncLocalTeasers(req.user._id, account._id, clientId, token);
  res.status(200).json({ success: true, message: 'Local teasers synced with MGID', data });
});

export const listTeasers = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const { clientId: _c, ...query } = req.validated.query;
  const data = await mgidTeaserService.listTeasers(clientId, token, query);
  res.status(200).json({ success: true, message: 'Teasers retrieved', data });
});

export const createTeaser = asyncHandler(async (req, res) => {
  const { account, clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const data = await mgidTeaserService.createTeaser({
    userId: req.user._id,
    mgidAccountId: account._id,
    clientId,
    token,
    payload: req.validated.body
  });

  await recordAudit({
    userId: req.user._id,
    mgidAccountId: account._id,
    operation: 'CREATE_TEASER',
    resourceType: 'Teaser',
    resourceId: data.mgid?.id,
    success: true
  });

  res.status(201).json({ success: true, message: 'Teaser created', data });
});

export const getTeaser = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const { clientId: _c, ...query } = req.validated.query;
  const data = await mgidTeaserService.getTeaser(
    clientId,
    req.validated.params.teaserId,
    token,
    query
  );
  res.status(200).json({ success: true, message: 'Teaser retrieved', data });
});

export const updateTeaser = asyncHandler(async (req, res) => {
  const { account, clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const teaserId = req.validated.params.teaserId;
  const data = await mgidTeaserService.updateTeaser({
    userId: req.user._id,
    mgidAccountId: account._id,
    clientId,
    teaserId,
    token,
    priceOfClick: req.validated.body.priceOfClick
  });

  await recordAudit({
    userId: req.user._id,
    mgidAccountId: account._id,
    operation: 'UPDATE_TEASER',
    resourceType: 'Teaser',
    resourceId: teaserId,
    success: true
  });

  res.status(200).json({ success: true, message: 'Teaser updated', data });
});

export const deleteTeaser = asyncHandler(async (req, res) => {
  const { account, clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const teaserId = req.validated.params.teaserId;
  const data = await mgidTeaserService.deleteTeaser({
    userId: req.user._id,
    mgidAccountId: account._id,
    clientId,
    teaserId,
    token
  });

  await recordAudit({
    userId: req.user._id,
    mgidAccountId: account._id,
    operation: 'DELETE_TEASER',
    resourceType: 'Teaser',
    resourceId: teaserId,
    success: true
  });

  res.status(200).json({ success: true, message: 'Teaser deleted', data });
});

export const changeTeaserStatus = asyncHandler(async (req, res) => {
  const { account, clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const teaserId = req.validated.params.teaserId;
  const status = req.validated.body.status;
  const data = await mgidTeaserService.changeTeaserStatus({
    userId: req.user._id,
    mgidAccountId: account._id,
    clientId,
    teaserId,
    token,
    status
  });

  await recordAudit({
    userId: req.user._id,
    mgidAccountId: account._id,
    operation: `TEASER_STATUS_${status.toUpperCase()}`,
    resourceType: 'Teaser',
    resourceId: teaserId,
    success: true
  });

  res.status(200).json({ success: true, message: 'Teaser status updated', data });
});

export const getTeaserStatistics = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const { clientId: _c, ...query } = req.validated.query;
  const data = await mgidTeaserService.getTeaserStatistics(
    clientId,
    req.validated.params.teaserId,
    token,
    query
  );
  res.status(200).json({ success: true, message: 'Teaser statistics retrieved', data });
});
