import type {
  Currency,
  PaymentItem,
  PaymentRequestData,
  PaymentTotals,
} from '../types/paymentRequest';
import { clampNonNegative, roundMoney } from './currency';

/** 每一列先四捨五入到幣別最小單位，合計用進位後的數字相加，文件上的數字才會彼此對得起來。 */
export function calculateItemSubtotal(item: PaymentItem, currency: Currency): number {
  const quantity = clampNonNegative(item.quantity);
  const unitPrice = clampNonNegative(item.unitPrice);

  return roundMoney(quantity * unitPrice, currency);
}

export function calculateTotals(data: PaymentRequestData): PaymentTotals {
  const money = (amount: number) => roundMoney(amount, data.currency);
  const itemsSubtotal = money(
    data.items.reduce((sum, item) => sum + calculateItemSubtotal(item, data.currency), 0),
  );
  // 折扣最多折到 0 元，文件上的折扣與合計才對得起來。
  const discountAmount = Math.min(itemsSubtotal, money(clampNonNegative(data.discountAmount)));
  const taxableAmount = money(itemsSubtotal - discountAmount);
  const taxRate = clampNonNegative(data.taxRate);
  const taxAmount = money((taxableAmount * taxRate) / 100);
  const requestTotal = money(taxableAmount + taxAmount);
  const receivedAmount = money(clampNonNegative(data.receivedAmount));
  const remainingAmount = money(Math.max(0, requestTotal - receivedAmount));

  return {
    itemsSubtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    requestTotal,
    receivedAmount,
    remainingAmount,
  };
}
