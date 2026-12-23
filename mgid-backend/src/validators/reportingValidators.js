import { z } from 'zod';

export const REPORT_METRICS = [
  'adRequests',
  'impressions',
  'viewability',
  'clicks',
  'ctr',
  'spent',
  'cpm',
  'cpc',
  'cpcWithoutDataFee',
  'conversions',
  'conversionsInterest',
  'conversionsBuy',
  'conversionsDecision',
  'conversionsRateInterest',
  'conversionsRateBuy',
  'conversionsRateDecision',
  'conversionsCostInterest',
  'conversionsCostBuy',
  'conversionsCostDecision',
  'revenue',
  'profit',
  'roas',
  'epc',
  'vCpm',
  'vCtr',
  'etr',
  'actions',
  'engagement',
  'engagementTimeOnSite',
  'engagementVisits',
  'engagementCostPerVisit',
  'engagementLandingRate'
];

export const REPORT_DIMENSIONS = [
  'month',
  'week',
  'day',
  'hour',
  'campaignId',
  'campaignName',
  'campaignType',
  'teaserId',
  'country',
  'region',
  'os',
  'browser',
  'deviceType',
  'widgetId',
  'source'
];

export const customReportQuerySchema = z
  .object({
    clientId: z.coerce.number().int().positive().optional(),
    metrics: z
      .union([z.string(), z.array(z.string())])
      .transform((v) => (Array.isArray(v) ? v : v.split(',').map((s) => s.trim()).filter(Boolean)))
      .refine((arr) => arr.length > 0 && arr.every((m) => REPORT_METRICS.includes(m)), {
        message: 'metrics must be a non-empty list of valid MGID report metrics'
      }),
    dimensions: z
      .union([z.string(), z.array(z.string())])
      .transform((v) => (Array.isArray(v) ? v : v.split(',').map((s) => s.trim()).filter(Boolean)))
      .refine((arr) => arr.length > 0 && arr.every((d) => REPORT_DIMENSIONS.includes(d)), {
        message: 'dimensions must be a non-empty list of valid MGID report dimensions'
      }),
    limit: z.coerce.number().int().min(0).optional(),
    offset: z.coerce.number().int().min(0).optional(),
    filters: z.object({
      dateRange: z
        .object({
          dateFrom: z.string().min(1, 'filters.dateRange.dateFrom is required'),
          dateTo: z.string().min(1, 'filters.dateRange.dateTo is required')
        })
        .refine(
          (dr) => {
            const from = Date.parse(dr.dateFrom);
            const to = Date.parse(dr.dateTo);
            return !Number.isNaN(from) && !Number.isNaN(to) && from <= to;
          },
          { message: 'filters.dateRange.dateFrom must be a valid date <= dateTo' }
        ),
      campaigns: z.array(z.coerce.number().int()).optional(),
      campaignTypes: z.array(z.string()).optional(),
      teasers: z.array(z.coerce.number().int()).optional(),
      countries: z.array(z.coerce.number().int()).optional(),
      regions: z.array(z.coerce.number().int()).optional(),
      browsers: z.array(z.coerce.number().int()).optional(),
      deviceTypes: z.array(z.string()).optional(),
      operatingSystems: z.array(z.coerce.number().int()).optional(),
      widgets: z.array(z.string()).optional(),
      sources: z.array(z.coerce.number().int()).optional()
    }),
    orders: z.record(z.string(), z.enum(['asc', 'desc'])).optional()
  })
  .strict();
