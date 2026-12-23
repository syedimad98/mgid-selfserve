import { AuditLog } from '../models/AuditLog.js';
import { logger, redactSensitive } from './logger.js';

export async function recordAudit({
  userId,
  mgidAccountId = null,
  operation,
  resourceType,
  resourceId = null,
  success,
  errorDetails = null
}) {
  try {
    await AuditLog.create({
      userId,
      mgidAccountId,
      operation,
      resourceType,
      resourceId: resourceId !== null && resourceId !== undefined ? String(resourceId) : null,
      success,
      errorDetails: errorDetails ? redactSensitive(errorDetails) : null
    });
  } catch (err) {
    logger.warn('Failed to write audit log', { operation, resourceType, message: err.message });
  }
}
