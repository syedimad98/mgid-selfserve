import { describe, it, expect } from 'vitest';
import { validateEnv } from '../src/config/env.js';

describe('Environment validation', () => {
  const validEnv = {
    PORT: '5003',
    NODE_ENV: 'test',
    FRONTEND_URL: 'http://localhost:5175',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/adbliss_mgid',
    JWT_SECRET: 'super-secret-jwt-key-123456',
    JWT_EXPIRES_IN: '7d',
    MGID_BASE_URL: 'https://api.mgid.com',
    MGID_API_TIMEOUT_MS: '30000',
    ENCRYPTION_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
  };

  it('validates a complete environment without global MGID credentials', () => {
    const parsed = validateEnv(validEnv);
    expect(parsed.PORT).toBe(5003);
    expect(parsed.MGID_BASE_URL).toBe('https://api.mgid.com');
  });

  it('rejects invalid ENCRYPTION_KEY', () => {
    expect(() => validateEnv({ ...validEnv, ENCRYPTION_KEY: 'too-short' })).toThrow(
      /ENCRYPTION_KEY/
    );
  });

  it('rejects short JWT_SECRET', () => {
    expect(() => validateEnv({ ...validEnv, JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });
});
