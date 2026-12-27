import type { CSSProperties } from 'react';
import type {
  PaymentInfo,
  PaymentRequestData,
  PaymentTotals,
} from '../types/paymentRequest';
import { calculateItemSubtotal } from '../utils/calculation';
import {
  clampNonNegative,
  formatCurrency,
  formatDeduction,
  formatUnitPrice,
} from '../utils/currency';
import { addDays, rocDate } from '../utils/date';
import { printablePaymentInfo } from '../utils/paymentInfo';
import { PreviewScaler } from './PreviewScaler';
import {
  formatPaymentItemCategory,
  formatPaymentItemName,
  getGroupedPaymentItems,
} from '../utils/items';

/* 文件標題寬度：中日韓字算 1、英數與符號算 0.6，CSS 依此縮小字級（global.css .doc-head h2）。 */
const titleUnits = (title: string) =>
  [...title].reduce((n, ch) => n + (/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(ch) ? 1 : 0.6), 0);
const titleClass = (title: string) => {
  const units = titleUnits(title);
  return units <= 2 ? 'is-short' : units > 9 ? 'is-long' : undefined;
};
const titleStyle = (title: string) =>
  ({ '--title-units': Math.max(titleUnits(title), 1).toFixed(1) }) as CSSProperties;

interface PaymentRequestPreviewProps {
  data: PaymentRequestData;
  totals: PaymentTotals;
}

type PartyRow = { label: string; issuer: string; client: string; always?: boolean };
type GridCell = { label: string; value: string; mono?: boolean };

const methodLabels: Record<PaymentInfo['method'], string> = {
  bank_transfer: '銀行轉帳',
  cash: '現金',
  check: '支票',
  paypal: 'PayPal',
  other: '其他',
};

function getPaymentMethodLabel(paymentInfo: PaymentInfo): string {
  if (paymentInfo.method === 'other') {
    return paymentInfo.customMethod.trim() || '其他';
  }

  return methodLabels[paymentInfo.method];
}

function NoteRow({ label, value }: { label: string; value: string }) {
  if (!value.trim()) {
    return null;
  }

  return (
    <div>
      <dt>{label}</dt>
      <dd>{value.trim()}</dd>
    </div>
  );
}

function TotalRow({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** 兩組「標籤＋內容」排成一列的格線表格。 */
function PairGrid({ cells, className }: { cells: GridCell[]; className: string }) {
  const visible = cells.filter((cell) => cell.value.trim());
  if (!visible.length) {
    return null;
  }
  const rows: GridCell[][] = [];
  for (let index = 0; index < visible.length; index += 2) {
    rows.push(visible.slice(index, index + 2));
  }

  return (
    <table className={`doc-grid ${className}`}>
      <tbody>
        {rows.map((row) => (
          <tr key={row[0].label}>
            {row.map((cell) => [
              <th className="doc-grid-label" scope="row" key={`${cell.label}-label`}>
                {cell.label}
              </th>,
              <td
                className={cell.mono ? 'doc-mono' : undefined}
                colSpan={row.length === 1 ? 3 : undefined}
                key={`${cell.label}-value`}
              >
                {cell.value.trim()}
              </td>,
            ])}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PaymentRequestPreview({ data, totals }: PaymentRequestPreviewProps) {
  const title = data.title.trim() || '請款單';
  const dueDate = addDays(data.issueDate, data.dueDays);
  const issueDateText = rocDate(data.issueDate);
  const dueDateText = rocDate(dueDate);
  const taxRate = clampNonNegative(data.taxRate);
  const taxLabel = taxRate > 0 ? `稅額（${taxRate}%）` : '稅額（未稅 / 免稅）';
  const money = (value: unknown) => formatCurrency(value, data.currency);
  const displayItems = getGroupedPaymentItems(data.items);
  const paymentInfo = printablePaymentInfo(data.paymentInfo);
  const partyRows: PartyRow[] = [
    { label: '公司名稱', issuer: data.issuerCompany, client: data.clientCompany, always: true },
    { label: '聯絡人', issuer: data.issuerName, client: data.clientName, always: true },
    { label: '統編', issuer: data.issuerTaxId, client: data.clientTaxId },
    { label: 'Email', issuer: data.issuerEmail, client: data.clientEmail },
    { label: '電話', issuer: data.issuerPhone, client: data.clientPhone },
    { label: '地址', issuer: data.issuerAddress, client: data.clientAddress },
    { label: '網站', issuer: data.issuerWebsite, client: data.clientWebsite },
  ].filter((row) => row.always || row.issuer.trim() || row.client.trim());
  const hasNotes =
    paymentInfo.confirmationInstruction.trim() ||
    paymentInfo.paymentNote.trim() ||
    data.requestNotes.trim() ||
    data.paymentTerms.trim() ||
    data.deliveryNotes.trim();

  return (
    <aside className="preview-pane cw-preview" aria-label="請款單預覽">
      <PreviewScaler>
        <article className="payment-preview doc-sheet">
          <div className="doc-body">
            <header className="doc-head">
              {data.issuerLogoImage ? (
                <div className="doc-logo">
                  <img src={data.issuerLogoImage} alt="請款方 Logo" />
                </div>
              ) : null}
              <h2 className={titleClass(title)} style={titleStyle(title)}>
                {title}
              </h2>
              {data.requestNumber.trim() ? (
                <p className="doc-no">編號 {data.requestNumber.trim()}</p>
              ) : null}
            </header>

            <dl className="doc-dates">
              {issueDateText ? (
                <div>
                  <dt>請款日期</dt>
                  <dd>{issueDateText}</dd>
                </div>
              ) : null}
              {dueDateText ? (
                <div>
                  <dt>付款期限</dt>
                  <dd>{dueDateText}</dd>
                </div>
              ) : null}
            </dl>

            <PairGrid
              className="doc-project"
              cells={[
                { label: '專案名稱', value: data.projectName },
                { label: '報價單號', value: data.relatedQuoteNumber },
              ]}
            />

            <table className="doc-grid doc-parties">
              <thead>
                <tr>
                  <th className="doc-grid-label" scope="col">
                    <span className="sr-only">欄位</span>
                  </th>
                  <th scope="col">請款方</th>
                  <th scope="col">客戶</th>
                </tr>
              </thead>
              <tbody>
                {partyRows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    <td>{row.issuer.trim()}</td>
                    <td>{row.client.trim()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <section className="doc-section">
              <h3 className="doc-section-title">請款項目</h3>
              <div className="preview-table-wrap">
                <table className="doc-items">
                  <thead>
                    <tr>
                      <th>類別</th>
                      <th>品項</th>
                      <th>說明</th>
                      <th className="doc-num">數量</th>
                      <th>單位</th>
                      <th className="doc-num">單價</th>
                      <th className="doc-num">小計</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayItems.map(({ item, originalIndex }) => (
                      <tr key={item.id}>
                        <td>{formatPaymentItemCategory(item) || '-'}</td>
                        <td>{formatPaymentItemName(item, originalIndex)}</td>
                        <td>{item.description || '-'}</td>
                        <td className="doc-num">{item.quantity || 0}</td>
                        <td>{item.unit || '-'}</td>
                        <td className="doc-num">{formatUnitPrice(item.unitPrice, data.currency)}</td>
                        <td className="doc-num">{money(calculateItemSubtotal(item, data.currency))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <dl className="doc-totals" aria-label="金額摘要">
              <TotalRow label="請款項目小計" value={money(totals.itemsSubtotal)} />
              <TotalRow label="折扣" value={formatDeduction(totals.discountAmount, data.currency)} />
              <TotalRow label={taxLabel} value={money(totals.taxAmount)} />
              <TotalRow label="本次請款金額" value={money(totals.requestTotal)} />
              <TotalRow
                label="已收訂金 / 已收款項"
                value={formatDeduction(totals.receivedAmount, data.currency)}
              />
              <TotalRow
                className="doc-total-main"
                label="尚待支付金額"
                value={money(totals.remainingAmount)}
              />
            </dl>

            <section className="doc-section">
              <h3 className="doc-section-title">付款資訊</h3>
              <PairGrid
                className="doc-payment"
                cells={[
                  { label: '付款方式', value: getPaymentMethodLabel(paymentInfo) },
                  { label: '戶名', value: paymentInfo.accountName },
                  { label: '銀行名稱', value: paymentInfo.bankName },
                  { label: '分行名稱', value: paymentInfo.branchName },
                  { label: '銀行代碼', value: paymentInfo.bankCode, mono: true },
                  { label: '帳號', value: paymentInfo.accountNumber, mono: true },
                ]}
              />
            </section>

            {hasNotes ? (
              <section className="doc-section">
                <h3 className="doc-section-title">補充資訊</h3>
                <dl className="doc-notes">
                  <NoteRow label="匯款後回覆" value={paymentInfo.confirmationInstruction} />
                  <NoteRow label="付款備註" value={paymentInfo.paymentNote} />
                  <NoteRow label="請款備註" value={data.requestNotes} />
                  <NoteRow label="付款條款" value={data.paymentTerms} />
                  <NoteRow label="交付說明" value={data.deliveryNotes} />
                </dl>
              </section>
            ) : null}

            {issueDateText ? <p className="doc-date">{rocDate(data.issueDate, true)}</p> : null}
          </div>

          <p className="doc-foot">
            {dueDateText ? `請於 ${dueDateText} 前完成付款。` : '付款期限請與請款方確認。'}
            本請款單用於通知與核對款項，不是統一發票；金額與內容以雙方確認為準。
          </p>
        </article>
      </PreviewScaler>
    </aside>
  );
}
