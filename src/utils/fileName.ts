import type { PaymentRequestData } from '../types/paymentRequest';
import { documentAdapter } from './storage';

/** 檔名規則：文件類型_對象_案名_日期，空的部分省略；每段去掉不能用在檔名的字元。 */
export function fileName(...parts: Array<string | null | undefined>): string {
  return parts
    .map((part) =>
      String(part ?? '')
        .replace(/\s+/g, ' ')
        .replace(/[\\/:*?"<>|]+/g, '-')
        .trim()
        .slice(0, 40),
    )
    .filter(Boolean)
    .join('_');
}

/** 同一份文件的 PDF 與 Excel 共用這個主檔名，例：請款單_某某公司_年會活動攝影_2026-12-04 */
export function documentFileName(data: PaymentRequestData): string {
  return fileName(
    documentAdapter.noun,
    documentAdapter.counterpartyOf(data),
    data.projectName.trim() || (data.title.trim() === '請款單' ? '' : data.title),
    documentAdapter.dateOf(data),
  );
}
