import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
after(async () => {
  await server.close();
  delete globalThis.localStorage;
});

const { createDefaultPaymentRequestData: createData } = await server.ssrLoadModule('/src/utils/defaultPaymentRequest.ts');
const { calculateTotals, calculateItemSubtotal } = await server.ssrLoadModule('/src/utils/calculation.ts');
const { formatCurrency, formatUnitPrice, formatDeduction, roundMoney } =
  await server.ssrLoadModule('/src/utils/currency.ts');
const { addDays } = await server.ssrLoadModule('/src/utils/date.ts');

const base = createData();
const items = (...rows) =>
  rows.map(([quantity, unitPrice], i) => ({ ...base.items[0], id: `i${i}`, quantity, unitPrice }));

test('row subtotals, tax and total add up on paper', () => {
  const totals = calculateTotals({ ...base, items: items([0.5, 333], [0.5, 333]), taxRate: 5 });
  assert.equal(totals.itemsSubtotal, 334); // 167 + 167
  assert.equal(totals.taxAmount, 17);
  assert.equal(totals.requestTotal, 351);
});

test('every total is the sum of the rounded rows above it', () => {
  for (const currency of ['TWD', 'USD']) {
    for (let n = 1; n <= 400; n += 1) {
      const data = {
        ...base,
        currency,
        items: items([n / 4, 33.35 + n / 7], [3, 19.99 * n]),
        discountAmount: n / 3,
        taxRate: 5,
      };
      const t = calculateTotals(data);
      const rows = data.items.reduce((sum, item) => sum + calculateItemSubtotal(item, currency), 0);
      assert.equal(t.itemsSubtotal, roundMoney(rows, currency));
      assert.equal(
        t.requestTotal,
        roundMoney(t.itemsSubtotal - t.discountAmount + t.taxAmount, currency),
      );
    }
  }
});

test('money keeps the decimals its currency needs', () => {
  assert.equal(formatCurrency(1234.5, 'TWD'), 'NT$1,235');
  assert.equal(formatCurrency(99.5, 'USD'), 'USD 99.50');
  assert.equal(formatCurrency(1.005, 'USD'), 'USD 1.01');
  assert.equal(formatUnitPrice(12.5, 'TWD'), 'NT$12.5');
  assert.equal(formatUnitPrice('', 'TWD'), 'NT$0');
  assert.equal(formatDeduction(2000, 'TWD'), '−NT$2,000');
  assert.equal(formatDeduction(0, 'TWD'), 'NT$0');
});

test('a discount never exceeds the subtotal', () => {
  const totals = calculateTotals({
    ...base, items: items([1, 1000]), discountAmount: 3000 });
  assert.equal(totals.discountAmount, 1000);
  assert.equal(totals.requestTotal, 0);
});

test('unreasonable day counts give no date instead of NaN', () => {
  assert.equal(addDays('2026-12-28', 14), '2027-01-11');
  assert.equal(addDays('2026-12-28', 999999999999), '');
});

test('Excel amounts are numbers that can be summed', async () => {
  const { exportPaymentRequestExcel: exportExcel } = await server.ssrLoadModule('/src/utils/exportPaymentRequestExcel.ts');
  // The exporter and this require share the same CommonJS module instance.
  const XLSX = createRequire(import.meta.url)('xlsx');
  const original = XLSX.writeFile;
  let workbook;
  XLSX.writeFile = (book) => {
    workbook = book;
  };
  try {
    const data = { ...base, items: items([2, 12.5], [1, 1000]), discountAmount: 25 };
    await exportExcel(data, calculateTotals(data));
  } finally {
    XLSX.writeFile = original;
  }
  const cells = Object.values(Object.values(workbook.Sheets)[0]);
  const money = cells.filter((cell) => String(cell?.z ?? '').includes('NT$'));
  assert.ok(money.length >= 8);
  assert.ok(money.every((cell) => cell.t === 'n'));
  assert.ok(money.some((cell) => cell.v === 12.5 && cell.z === '"NT$"#,##0.0'));
  assert.ok(money.some((cell) => cell.v === -25));
});

test('cash requests do not print the carried-over bank account', async () => {
  const { generatePaymentRequestPlainText } = await server.ssrLoadModule('/src/utils/paymentRequestText.ts');
  const paymentInfo = { ...base.paymentInfo, bankName: '測試銀行', accountNumber: '000111222333' };
  const text = (method) => {
    const data = { ...base, paymentInfo: { ...paymentInfo, method } };
    return generatePaymentRequestPlainText(data, calculateTotals(data));
  };
  assert.match(text('bank_transfer'), /000111222333/);
  assert.match(text('bank_transfer'), /末五碼/);
  assert.doesNotMatch(text('cash'), /000111222333|測試銀行|末五碼/);
});
