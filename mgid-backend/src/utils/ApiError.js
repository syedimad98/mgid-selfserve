/**
 * Standardized application error carrying HTTP status, machine code, and optional details.
 */
export class ApiError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} message
   * @param {string} [code]
   * @param {Record<string, unknown> | unknown} [details]
   */
  constructor(statusCode, message, code = 'INTERNAL_ERROR', details = {}) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
