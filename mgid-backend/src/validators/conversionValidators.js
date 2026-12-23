import { z } from 'zod';

const urlConditionSchema = z.object({
  type: z.enum(['starts', 'contain', 'ends']),
  value: z.string().min(1).max(150)
});

export const createTargetSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('url'),
    name: z.string().min(1).max(100),
    description: z.string().max(150).nullable(),
    categoryId: z.number().int(),
    conditions: z.array(urlConditionSchema).length(1)
  }),
  z.object({
    type: z.literal('event'),
    name: z.string().min(1).max(100),
    description: z.string().max(150).nullable(),
    categoryId: z.number().int(),
    eventName: z.string().regex(/^[A-Za-z0-9-_]{1,100}$/)
  }),
  z.object({
    type: z.literal('postback'),
    name: z.string().min(1).max(100),
    description: z.string().max(150).nullable(),
    categoryId: z.number().int(),
    eventName: z.string().regex(/^[A-Za-z0-9-_]{1,100}$/)
  })
]);

export const listTargetsQuerySchema = z
  .object({
    clientId: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().min(0).optional(),
    offset: z.coerce.number().int().min(0).optional(),
    filters: z
      .object({
        types: z.union([z.enum(['url', 'event', 'postback']), z.array(z.enum(['url', 'event', 'postback']))]).optional()
      })
      .optional()
  })
  .strict();
