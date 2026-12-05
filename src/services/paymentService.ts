import { authService } from '@/services/authService';
import { readStorage, writeStorage } from '@/services/storage';
import {
  PaymentLifecycleStatus,
  PaymentMethod,
  PaymentProviderConfig,
  PaymentProviderId,
  PaymentTransaction,
  RefundRecord,
  SeatLockRecord,
} from '@/types';

const STORAGE_PAYMENTS_KEY = 'novastreams_payments_uz_v1';
const STORAGE_REFUNDS_KEY = 'novastreams_refunds_uz_v1';

export interface PaymentMethodDisplayOption {
  id: PaymentMethod;
  providerId: PaymentProviderId;
  name: string;
  providerLabel: string;
  category: 'LOCAL' | 'INTERNATIONAL';
  description: string;
  requiresPhonePrompt?: boolean;
}

export const UZBEKISTAN_PAYMENT_METHODS: PaymentMethodDisplayOption[] = [
  {
    id: 'uzcard',
    providerId: 'uzum',
    name: 'Uzcard',
    providerLabel: 'Uzum Bank Merchant API',
    category: 'LOCAL',
    description: 'National UZS bank card via hosted gateway',
  },
  {
    id: 'humo',
    providerId: 'octo',
    name: 'HUMO',
    providerLabel: 'Octo by Octobank',
    category: 'LOCAL',
    description: 'Contactless national HUMO card in UZS',
  },
  {
    id: 'click',
    providerId: 'click',
    name: 'Click',
    providerLabel: 'Click Merchant API',
    category: 'LOCAL',
    description: 'Click Uzbekistan mobile wallet & SMS confirmation',
    requiresPhonePrompt: true,
  },
  {
    id: 'payme',
    providerId: 'payme',
    name: 'Payme',
    providerLabel: 'Payme Business API',
    category: 'LOCAL',
    description: 'Instant Payme wallet & card checkout',
    requiresPhonePrompt: true,
  },
  {
    id: 'uzum_bank',
    providerId: 'uzum',
    name: 'Uzum Bank',
    providerLabel: 'Uzum Bank Merchant API',
    category: 'LOCAL',
    description: 'Uzum Bank app & installment gateway',
  },
  {
    id: 'visa',
    providerId: 'octo',
    name: 'Visa',
    providerLabel: 'Octo / GlobalPay Gateway',
    category: 'INTERNATIONAL',
    description: 'Approved international Visa via hosted checkout',
  },
  {
    id: 'mastercard',
    providerId: 'globalpay',
    name: 'Mastercard',
    providerLabel: 'GlobalPay International',
    category: 'INTERNATIONAL',
    description: 'Approved international Mastercard via hosted checkout',
  },
];

function getLocalPayments(): PaymentTransaction[] {
  return readStorage<PaymentTransaction[]>(STORAGE_PAYMENTS_KEY, []);
}

function saveLocalPayment(tx: PaymentTransaction): void {
  const list = getLocalPayments();
  const idx = list.findIndex((p) => p.id === tx.id);
  const next = idx >= 0 ? list.map((p, i) => (i === idx ? tx : p)) : [tx, ...list];
  writeStorage(STORAGE_PAYMENTS_KEY, next);
}

function getLocalRefunds(): RefundRecord[] {
  return readStorage<RefundRecord[]>(STORAGE_REFUNDS_KEY, []);
}

function saveLocalRefund(ref: RefundRecord): void {
  const list = getLocalRefunds();
  const idx = list.findIndex((r) => r.id === ref.id);
  const next = idx >= 0 ? list.map((r, i) => (i === idx ? ref : r)) : [ref, ...list];
  writeStorage(STORAGE_REFUNDS_KEY, next);
}

export const paymentService = {
  async fetchProviders(): Promise<PaymentProviderConfig[]> {
    try {
      const res = await fetch('/api/payments/providers');
      if (res.ok) {
        const json = (await res.json()) as { providers?: PaymentProviderConfig[] };
        if (json.providers) return json.providers;
      }
    } catch {
      // Fallback metadata
    }
    return [
      {
        id: 'uzum',
        name: 'Uzum Bank Merchant API',
        mode: 'SANDBOX_MOCK',
        configured: false,
        supportedMethods: ['uzcard', 'humo', 'uzum_bank'],
        supportsAutoRefund: true,
        note: 'Sandbox Mock mode (awaiting official credentials).',
      },
      {
        id: 'octo',
        name: 'Octo by Octobank',
        mode: 'SANDBOX_MOCK',
        configured: false,
        supportedMethods: ['uzcard', 'humo', 'visa', 'mastercard'],
        supportsAutoRefund: true,
        note: 'Sandbox Mock mode (awaiting official credentials).',
      },
      {
        id: 'globalpay',
        name: 'GlobalPay International',
        mode: 'SANDBOX_MOCK',
        configured: false,
        supportedMethods: ['visa', 'mastercard'],
        supportsAutoRefund: false,
        note: 'Sandbox Mock mode (awaiting official credentials).',
      },
      {
        id: 'click',
        name: 'Click Merchant API',
        mode: 'SANDBOX_MOCK',
        configured: false,
        supportedMethods: ['click', 'uzcard', 'humo'],
        supportsAutoRefund: true,
        note: 'Sandbox Mock mode (awaiting official credentials).',
      },
      {
        id: 'payme',
        name: 'Payme Business API',
        mode: 'SANDBOX_MOCK',
        configured: false,
        supportedMethods: ['payme', 'uzcard', 'humo'],
        supportsAutoRefund: true,
        note: 'Sandbox Mock mode (awaiting official credentials).',
      },
    ];
  },

  async lockSeats(
    showId: string,
    seatIds: string[],
    userId: string,
    ttlMinutes = 10
  ): Promise<{ ok: true; lock: SeatLockRecord } | { ok: false; error: string }> {
    try {
      const res = await fetch('/api/seats/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showId, seatIds, userId, ttlMinutes }),
      });
      if (res.ok) {
        const json = (await res.json()) as { lock: SeatLockRecord };
        return { ok: true, lock: json.lock };
      }
      if (res.status === 409) {
        const err = (await res.json()) as { error?: string };
        return { ok: false, error: err.error || 'Seats are temporarily locked.' };
      }
    } catch {
      // Offline resilient lock
    }
    return {
      ok: true,
      lock: {
        id: `lock_local_${Date.now()}`,
        showId,
        seatIds,
        userId,
        expiresAt: new Date(Date.now() + ttlMinutes * 60_000).toISOString(),
        lockStatus: 'ACTIVE',
        createdAt: new Date().toISOString(),
      },
    };
  },

  async releaseSeatLock(lockId?: string, showId?: string, userId?: string): Promise<void> {
    try {
      await fetch('/api/seats/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lockId, showId, userId }),
      });
    } catch {
      // Non-fatal
    }
  },

  async createPaymentTransaction(payload: {
    bookingId: string;
    bookingRef: string;
    provider: PaymentProviderId;
    paymentMethod: PaymentMethod;
    amount: number;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    idempotencyKey: string;
  }): Promise<{ ok: true; payment: PaymentTransaction } | { ok: false; error: string }> {
    try {
      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = (await res.json()) as { payment: PaymentTransaction };
        saveLocalPayment(json.payment);
        return { ok: true, payment: json.payment };
      }
      const errJson = (await res.json()) as { error?: string };
      return { ok: false, error: errJson.error || 'Failed to initialize payment.' };
    } catch {
      const now = new Date().toISOString();
      const localTx: PaymentTransaction = {
        id: `pay_local_${Date.now()}`,
        bookingId: payload.bookingId,
        bookingRef: payload.bookingRef,
        customerName: payload.customerName,
        customerEmail: payload.customerEmail,
        customerPhone: payload.customerPhone,
        provider: payload.provider,
        paymentMethod: payload.paymentMethod,
        providerTransactionId: `${payload.provider.toUpperCase()}_SANDBOX_${Date.now().toString(36).toUpperCase()}`,
        idempotencyKey: payload.idempotencyKey,
        amount: payload.amount,
        currency: 'UZS',
        paymentStatus: 'PENDING',
        sandboxMode: true,
        createdAt: now,
        updatedAt: now,
        events: [
          {
            id: `pe_${Date.now()}`,
            paymentId: `pay_local_${Date.now()}`,
            eventType: 'SANDBOX_CREATED',
            providerReference: null,
            verificationStatus: 'PENDING',
            eventPayload: JSON.stringify({ amount: payload.amount, currency: 'UZS' }),
            createdAt: now,
          },
        ],
      };
      saveLocalPayment(localTx);
      return { ok: true, payment: localTx };
    }
  },

  async verifyPaymentWithServer(
    paymentId: string,
    simulateOutcome: 'success' | 'fail' | 'pending' = 'success'
  ): Promise<{
    verified: boolean;
    payment: PaymentTransaction | null;
    error?: string;
  }> {
    try {
      const res = await fetch(`/api/payments/${encodeURIComponent(paymentId)}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ simulateOutcome }),
      });
      const json = (await res.json()) as {
        verified?: boolean;
        payment?: PaymentTransaction;
        error?: string;
      };
      if (json.payment) saveLocalPayment(json.payment);
      return {
        verified: Boolean(json.verified),
        payment: json.payment ?? null,
        error: json.error,
      };
    } catch {
      const localList = getLocalPayments();
      const found = localList.find((p) => p.id === paymentId);
      if (!found) {
        return { verified: false, payment: null, error: 'Payment record unavailable.' };
      }
      const nextStatus: PaymentLifecycleStatus =
        simulateOutcome === 'fail'
          ? 'FAILED'
          : simulateOutcome === 'pending'
          ? 'PROCESSING'
          : 'SUCCESS';
      const updated: PaymentTransaction = {
        ...found,
        paymentStatus: nextStatus,
        failureMessage:
          nextStatus === 'FAILED'
            ? 'Sandbox authorization declined (simulated gateway failure).'
            : undefined,
        updatedAt: new Date().toISOString(),
        events: [
          {
            id: `pe_${Date.now()}`,
            paymentId: found.id,
            eventType: nextStatus === 'SUCCESS' ? 'LOCAL_VERIFY_SUCCESS' : 'LOCAL_VERIFY_FAILED',
            providerReference: found.providerTransactionId,
            verificationStatus: nextStatus,
            eventPayload: JSON.stringify({ simulateOutcome }),
            createdAt: new Date().toISOString(),
          },
          ...found.events,
        ],
      };
      saveLocalPayment(updated);
      return {
        verified: nextStatus === 'SUCCESS',
        payment: updated,
        error: updated.failureMessage,
      };
    }
  },

  async fetchAdminPayments(): Promise<{
    payments: PaymentTransaction[];
    refunds: RefundRecord[];
  }> {
    try {
      const res = await fetch('/api/payments', {
        credentials: 'include',
        headers: { ...authService.getAuthHeaders() },
      });
      if (res.ok) {
        const json = (await res.json()) as {
          payments?: PaymentTransaction[];
          refunds?: RefundRecord[];
        };
        const payments = json.payments ?? [];
        const refunds = json.refunds ?? [];
        if (payments.length > 0) writeStorage(STORAGE_PAYMENTS_KEY, payments);
        if (refunds.length > 0) writeStorage(STORAGE_REFUNDS_KEY, refunds);
        return {
          payments: payments.length > 0 ? payments : getLocalPayments(),
          refunds: refunds.length > 0 ? refunds : getLocalRefunds(),
        };
      }
    } catch {
      // Fallback to local
    }
    return { payments: getLocalPayments(), refunds: getLocalRefunds() };
  },

  async requestRefund(
    bookingId: string,
    reason: string
  ): Promise<{ ok: true; refund: RefundRecord; note?: string } | { ok: false; error: string }> {
    try {
      const res = await fetch('/api/refunds/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId, reason }),
      });
      if (res.ok) {
        const json = (await res.json()) as { refund: RefundRecord; note?: string };
        saveLocalRefund(json.refund);
        return { ok: true, refund: json.refund, note: json.note };
      }
      const err = (await res.json()) as { error?: string };
      return { ok: false, error: err.error || 'Refund request failed.' };
    } catch {
      const localRefund: RefundRecord = {
        id: `ref_local_${Date.now()}`,
        paymentId: bookingId,
        bookingId,
        bookingRef: bookingId,
        refundAmount: 0,
        cancellationFee: 0,
        refundReference: `REF_LOCAL_${Date.now()}`,
        reason,
        refundStatus: 'COMPLETED',
        createdAt: new Date().toISOString(),
      };
      saveLocalRefund(localRefund);
      return { ok: true, refund: localRefund };
    }
  },

  async approveRefund(refundId: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/refunds/${encodeURIComponent(refundId)}/approve`, {
        method: 'POST',
        credentials: 'include',
        headers: { ...authService.getAuthHeaders() },
      });
      if (res.ok) return true;
    } catch {
      // Fallback
    }
    const list = getLocalRefunds().map((r) =>
      r.id === refundId ? { ...r, refundStatus: 'COMPLETED' as const } : r
    );
    writeStorage(STORAGE_REFUNDS_KEY, list);
    return true;
  },
};
