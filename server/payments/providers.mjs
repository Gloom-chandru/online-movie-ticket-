import { PaymentProvider } from './PaymentProvider.mjs';

/**
 * Shared sandbox/onboarding adapter logic.
 * Never activates production charges without official merchant credentials.
 */
class BaseUzbekistanAdapter extends PaymentProvider {
  async createPayment({ paymentId, bookingId, bookingRef, amount, paymentMethod, returnUrl }) {
    const providerTransactionId = `${this.id.toUpperCase()}_TX_${Date.now().toString(36).toUpperCase()}`;
    return {
      provider: this.id,
      providerTransactionId,
      paymentStatus: 'PENDING',
      sandboxMode: !this.isConfigured(),
      hostedCheckoutUrl: `${returnUrl || '/checkout'}?tx=${encodeURIComponent(paymentId)}&ref=${encodeURIComponent(bookingRef)}&provider=${this.id}&method=${encodeURIComponent(paymentMethod)}`,
      expiresInSeconds: 600,
      note: this.isConfigured()
        ? `${this.name} sandbox session initialized for ${amount.toLocaleString()} UZS.`
        : `Sandbox Mock session created via ${this.name} (${paymentMethod.toUpperCase()}) for ${bookingId}.`,
    };
  }

  async verifyPayment(tx, expectedAmount, simulateOutcome = 'success') {
    if (!tx) {
      return { verified: false, status: 'FAILED', reason: 'Transaction record not found.' };
    }
    if (Number(tx.amount) !== Number(expectedAmount)) {
      return {
        verified: false,
        status: 'FAILED',
        reason: `Amount mismatch: expected ${expectedAmount} UZS, found ${tx.amount} UZS.`,
      };
    }
    if (simulateOutcome === 'fail') {
      return {
        verified: false,
        status: 'FAILED',
        reason: `${this.name} sandbox declined authorization (simulated insufficient funds / card limit).`,
      };
    }
    if (simulateOutcome === 'pending') {
      return {
        verified: false,
        status: 'PROCESSING',
        reason: `${this.name} awaiting confirmation callback.`,
      };
    }
    return {
      verified: true,
      status: 'SUCCESS',
      providerReference: tx.providerTransactionId,
      reason: `${this.name} verified transaction ${tx.providerTransactionId} for ${expectedAmount.toLocaleString()} UZS.`,
    };
  }

  async handleWebhook(headers, rawBody, parsedBody) {
    const sig = headers['x-provider-signature'] || headers['x-signature'] || '';
    const signatureValid = this.verifySignature(rawBody, sig);
    if (!signatureValid) {
      return {
        accepted: false,
        statusCode: 401,
        error: `Invalid ${this.name} webhook signature.`,
      };
    }
    const status = String(parsedBody.status || 'SUCCESS').toUpperCase();
    return {
      accepted: true,
      statusCode: 200,
      paymentId: parsedBody.paymentId,
      providerTransactionId: parsedBody.providerTransactionId,
      amount: Number(parsedBody.amount || 0),
      status,
      reason: parsedBody.reason || null,
    };
  }

  async getPaymentStatus(tx) {
    return {
      paymentId: tx.id,
      provider: this.id,
      providerTransactionId: tx.providerTransactionId,
      status: tx.paymentStatus,
      amount: tx.amount,
      currency: tx.currency,
      checkedAt: new Date().toISOString(),
    };
  }

  async refundPayment(tx, refundAmount, reason) {
    if (!this.supportsAutoRefund) {
      return {
        accepted: false,
        requiresManualSettlement: true,
        refundStatus: 'REQUESTED',
        refundReference: `REF_${this.id.toUpperCase()}_${Date.now().toString(36).toUpperCase()}`,
        note: `${this.name} requires merchant portal settlement approval for refunds.`,
      };
    }
    return {
      accepted: true,
      requiresManualSettlement: false,
      refundStatus: 'COMPLETED',
      refundReference: `REF_${this.id.toUpperCase()}_${Date.now().toString(36).toUpperCase()}`,
      refundAmount,
      note: `${this.name} sandbox refunded ${refundAmount.toLocaleString()} UZS (${reason || 'Customer cancellation'}).`,
    };
  }
}

export class UzumPaymentProvider extends BaseUzbekistanAdapter {
  constructor() {
    super({
      id: 'uzum',
      name: 'Uzum Bank Merchant API',
      supportedMethods: ['uzcard', 'humo', 'uzum_bank'],
      supportsAutoRefund: true,
      merchantId: process.env.UZUM_MERCHANT_ID,
      secretKey: process.env.UZUM_SECRET_KEY,
    });
  }
}

export class OctoPaymentProvider extends BaseUzbekistanAdapter {
  constructor() {
    super({
      id: 'octo',
      name: 'Octo by Octobank',
      supportedMethods: ['uzcard', 'humo', 'visa', 'mastercard'],
      supportsAutoRefund: true,
      merchantId: process.env.OCTO_SHOP_ID,
      secretKey: process.env.OCTO_SECRET_KEY,
    });
  }
}

export class GlobalPayProvider extends BaseUzbekistanAdapter {
  constructor() {
    super({
      id: 'globalpay',
      name: 'GlobalPay International Gateway',
      supportedMethods: ['visa', 'mastercard'],
      supportsAutoRefund: false,
      merchantId: process.env.GLOBALPAY_MERCHANT_ID,
      secretKey: process.env.GLOBALPAY_SECRET_KEY,
    });
  }
}

export class ClickPaymentProvider extends BaseUzbekistanAdapter {
  constructor() {
    super({
      id: 'click',
      name: 'Click Merchant API',
      supportedMethods: ['click', 'uzcard', 'humo'],
      supportsAutoRefund: true,
      merchantId: process.env.CLICK_SERVICE_ID,
      secretKey: process.env.CLICK_SECRET_KEY,
    });
  }
}

export class PaymePaymentProvider extends BaseUzbekistanAdapter {
  constructor() {
    super({
      id: 'payme',
      name: 'Payme Business API',
      supportedMethods: ['payme', 'uzcard', 'humo'],
      supportsAutoRefund: true,
      merchantId: process.env.PAYME_MERCHANT_ID,
      secretKey: process.env.PAYME_SECRET_KEY,
    });
  }
}

export class MockSandboxPaymentProvider extends BaseUzbekistanAdapter {
  constructor() {
    super({
      id: 'sandbox_mock',
      name: 'NOVA Streams Sandbox Mock Gateway',
      supportedMethods: ['uzcard', 'humo', 'click', 'payme', 'uzum_bank', 'visa', 'mastercard'],
      supportsAutoRefund: true,
      merchantId: 'SANDBOX_DEMO',
      secretKey: '',
    });
  }
}

const PROVIDERS = {
  uzum: new UzumPaymentProvider(),
  octo: new OctoPaymentProvider(),
  globalpay: new GlobalPayProvider(),
  click: new ClickPaymentProvider(),
  payme: new PaymePaymentProvider(),
  sandbox_mock: new MockSandboxPaymentProvider(),
};

export function getProvider(providerId) {
  return PROVIDERS[providerId] || null;
}

export function listProviderConfigs() {
  return Object.values(PROVIDERS).map((p) => p.getPublicConfig());
}

