import type { PaymentRequestData } from '../types/paymentRequest';
import { calculateTotals } from './calculation';
import { formatCurrency } from './currency';
import { addDays, getTodayString } from './date';
import { createDefaultPaymentRequestData } from './defaultPaymentRequest';
import { createId, createPersistence, type DocumentAdapter } from './documentStore';

// 請款單的文件清單設定（docs/casework-design.md §7）。共用邏輯在 documentStore.ts。
export const STORAGE_KEY = 'dong-tools:payment:v2';
export const LEGACY_STORAGE_KEY = 'simple-payment-request-generator.payment-request-data';

export type ToolDocument = PaymentRequestData;

/** 第一階段的單份草稿：補齊欄位，並沿用當時的舊資料規則。 */
function migrateLegacy(value: unknown): PaymentRequestData {
  const fallback = createDefaultPaymentRequestData();

  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid stored draft');
  }

  if ('title' in value && typeof value.title !== 'string') {
    throw new Error('Invalid stored draft title');
  }

  const data = value as Partial<PaymentRequestData>;
  const issuerCompany =
    data.issuerCompany ??
    (!data.issuerTaxId && !data.issuerEmail && !data.issuerPhone ? (data.issuerName ?? '') : '');

  return {
    ...fallback,
    ...data,
    issuerCompany,
    items:
      Array.isArray(data.items) && data.items.length > 0
        ? data.items.map((item) => ({ ...fallback.items[0], ...item }))
        : fallback.items,
    paymentInfo: {
      ...fallback.paymentInfo,
      ...data.paymentInfo,
    },
  };
}

export const documentAdapter: DocumentAdapter<PaymentRequestData> = {
  format: 'dong-tools-payment',
  storageKey: STORAGE_KEY,
  legacyStorageKey: LEGACY_STORAGE_KEY,
  noun: '請款單',
  counterpartyFallback: '未填客戶',
  ownParty: '請款方',
  createBlank: createDefaultPaymentRequestData,
  migrateLegacy,
  rules: {
    enums: {
      currency: ['TWD', 'USD', 'JPY', 'HKD', 'CNY'],
      'paymentInfo.method': ['bank_transfer', 'cash', 'check', 'paypal', 'other'],
    },
    images: ['issuerLogoImage'],
  },
  dateOf: (doc) => doc.issueDate,
  counterpartyOf: (doc) => doc.clientCompany.trim() || doc.clientName.trim(),
  amountOf: (doc) => formatCurrency(calculateTotals(doc).requestTotal, doc.currency),
  // 我方資料：請款方的名稱、聯絡資訊、Logo 與收款帳戶。
  carryOver: (from, blank) => ({
    ...blank,
    issuerName: from.issuerName,
    issuerCompany: from.issuerCompany,
    issuerTaxId: from.issuerTaxId,
    issuerEmail: from.issuerEmail,
    issuerPhone: from.issuerPhone,
    issuerAddress: from.issuerAddress,
    issuerWebsite: from.issuerWebsite,
    issuerLogoImage: from.issuerLogoImage,
    paymentInfo: { ...from.paymentInfo },
  }),
  prepareDuplicate: (doc) => ({
    ...doc,
    issueDate: getTodayString(),
    requestNumber: '',
    paidDate: '',
    items: doc.items.map((item) => ({ ...item, id: createId() })),
  }),
  payment: {
    paidDateOf: (doc) => doc.paidDate,
    withPaidDate: (doc, paidDate) => ({ ...doc, paidDate }),
    dueDateOf: (doc) => addDays(doc.issueDate, doc.dueDays),
  },
  sensitiveNotice: (docs) =>
    docs.some((doc) => doc.paymentInfo.accountNumber.trim())
      ? '備份檔會包含收款帳號，請存放在安全的位置，不要傳到公開的地方。'
      : '',
};

export const documentPersistence = createPersistence(documentAdapter);
