import crypto from 'node:crypto';

/**
 * Abstract PaymentProvider Contract — Uzbekistan Cinema Payment Ecosystem
 * -----------------------------------------------------------------------
 * Every gateway adapter implements createPayment, verifyPayment, handleWebhook,
 * getPaymentStatus, and refundPayment so the checkout UI and server controllers
 * remain decoupled from provider-specific protocols.
 */
export class PaymentProvider {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.supportedMethods = config.supportedMethods || [];
    this.supportsAutoRefund = Boolean(config.supportsAutoRefund);
    this.merchantId = config.merchantId || '';
    this.secretKey = config.secretKey || '';
    this.sandboxWebhookSecret =
      config.secretKey || process.env.SANDBOX_WEBHOOK_SECRET || 'novastreams-sandbox-hmac-key';
  }

  isConfigured() {
    return Boolean(this.merchantId && this.secretKey);
  }

  supportsMethod(method) {
    return this.supportedMethods.includes(method);
  }

  getPublicConfig() {
    const configured = this.isConfigured();
    return {
      id: this.id,
      name: this.name,
      mode: configured ? 'SANDBOX_CONFIGURED' : 'SANDBOX_MOCK',
      configured,
      supportedMethods: this.supportedMethods,
      supportsAutoRefund: this.supportsAutoRefund,
      note: configured
        ? `${this.name} sandbox credentials active.`
        : `${this.name} onboarding pending — running in clearly labelled Sandbox Mock mode.`,
    };
  }

  signPayload(payloadString) {
    return crypto
      .createHmac('sha256', this.sandboxWebhookSecret)
      .update(payloadString)
      .digest('hex');
  }

  verifySignature(payloadString, providedSignature) {
    if (!providedSignature || typeof providedSignature !== 'string') return false;
    const expected = this.signPayload(payloadString);
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(providedSignature, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  // eslint-disable-next-line no-unused-vars
  async createPayment(_params) {
    throw new Error(`createPayment() not implemented for ${this.id}`);
  }

  // eslint-disable-next-line no-unused-vars
  async verifyPayment(_tx, _expectedAmount) {
    throw new Error(`verifyPayment() not implemented for ${this.id}`);
  }

  // eslint-disable-next-line no-unused-vars
  async handleWebhook(_headers, _rawBody, _parsedBody) {
    throw new Error(`handleWebhook() not implemented for ${this.id}`);
  }

  // eslint-disable-next-line no-unused-vars
  async getPaymentStatus(_tx) {
    throw new Error(`getPaymentStatus() not implemented for ${this.id}`);
  }

  // eslint-disable-next-line no-unused-vars
  async refundPayment(_tx, _amount, _reason) {
    throw new Error(`refundPayment() not implemented for ${this.id}`);
  }
}

