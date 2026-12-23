import { z } from 'zod';

export const campaignTypeEnum = z.enum(['product', 'push', 'content', 'search_feed']);
export const biddingStrategyEnum = z.enum(['manualBidding', 'targetCpa', 'maxConversions']);
export const targetingModeEnum = z.enum(['include', 'exclude', 'off']);
export const weekdayEnum = z.enum([
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday'
]);

const idArrayOrMap = z.union([
  z.array(z.number().int()),
  z.record(z.string(), z.number().int())
]);

export const biddingSchema = z.object({
  strategy: biddingStrategyEnum.default('manualBidding'),
  price: z.number().positive()
});

export const limitsSchema = z.discriminatedUnion('limitType', [
  z.object({
    limitType: z.literal('budget'),
    dailyLimit: z.number().positive().optional(),
    overallLimit: z.number().positive().optional(),
    splitDailyLimitEvenly: z.boolean().nullable().optional()
  }),
  z.object({
    limitType: z.literal('clicks'),
    dailyLimit: z.number().int().positive().nullable().optional(),
    overallLimit: z.number().int().positive().nullable().optional(),
    splitDailyLimitEvenly: z.boolean().nullable().optional()
  }),
  z.object({
    limitType: z.literal('unlimited')
  })
]);

const daypartingRangeSchema = z
  .object({
    startHour: z.number().int().min(0).max(23),
    endHour: z.number().int().min(1).max(24)
  })
  .refine((r) => r.startHour < r.endHour, {
    message: 'startHour must be strictly less than endHour'
  });

const daypartingDaySchema = z.object({
  day: weekdayEnum,
  ranges: z.array(daypartingRangeSchema).max(24)
});

export const scheduleInputSchema = z.object({
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
  dayparting: z.array(daypartingDaySchema).max(7).optional()
});

const conversionStageSchema = z.object({
  targetId: z.number().int().positive(),
  deduplicateConversions: z.boolean().nullable(),
  conversionValue: z.number().positive().max(2147483647).optional()
});

export const conversionTrackingSchema = z.object({
  type: z.enum(['gtm', 'sensors']),
  buyStage: conversionStageSchema.nullable(),
  decisionStage: conversionStageSchema.nullable(),
  interestStage: conversionStageSchema.nullable()
});

export const geoTargetingSchema = z.object({
  countries: idArrayOrMap,
  regions: z
    .object({
      mode: targetingModeEnum,
      value: idArrayOrMap
    })
    .nullable()
    .optional()
});

const modeValueTargetingSchema = z.object({
  mode: targetingModeEnum,
  value: idArrayOrMap
});

export const createCampaignSchema = z
  .object({
    name: z.string().min(1).max(200),
    showName: z.string().min(1).max(25).nullable().optional(),
    type: campaignTypeEnum,
    isAutoLaunchAdsAfterApproval: z.boolean(),
    bidding: biddingSchema,
    sourcesOptimization: z.boolean(),
    schedule: scheduleInputSchema.nullable().optional(),
    keyword: z.string().min(1).max(300).nullable().optional(),
    limits: limitsSchema.nullable().optional(),
    searchFeedProviderId: z.number().int().positive().nullable().optional(),
    conversionTracking: conversionTrackingSchema.nullable().optional(),
    trackingLink: z.string().nullable().optional(),
    geoTargeting: geoTargetingSchema.nullable().optional(),
    browserTargeting: modeValueTargetingSchema.nullable().optional(),
    operatingSystemTargeting: modeValueTargetingSchema.nullable().optional(),
    languageTargeting: modeValueTargetingSchema.nullable().optional()
  })
  .superRefine((data, ctx) => {
    if (data.type === 'search_feed' && !data.searchFeedProviderId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['searchFeedProviderId'],
        message: 'searchFeedProviderId is required for search_feed campaigns'
      });
    }
    if (data.type !== 'search_feed' && data.keyword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['keyword'],
        message: 'keyword is only supported for search_feed campaigns'
      });
    }
    if (
      data.type === 'push' &&
      data.limits &&
      'splitDailyLimitEvenly' in data.limits &&
      data.limits.splitDailyLimitEvenly
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['limits', 'splitDailyLimitEvenly'],
        message: 'splitDailyLimitEvenly is not available for push campaigns'
      });
    }
  });

export const updateCampaignSchema = z
  .object({
    name: z.string().min(1).max(200).nullable().optional(),
    isAutoLaunchAdsAfterApproval: z.boolean().nullable().optional(),
    bidding: biddingSchema.nullable().optional(),
    schedule: scheduleInputSchema.nullable().optional(),
    keyword: z.string().min(1).max(300).nullable().optional(),
    limits: limitsSchema.nullable().optional(),
    searchFeedProviderId: z.number().int().positive().nullable().optional(),
    conversionTracking: conversionTrackingSchema.nullable().optional(),
    trackingLink: z.string().nullable().optional(),
    geoTargeting: geoTargetingSchema.nullable().optional(),
    browserTargeting: modeValueTargetingSchema.nullable().optional(),
    operatingSystemTargeting: modeValueTargetingSchema.nullable().optional(),
    languageTargeting: modeValueTargetingSchema.nullable().optional()
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field must be provided for campaign update'
  });

export const changeCampaignStatusSchema = z
  .object({
    status: z.enum(['active', 'paused'])
  })
  .strict();

export const listCampaignsQuerySchema = z
  .object({
    clientId: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().min(0).optional(),
    offset: z.coerce.number().int().min(0).optional(),
    filters: z
      .object({
        search: z.string().optional(),
        statuses: z.union([z.string(), z.array(z.string())]).optional(),
        campaignTypes: z.union([campaignTypeEnum, z.array(campaignTypeEnum)]).optional(),
        fields: z
          .union([z.string(), z.array(z.string())])
          .transform((v) => (Array.isArray(v) ? v : [v]))
          .refine((arr) => arr.length >= 1, { message: 'At least one field must be specified' })
      })
      .optional()
  })
  .strict();

export const campaignStatsQuerySchema = z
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
        })
      })
      .optional()
  })
  .strict();
