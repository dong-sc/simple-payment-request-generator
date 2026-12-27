import { NumberInput } from './NumberInput';
import { TotalsSummary } from './TotalsSummary';
import { clampNonNegative, formatCurrency } from '../utils/currency';
import type {
  PaymentRequestData,
  PaymentTotals,
} from '../types/paymentRequest';

interface TotalsEditorProps {
  data: PaymentRequestData;
  onChange: (data: PaymentRequestData) => void;
  totals: PaymentTotals;
}

export function TotalsEditor({ data, onChange, totals }: TotalsEditorProps) {
  return (
    <section className="form-section">
      <h2>金額計算</h2>
      <div className="field-grid two-columns">
        <label>
          折扣金額
          <NumberInput
            value={data.discountAmount}
            onValue={(value) => onChange({ ...data, discountAmount: value })}
          />
        </label>
        <label>
          稅率（%）
          <NumberInput
            value={data.taxRate}
            onValue={(value) => onChange({ ...data, taxRate: value })}
          />
        </label>
        <label className="span-two">
          已收訂金 / 已收款項
          <NumberInput
            value={data.receivedAmount}
            onValue={(value) => onChange({ ...data, receivedAmount: value })}
          />
        </label>
      </div>
      {totals.itemsSubtotal > 0 &&
      clampNonNegative(data.discountAmount) > totals.itemsSubtotal ? (
        <p className="totals-hint">折扣大於請款項目小計，已用小計為上限計算。</p>
      ) : null}
      {totals.requestTotal > 0 && totals.receivedAmount > totals.requestTotal ? (
        <p className="totals-hint">
          已收款項比請款金額多{' '}
          {formatCurrency(totals.receivedAmount - totals.requestTotal, data.currency)}，請再核對。
        </p>
      ) : null}
      <TotalsSummary data={data} totals={totals} />
    </section>
  );
}
