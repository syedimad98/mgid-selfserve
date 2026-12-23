import crypto from 'node:crypto';
import { env } from '../config/env.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const HEX_KEY_REGEX = /^[0-9a-fA-F]{64}$/;

function getKeyBuffer(hexKey = env.ENCRYPTION_KEY) {
  if (typeof hexKey !== 'string' || !HEX_KEY_REGEX.test(hexKey)) {
    throw new Error('ENCRYPTION_KEY must be a 64-character hexadecimal string (32 bytes)');
  }
  return Buffer.from(hexKey, 'hex');
}

/**
 * Encrypt a plaintext secret using AES-256-GCM.
 * Returns `<ivHex>:<authTagHex>:<cipherHex>`.
 * @param {string} plaintext
 * @param {string} [hexKey]
 * @returns {string}
 */
export function encryptSecret(plaintext, hexKey = env.ENCRYPTION_KEY) {
  if (typeof plaintext !== 'string' || plaintext.length === 0) {
    throw new Error('Plaintext secret must be a non-empty string');
  }
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, getKeyBuffer(hexKey), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypt a secret encrypted with encryptSecret.
 * Validates IV (12 bytes) and auth tag (16 bytes) lengths.
 * @param {string} payload
 * @param {string} [hexKey]
 * @returns {string}
 */
export function decryptSecret(payload, hexKey = env.ENCRYPTION_KEY) {
  const parts = String(payload).split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted secret format');
  }
  const [ivHex, authTagHex, cipherHex] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const ciphertext = Buffer.from(cipherHex, 'hex');

  if (iv.length !== IV_LENGTH) {
    throw new Error(`Invalid IV length: expected ${IV_LENGTH} bytes`);
  }
  if (authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error(`Invalid auth tag length: expected ${AUTH_TAG_LENGTH} bytes`);
  }

  const decipher = crypto.createDecipheriv(ALGORITHM, getKeyBuffer(hexKey), iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}
