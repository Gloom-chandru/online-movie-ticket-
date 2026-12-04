import { PaymentMethod } from '@/types';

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
  await new Promise((resolve) => setTimeout(resolve, 750));
  return {
    success: true,
    transactionId: `UZ_TXN_${Date.now().toString(36).toUpperCase()}`,
    method,
    note: `Simulated test payment of ${amount.toLocaleString()} UZS via ${method.toUpperCase()}.`,
  };
}
