import { PaymentMethod } from '@/types';

/**
 * Payment Service Layer (Mock Razorpay-ready adapter)
 * ---------------------------------------------------
 * NOTE: Never collect or store raw card numbers on the client.
 * In production, replace `processMockPayment` with Razorpay Checkout SDK
 * backed by a signed server-side order from `/api/payments/create-order`.
 */

export interface PaymentResult {
  success: boolean;
  transactionId: string;
  method: PaymentMethod;
  note: string;
}

export async function processMockPayment(
  amount: number,
  method: PaymentMethod
): Promise<PaymentResult> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return {
    success: true,
    transactionId: `MOCK_TXN_${Date.now().toString(36).toUpperCase()}`,
    method,
    note: `Simulated test payment of ₹${amount} via ${method.toUpperCase()} (no live charge).`,
  };
}
