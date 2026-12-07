'use strict';

const VERSION = '1.0.0';

/** The API said no, or could not be reached. `code` is the API's "status", e.g. insufficient_balance. */
class SautiProError extends Error {
  constructor(message, { httpStatus = 0, code = null, response = {} } = {}) {
    super(message);
    this.name = 'SautiProError';
    this.httpStatus = httpStatus;
    this.code = code;
    this.response = response;
    this.retryAfter = response.retry_after != null ? Number(response.retry_after) : null;
  }
}

class SautiPro {
  /**
   * @param {string} apiKey  From Developers > API keys
   * @param {{ baseUrl?: string, timeout?: number }} [options]
   */
  constructor(apiKey, options = {}) {
    if (!apiKey) throw new Error('SautiPro: an API key is required');
    this.apiKey = apiKey;
    this.baseUrl = (options.baseUrl || 'https://api.sautipro.co.ke').replace(/\/+$/, '');
    this.timeout = options.timeout || 30000;

    this.otp = {
      send: (to, opts = {}) => this.post('/api/otp/send', { to, ...opts }),
      verify: (otpIdOrPhone, code) => this.post('/api/otp/verify', { [/^otp/i.test(otpIdOrPhone) ? 'otp_id' : 'to']: otpIdOrPhone, code }),
      /** true or false instead of throwing for a wrong, expired or used code */
      check: async (otpIdOrPhone, code) => {
        try {
          return Boolean((await this.otp.verify(otpIdOrPhone, code)).verified);
        } catch (e) {
          if (e instanceof SautiProError && typeof e.code === 'string' && e.code.startsWith('otp_')) return false;
          throw e;
        }
      },
    };
    this.scheduled = {
      list: (query = {}) => this.get('/api/scheduled/list', query),
      cancel: (id) => this.post(`/api/scheduled/cancel/${encodeURIComponent(id)}`),
    };
    this.account = {
      balance: () => this.get('/api/account/balance'),
      details: () => this.get('/api/account/details'),
    };
  }

  /** Options: sender_id, send_at (ISO date, up to 90 days ahead), dry_run */
  sms(to, message, opts = {}) {
    return this.post('/api/sms/send', { to, message, ...opts });
  }

  /** Options: send_at, dry_run. Messages are queued and paced to keep the number safe. */
  whatsapp(sessionId, to, message, opts = {}) {
    return this.post('/api/whatsapp/send', { session_id: sessionId, to, message, ...opts });
  }

  /** type: image, video, audio or document. Options: caption, filename */
  whatsappMedia(sessionId, to, type, url, opts = {}) {
    return this.post('/api/whatsapp/send-media', { session_id: sessionId, to, type, url, ...opts });
  }

  /** WhatsApp first, SMS if WhatsApp can't. Options: sender_id, whatsapp_session_id */
  notify(to, message, opts = {}) {
    return this.post('/api/notifications/send', { to, message, ...opts });
  }

  get(path, query = {}) {
    const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])).toString();
    return this.request('GET', path + (qs ? `?${qs}` : ''));
  }

  post(path, body = {}) {
    return this.request('POST', path, body);
  }

  async request(method, path, body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);
    let res;
    try {
      res = await fetch(`${this.baseUrl}/${path.replace(/^\/+/, '')}`, {
        method,
        headers: {
          'X-API-Key': this.apiKey,
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'User-Agent': `sautipro-node/${VERSION}`,
        },
        body: body !== undefined && method !== 'GET' ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (e) {
      throw new SautiProError(`Could not reach Sauti Pro: ${e.message}`);
    } finally {
      clearTimeout(timer);
    }

    let json;
    try {
      json = await res.json();
    } catch {
      throw new SautiProError(`Unexpected response (HTTP ${res.status})`, { httpStatus: res.status });
    }
    if (!res.ok || json.success === false) {
      const msg = json.error || json.message || `Request failed (HTTP ${res.status})`;
      throw new SautiProError(typeof msg === 'string' ? msg : JSON.stringify(msg), { httpStatus: res.status, code: json.status || null, response: json });
    }
    return json;
  }
}

module.exports = SautiPro;
module.exports.SautiPro = SautiPro;
module.exports.SautiProError = SautiProError;
module.exports.default = SautiPro;
