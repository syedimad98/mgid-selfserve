import { mgidAccountService } from '../services/mgid/mgidAccountService.js';
import { mgidConversionService } from '../services/mgid/mgidConversionService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAudit } from '../utils/audit.js';

export const listTargets = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const { clientId: _c, ...query } = req.validated.query;
  const data = await mgidConversionService.listTargets(clientId, token, query);
  res.status(200).json({ success: true, message: 'Targets retrieved', data });
});

export const createTarget = asyncHandler(async (req, res) => {
  const { account, clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const data = await mgidConversionService.createTarget({
    userId: req.user._id,
    mgidAccountId: account._id,
    clientId,
    token,
    payload: req.validated.body
  });

  await recordAudit({
    userId: req.user._id,
    mgidAccountId: account._id,
    operation: 'CREATE_TARGET',
    resourceType: 'Target',
    resourceId: data.mgid?.id,
    success: true
  });

  res.status(201).json({ success: true, message: 'Target created', data });
});
