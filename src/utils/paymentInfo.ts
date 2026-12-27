import type { PaymentInfo } from '../types/paymentRequest';
import { defaultConfirmationInstruction } from './defaultPaymentRequest';

/**
 * 文件上要印的付款資訊。帳戶會沿用上一份請款單，付款方式改成現金時不該印出來；
 * 「匯款後回覆末五碼」的預設文字只在匯款（或自訂方式）時才有意義。
 */
export function printablePaymentInfo(info: PaymentInfo): PaymentInfo {
  const usesTransfer = info.method === 'bank_transfer' || info.method === 'other';
  const confirmationInstruction =
    !usesTransfer && info.confirmationInstruction.trim() === defaultConfirmationInstruction
      ? ''
      : info.confirmationInstruction;
  if (info.method !== 'cash') return { ...info, confirmationInstruction };
  return {
    ...info,
    confirmationInstruction,
    bankName: '',
    branchName: '',
    bankCode: '',
    accountNumber: '',
    accountName: '',
  };
}
