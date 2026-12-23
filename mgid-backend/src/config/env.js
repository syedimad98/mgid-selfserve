import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5003),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  FRONTEND_URL: z.string().url().default('http://localhost:5175'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required').default('mongodb://127.0.0.1:27017/adbliss_mgid'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  MGID_BASE_URL: z.string().url().default('https://api.mgid.com'),
  MGID_API_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  AWS_REGION: z.string().optional().default(''),
  AWS_S3_BUCKET: z.string().optional().default(''),
  AWS_ACCESS_KEY_ID: z.string().optional().default(''),
  AWS_SECRET_ACCESS_KEY: z.string().optional().default(''),
  AWS_S3_PUBLIC_URL_BASE: z.string().optional().default(''),
  ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'ENCRYPTION_KEY must be a 64-character hex string (32 bytes)')
});

/**
 * Validate environment variables using Zod.
 * @param {Record<string, string | undefined>} rawEnv
 */
export function validateEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Environment validation failed: ${issues}`);
  }
  return parsed.data;
}

const isTest = process.env.NODE_ENV === 'test';

const defaultTestEnv = {
  ...process.env,
  JWT_SECRET: process.env.JWT_SECRET || 'test-jwt-secret-key-at-least-32-chars',
  ENCRYPTION_KEY:
    process.env.ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
};

export const env = validateEnv(isTest ? defaultTestEnv : process.env);
