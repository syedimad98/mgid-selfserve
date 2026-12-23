import { describe, it, expect } from 'vitest';
import { encryptSecret, decryptSecret } from '../src/utils/crypto.js';

describe('Credential encryption and decryption', () => {
  const key = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  it('encrypts and decrypts an MGID API token round-trip', () => {
    const token = 'mgid_live_secret_token_987654321';
    const encrypted = encryptSecret(token, key);
    expect(encrypted).not.toContain(token);
    expect(encrypted.split(':')).toHaveLength(3);
    expect(decryptSecret(encrypted, key)).toBe(token);
  });

  it('throws on tampered ciphertext', () => {
    const encrypted = encryptSecret('secret-token', key);
    const parts = encrypted.split(':');
    parts[2] = '00'.repeat(parts[2].length / 2);
    expect(() => decryptSecret(parts.join(':'), key)).toThrow();
  });
});
