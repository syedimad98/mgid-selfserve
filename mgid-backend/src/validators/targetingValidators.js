import { z } from 'zod';

const filterTypeEnum = z.enum(['off', 'only', 'except']);

export const updateProvidersFilterSchema = z.object({
  filterType: filterTypeEnum,
  data: z
    .array(
      z.object({
        providerId: z.number().int().positive(),
        sourceIds: z.array(z.number().int()).default([])
      })
    )
    .default([])
});

export const batchDeleteProvidersFilterSchema = z.object({
  data: z
    .array(
      z.object({
        providerId: z.number().int().positive(),
        sourceIds: z.array(z.number().int()).default([])
      })
    )
    .default([])
});

export const updateProvidersQualityFactorSchema = z.object({
  data: z
    .array(
      z.object({
        providerId: z.number().int().positive(),
        sourceId: z.number().int().min(0).default(0),
        qualityFactor: z.number().nullable().default(null)
      })
    )
    .default([])
});

export const updateSourcesFilterSchema = z.object({
  filterType: z.enum(['except', 'only']),
  data: z
    .array(
      z.object({
        sourceId: z.number().int().positive()
      })
    )
    .default([])
});

export const batchDeleteSourcesFilterSchema = z.object({
  data: z
    .array(
      z.object({
        sourceId: z.number().int().positive()
      })
    )
    .default([])
});

export const updateSourcesQualityFactorSchema = z.object({
  data: z
    .array(
      z.object({
        sourceName: z.string().min(1),
        qualityFactor: z.number().nullable().default(null)
      })
    )
    .default([])
});

export const updateWidgetsFilterSchema = z.object({
  filterType: filterTypeEnum,
  data: z
    .array(
      z.object({
        widgetUid: z.number().int().positive(),
        sourceIds: z.array(z.number().int()).default([])
      })
    )
    .default([])
});

export const batchDeleteWidgetsFilterSchema = z.object({
  data: z
    .array(
      z.object({
        widgetUid: z.number().int().positive(),
        sourceIds: z.array(z.number().int()).default([])
      })
    )
    .default([])
});

export const updateWidgetsQualityFactorSchema = z.object({
  data: z
    .array(
      z.object({
        widgetUid: z.number().int().min(0),
        sourceId: z.number().int().min(0).default(0),
        qualityFactor: z.number().nullable().default(null)
      })
    )
    .default([])
});

export const targetingListQuerySchema = z
  .object({
    clientId: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().min(0).optional(),
    offset: z.coerce.number().int().min(0).optional(),
    filters: z.record(z.string(), z.any()).optional()
  })
  .strict();

export const selectiveBiddingStatsQuerySchema = z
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
        search: z.string().max(500).nullable().optional()
      })
      .optional()
  })
  .strict();
