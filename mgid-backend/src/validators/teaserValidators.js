import { z } from 'zod';

const safeMediaUrlSchema = z
  .string()
  .url('A valid image URL is required')
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && !parsed.username && !parsed.password;
      } catch {
        return false;
      }
    },
    { message: 'Media URL must use http/https and must not contain embedded credentials' }
  );

export const uploadMediaSchema = z
  .object({
    url: safeMediaUrlSchema
  })
  .strict();

export const createTeaserSchema = z
  .object({
    campaignId: z.coerce.number().int().positive(),
    url: z.string().url('Landing page URL must be valid'),
    title: z.string().trim().min(1),
    mediaUrl: safeMediaUrlSchema.optional(),
    mediaId: z.coerce.number().int().positive().optional(),
    description: z.string().nullable().optional(),
    callToActionId: z.coerce.number().int().positive().nullable().optional(),
    adType: z.enum(['pg', 'r', 'nc17', 'nsfw']).nullable().optional(),
    price: z.number().min(0).nullable().optional(),
    oldPrice: z.number().min(0).nullable().optional()
  })
  .refine((data) => Boolean(data.mediaUrl || data.mediaId), {
    message: 'Either mediaUrl or mediaId must be provided',
    path: ['mediaUrl']
  });

export const patchTeaserSchema = z
  .object({
    priceOfClick: z.number().positive()
  })
  .strict();

export const changeTeaserStatusSchema = z
  .object({
    status: z.enum(['active', 'paused'])
  })
  .strict();

export const listTeasersQuerySchema = z
  .object({
    clientId: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().min(1).max(500).optional(),
    offset: z.coerce.number().int().min(0).optional(),
    filters: z.record(z.string(), z.any()).optional()
  })
  .strict();

export const getTeaserQuerySchema = z
  .object({
    clientId: z.coerce.number().int().positive().optional(),
    filters: z
      .object({
        fields: z.union([z.string(), z.array(z.string())]).optional()
      })
      .optional()
  })
  .strict();

export const teaserStatsQuerySchema = z
  .object({
    clientId: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().min(0).optional(),
    offset: z.coerce.number().int().min(0).optional(),
    orders: z.record(z.string(), z.enum(['asc', 'desc'])).optional(),
    filters: z
      .object({
        dateRange: z.object({
          dateFrom: z.string().min(1),
          dateTo: z.string().min(1)
        }),
        widget: z.coerce.number().int().positive().optional()
      })
      .optional()
  })
  .strict();
