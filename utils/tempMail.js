// @ts-check
const { request } = require('@playwright/test');

/**
 * Disposable e-mail inbox used to receive the signup OTP automatically,
 * so the flow needs no manual step.
 *
 * It talks to the free mail.tm REST API (https://docs.mail.tm).
 * mail.gw runs the same API, so it is tried if mail.tm is unavailable.
 */
const PROVIDERS = ['https://api.mail.tm', 'https://api.mail.gw'];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function randomString(length, alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789') {
  let out = '';
  for (let i = 0; i < length; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

/** The API returns plain arrays for Accept: application/json and Hydra collections otherwise. */
function asList(body) {
  return Array.isArray(body) ? body : body['hydra:member'] || [];
}

async function getActiveDomain(api) {
  const res = await api.get('/domains');
  if (!res.ok()) throw new Error(`GET /domains returned ${res.status()}`);
  const domain = asList(await res.json()).find((d) => d.isActive && !d.isPrivate);
  if (!domain) throw new Error('no active public domain available');
  return domain.domain;
}

async function getToken(api, address, password) {
  // A freshly created account can need a moment before it accepts logins.
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await api.post('/token', { data: { address, password } });
    if (res.ok()) return (await res.json()).token;
    await sleep(1000 * attempt);
  }
  throw new Error(`could not log in to the new inbox ${address}`);
}

/** Pulls a 6-digit code out of an e-mail, preferring digits that follow "otp"/"code". */
function findOtp(text) {
  const near = /(?:otp|code)\D{0,80}?(\d{6})(?!\d)/i.exec(text);
  if (near) return near[1];
  const any = /(?<!\d)(\d{6})(?!\d)/.exec(text);
  return any ? any[1] : null;
}

class TempMailbox {
  /**
   * @param {import('@playwright/test').APIRequestContext} api
   * @param {string} provider
   * @param {string} address
   * @param {string} token
   */
  constructor(api, provider, address, token) {
    this.api = api;
    this.provider = provider;
    this.address = address;
    this.token = token;
  }

  /** Creates a brand-new inbox and logs in to it. */
  static async create(prefix = 'tapqa') {
    const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
    const errors = [];

    for (const provider of PROVIDERS) {
      const api = await request.newContext({
        baseURL: provider,
        extraHTTPHeaders: { Accept: 'application/json' },
        proxy: proxy ? { server: proxy } : undefined,
        timeout: 30 * 1000,
      });
      try {
        const domain = await getActiveDomain(api);
        // No dots: mail.tm strips them from the local part, which breaks the /token login.
        const requested = `${prefix}${Date.now().toString(36)}${randomString(4)}@${domain}`;
        // Letters and digits only: keeps the account password simple for the /token call.
        const password = randomString(20, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789');

        const created = await api.post('/accounts', { data: { address: requested, password } });
        if (!created.ok()) throw new Error(`POST /accounts returned ${created.status()}: ${await created.text()}`);
        // Always use the address exactly as the provider stored it.
        const address = (await created.json()).address || requested;

        const token = await getToken(api, address, password);
        return new TempMailbox(api, provider, address, token);
      } catch (error) {
        errors.push(`${provider} -> ${error.message}`);
        await api.dispose();
      }
    }
    throw new Error(`Could not create a temporary inbox:\n${errors.join('\n')}`);
  }

  authHeader() {
    return { Authorization: `Bearer ${this.token}` };
  }

  /** Lists messages in the inbox, newest first. */
  async listMessages() {
    const res = await this.api.get('/messages', { headers: this.authHeader() });
    if (!res.ok()) return [];
    return asList(await res.json());
  }

  /** Reads the full text of one message (plain text + HTML stripped of tags). */
  async readMessage(id) {
    const res = await this.api.get(`/messages/${id}`, { headers: this.authHeader() });
    if (!res.ok()) return '';
    const message = await res.json();
    const html = (message.html || []).join(' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
    return `${message.text || ''} ${html}`;
  }

  /**
   * Polls the inbox until an OTP e-mail arrives and returns the code.
   * Message ids in `ignoreIds` are skipped (used after "Resend Code").
   */
  async waitForOtp({ timeoutMs = 90 * 1000, pollIntervalMs = 3000, ignoreIds = [] } = {}) {
    const startedAt = Date.now();
    while (Date.now() - startedAt < timeoutMs) {
      for (const message of await this.listMessages()) {
        if (ignoreIds.includes(message.id)) continue;
        const otp = findOtp(`${message.subject} ${message.intro}`) || findOtp(await this.readMessage(message.id));
        if (otp) {
          return {
            id: message.id,
            otp,
            subject: message.subject,
            from: message.from && message.from.address,
            waitedMs: Date.now() - startedAt,
          };
        }
      }
      await sleep(pollIntervalMs);
    }
    throw new Error(`No OTP e-mail reached ${this.address} within ${timeoutMs / 1000}s`);
  }

  async dispose() {
    await this.api.dispose();
  }
}

module.exports = { TempMailbox, findOtp };
