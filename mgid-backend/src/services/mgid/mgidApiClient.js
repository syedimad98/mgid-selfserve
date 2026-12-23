import axios from 'axios';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { logger, redactSensitive } from '../../utils/logger.js';

const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

/**
 * Serialize query parameters using MGID bracket notation (deepObject).
 * Example: { filters: { fields: ['name', 'status'] }, limit: 20 }
 * -> "limit=20&filters%5Bfields%5D%5B%5D=name&filters%5Bfields%5D%5B%5D=status"
 * @param {Record<string, unknown>} params
 * @returns {string}
 */
export function serializeMgidParams(params = {}) {
  const parts = [];

  function append(key, value) {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null) {
          parts.push(`${encodeURIComponent(key)}[]=${encodeURIComponent(String(item))}`);
        }
      }
    } else if (typeof value === 'object') {
      for (const [subKey, subVal] of Object.entries(value)) {
        append(`${key}[${subKey}]`, subVal);
      }
    } else {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }

  for (const [k, v] of Object.entries(params)) {
    append(k, v);
  }

  return parts.join('&');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function parseRetryAfterMs(retryAfter) {
  if (retryAfter === undefined || retryAfter === null) return null;
  const raw = String(retryAfter).trim();
  if (!raw) return null;

  const seconds = Number(raw);
  if (!Number.isNaN(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, 60000);
  }

  const targetTime = Date.parse(raw);
  if (!Number.isNaN(targetTime)) {
    const diffMs = Math.max(0, targetTime - Date.now());
    return Math.min(diffMs, 60000);
  }

  return null;
}

function getRetryDelayMs(error, attempt) {
  const retryAfterMs = parseRetryAfterMs(error?.response?.headers?.['retry-after']);
  if (retryAfterMs !== null) {
    return retryAfterMs;
  }
  return Math.min(500 * 2 ** attempt, 8000);
}

const SAFE_STATUS_MESSAGES = {
  400: 'Invalid request parameters sent to MGID API',
  401: 'MGID API authentication failed',
  403: 'Access denied by MGID API',
  404: 'Requested MGID resource was not found',
  409: 'MGID resource conflict',
  422: 'MGID validation failed',
  429: 'MGID API rate limit exceeded',
  500: 'MGID API internal error',
  502: 'Failed to communicate with MGID API',
  503: 'MGID API service temporarily unavailable',
  504: 'MGID API request timed out'
};

/**
 * Normalize an Axios error from MGID into an ApiError without leaking credentials or raw upstream messages.
 * @param {unknown} error
 * @returns {ApiError}
 */
export function normalizeMgidError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  if (error?.response) {
    const { status, data } = error.response;
    const mgidErr = data?.error || {};
    const code = typeof mgidErr.code === 'string' && /^[A-Z0-9_]+$/.test(mgidErr.code)
      ? mgidErr.code
      : `MGID_HTTP_${status}`;
    if (status === 422) {
      logger.warn('MGID 422 validation diagnostic', {
        code,
        upstreamMessage: mgidErr.message ?? null,
        upstreamDetails: mgidErr.details ?? {}
      });
    }
    const message = SAFE_STATUS_MESSAGES[status] || 'MGID API request failed';
    return new ApiError(status, message, code, {});
  }

  if (error?.code === 'ECONNABORTED') {
    return new ApiError(504, SAFE_STATUS_MESSAGES[504], 'MGID_TIMEOUT', {});
  }

  return new ApiError(502, SAFE_STATUS_MESSAGES[502], 'MGID_NETWORK_ERROR', {});
}

export class MgidApiClient {
  /**
   * @param {{ baseURL?: string, timeoutMs?: number, maxRetries?: number, httpClient?: import('axios').AxiosInstance }} [options]
   */
  constructor(options = {}) {
    this.baseURL = options.baseURL || env.MGID_BASE_URL;
    this.timeoutMs = options.timeoutMs || env.MGID_API_TIMEOUT_MS;
    this.maxRetries = options.maxRetries ?? 2;
    this.http =
      options.httpClient ||
      axios.create({
        baseURL: this.baseURL,
        timeout: this.timeoutMs,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        paramsSerializer: {
          serialize: serializeMgidParams
        }
      });
  }

  /**
   * Execute a request against the MGID Ads API v2.0.
   * Only idempotent GET requests are retried on 429/502/503/504 or network errors.
   * @param {{ method: string, url: string, token?: string, params?: Record<string, unknown>, data?: unknown }} config
   */
  async request({ method, url, token, params, data }) {
    const upperMethod = method.toUpperCase();
    const canRetry = upperMethod === 'GET';
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    let lastError;
    const maxAttempts = canRetry ? this.maxRetries + 1 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const response = await this.http.request({
          method: upperMethod,
          url,
          headers,
          params,
          data
        });
        return response.data;
      } catch (err) {
        lastError = err;
        const status = err?.response?.status;
        const isRetryable = canRetry && (!err?.response || RETRYABLE_STATUSES.has(status));

        if (!isRetryable || attempt === maxAttempts - 1) {
          logger.warn('MGID API request failed', {
            method: upperMethod,
            url,
            status: status || 'NETWORK_ERROR',
            attempt: attempt + 1
          });
          throw normalizeMgidError(err);
        }

        const delayMs = getRetryDelayMs(err, attempt);
        logger.info('Retrying MGID API request', {
          method: upperMethod,
          url,
          status: status || 'NETWORK_ERROR',
          attempt: attempt + 1,
          delayMs
        });
        await sleep(delayMs);
      }
    }

    throw normalizeMgidError(lastError);
  }

  get(url, { token, params } = {}) {
    return this.request({ method: 'GET', url, token, params });
  }

  post(url, { token, params, data } = {}) {
    return this.request({ method: 'POST', url, token, params, data });
  }

  put(url, { token, params, data } = {}) {
    return this.request({ method: 'PUT', url, token, params, data });
  }

  patch(url, { token, params, data } = {}) {
    return this.request({ method: 'PATCH', url, token, params, data });
  }

  delete(url, { token, params } = {}) {
    return this.request({ method: 'DELETE', url, token, params });
  }
}

export const mgidApiClient = new MgidApiClient();
