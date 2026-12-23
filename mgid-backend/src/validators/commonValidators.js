import { z } from 'zod';

export const clientIdQuerySchema = z
  .object({
    clientId: z.coerce.number().int().positive().optional()
  })
  .strict();

export const campaignIdParamSchema = z
  .object({
    campaignId: z.coerce.number().int().positive()
  })
  .strict();

export const teaserIdParamSchema = z
  .object({
    teaserId: z.coerce.number().int().positive()
  })
  .strict();

export const countryIdParamSchema = z
  .object({
    countryId: z.coerce.number().int().positive()
  })
  .strict();

export const dateRangeSchema = z
  .object({
    dateFrom: z.string().min(1, 'dateFrom is required'),
    dateTo: z.string().min(1, 'dateTo is required')
  })
  .strict();

export const ordersSchema = z.record(z.string(), z.enum(['asc', 'desc']));

export const languagesQuerySchema = z
  .object({
    lang: z.string().trim().min(2).max(10).optional()
  })
  .strict();
