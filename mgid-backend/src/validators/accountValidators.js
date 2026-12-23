import { z } from 'zod';

export const saveAccountSchema = z
  .object({
    clientId: z.coerce.number().int().positive(),
    apiToken: z.string().trim().min(1, 'apiToken is required')
  })
  .strict();

export const testConnectionBodySchema = z
  .object({
    clientId: z.coerce.number().int().positive()
  })
  .strict();

export const clientIdQuerySchema = z
  .object({
    clientId: z.coerce.number().int().positive().optional()
  })
  .strict();
