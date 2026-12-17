import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { after, beforeEach, test } from 'node:test';

const output = mkdtempSync(join(tmpdir(), 'tool-storage-test-'));
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc',
  'src/utils/storage.ts', 'src/utils/calculation.ts', '--outDir', output, '--module', 'commonjs',
  '--target', 'es2022', '--skipLibCheck']);
const require = createRequire(import.meta.url);
const storage = require(join(output, 'utils/storage.js'));
const store = require(join(output, 'utils/documentStore.js'));
const { calculateTotals } = require(join(output, 'utils/calculation.js'));
const { getTodayString } = require(join(output, 'utils/date.js'));
const adapter = storage.documentAdapter;
after(() => { delete globalThis.localStorage; rmSync(output, { recursive: true, force: true }); });

let values;
function memoryStorage() {
  values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}
beforeEach(memoryStorage);

const KEY = 'dong-tools:payment:v2';
const LEGACY = 'simple-payment-request-generator.payment-request-data';

function doc(patch = {}) {
  return { ...adapter.createBlank(), id: store.createId(), sent: false, ...patch };
}
function envelope(documents, patch = {}) {
  const first = documents[0]?.id;
  return { format: 'dong-tools-payment', version: 2, revision: 'r1', activeId: typeof first === 'string' ? first : '',
    documents, ...patch };
}

// ---- 遷移 ----
test('the old single-document key migrates into documents[0] and stays in place', () => {
  const blank = adapter.createBlank();
  const legacy = { ...blank, requestNumber: 'P-1', issuerName: '林東', clientCompany: '舊客戶', issueDate: '2026-11-20',
    paymentInfo: { bankName: '範例銀行', accountNumber: '0001234567' } };
  delete legacy.issuerCompany;
  delete legacy.receivedAmount;
  const raw = JSON.stringify(legacy);
  values.set(LEGACY, raw);
  const persistence = store.createPersistence(adapter);
  const loaded = persistence.load();
  assert.equal(loaded.status, 'migrated');
  assert.equal(loaded.store.format, 'dong-tools-payment');
  assert.equal(loaded.store.documents.length, 1);
  const [first] = loaded.store.documents;
  assert.equal(first.clientCompany, '舊客戶');
  assert.equal(first.requestNumber, 'P-1');
  // 舊稿只有姓名時，沿用第一階段的規則把它當公司名稱。
  assert.equal(first.issuerCompany, '林東');
  assert.equal(first.receivedAmount, 0);
  assert.equal(first.paymentInfo.accountNumber, '0001234567');
  assert.equal(first.paymentInfo.method, 'bank_transfer');
  assert.equal(first.sent, false);
  assert.equal(loaded.store.activeId, first.id);
  assert.equal(persistence.save(loaded.store), 'saved');
  assert.equal(JSON.parse(values.get(KEY)).documents[0].requestNumber, 'P-1');
  assert.equal(values.get(LEGACY), raw, 'old key is left untouched');
  assert.equal(store.createPersistence(adapter).load().status, 'loaded');
});

test('a legacy draft with odd values is repaired, and an unreadable one is left alone', () => {
  values.set(LEGACY, JSON.stringify({ title: '舊稿', currency: 'EUR', paymentInfo: { method: 'crypto' },
    items: [{ name: '攝影', unitPrice: '1500' }], issuerLogoImage: 'javascript:alert(1)' }));
  const migrated = store.createPersistence(adapter).load().store.documents[0];
  assert.equal(migrated.currency, 'TWD');
  assert.equal(migrated.paymentInfo.method, 'bank_transfer');
  assert.equal(migrated.items[0].unitPrice, 1500);
  assert.equal(migrated.issuerLogoImage, '');
  memoryStorage();
  values.set(LEGACY, '{broken');
  const loaded = store.createPersistence(adapter).load();
  assert.equal(loaded.status, 'legacy-unreadable');
  assert.equal(values.get(LEGACY), '{broken');
});

test('the v2 key wins over the old key', () => {
  values.set(LEGACY, JSON.stringify({ title: '舊的' }));
  values.set(KEY, JSON.stringify(envelope([doc({ title: '新的' })])));
  const loaded = store.createPersistence(adapter).load();
  assert.equal(loaded.status, 'loaded');
  assert.equal(loaded.store.documents[0].title, '新的');
});

// ---- 驗證 ----
test('validation rejects the wrong format, version and size', () => {
  const good = envelope([doc()]);
  assert.throws(() => store.parseStore(adapter, { ...good, format: 'dong-tools-quote' }), /不是請款單的備份檔/);
  assert.throws(() => store.parseStore(adapter, { ...good, version: 1 }), /版本不符/);
  assert.throws(() => store.parseStore(adapter, null), store.StoreError);
  const text = JSON.stringify(good);
  assert.throws(() => store.parseBackupText(adapter, text, 5 * 1024 * 1024 + 1), /5 MB/);
  assert.throws(() => store.parseBackupText(adapter, '{not json', 9), /無法讀取/);
  assert.equal(store.parseBackupText(adapter, text, text.length).documents.length, 1);
});

test('validation rejects bad field types', () => {
  for (const patch of [{ documents: 'x' }, { revision: 3 }, { activeId: null }]) {
    assert.throws(() => store.parseStore(adapter, envelope([doc()], patch)), store.StoreError);
  }
  const blank = adapter.createBlank();
  const badDocs = [
    { sent: 'no' },
    { id: '' },
    { id: 42 },
    { title: 7 },
    { items: 'none' },
    { items: [{ name: 'a', unitPrice: '2' }] },
    { receivedAmount: null },
    { currency: 'EUR' },
    { paymentInfo: { ...blank.paymentInfo, method: 'crypto' } },
    { paymentInfo: { ...blank.paymentInfo, accountNumber: 123 } },
    { issuerLogoImage: 'https://example.com/a.png' },
  ];
  for (const patch of badDocs) {
    assert.throws(
      () => store.parseStore(adapter, envelope([doc(patch)])),
      /第 1 份請款單的格式不正確/,
      JSON.stringify(patch),
    );
  }
  const twin = doc();
  assert.throws(() => store.parseStore(adapter, envelope([twin, { ...twin }])), store.StoreError);
});

test('validation accepts empty numeric inputs and missing newer fields', () => {
  const partial = doc({ receivedAmount: '', dueDays: '' });
  delete partial.deliveryNotes;
  const parsed = store.parseStore(adapter, envelope([partial], { activeId: 'missing' }));
  const [first] = parsed.documents;
  assert.equal(first.receivedAmount, '');
  assert.equal(first.dueDays, '');
  assert.equal(first.deliveryNotes, '');
  assert.equal(parsed.activeId, first.id);
});

// ---- 匯入合併 ----
test('import merge adds only new ids and keeps the current document', () => {
  const a = doc({ clientCompany: 'A' });
  const b = doc({ clientCompany: 'B' });
  const c = doc({ clientCompany: 'C' });
  const current = store.parseStore(adapter, envelope([a, b], { activeId: b.id }));
  const incoming = store.parseStore(adapter, envelope([{ ...a, clientCompany: 'A 改過' }, c]));
  const merged = store.mergeStores(adapter, current, incoming);
  assert.equal(merged.added, 1);
  assert.equal(merged.skipped, 1);
  assert.deepEqual(merged.store.documents.map((d) => d.clientCompany), ['A', 'B', 'C']);
  assert.equal(merged.store.activeId, b.id);
});

// ---- 新增與複製 ----
test('a new document copies the issuer and bank account from the newest document', () => {
  const blank = adapter.createBlank();
  const paymentInfo = { ...blank.paymentInfo, bankName: '範例銀行', branchName: '大安分行', bankCode: '000',
    accountNumber: '0001234567', accountName: '林東' };
  const older = doc({ issueDate: '2026-01-05', issuerCompany: '舊名稱' });
  const newest = doc({ issueDate: '2026-11-30', issuerName: '林東', issuerCompany: '東林影像', issuerTaxId: '12345678',
    issuerLogoImage: 'data:image/png;base64,TE9HTw==', paymentInfo, clientCompany: '客戶甲', requestNumber: 'P-7',
    projectName: '年會', relatedQuoteNumber: 'Q-1', receivedAmount: 500,
    items: [{ ...blank.items[0], name: '攝影', unitPrice: 9000 }] });
  const created = store.createDocument(adapter, [older, newest]);
  assert.equal(created.issuerCompany, '東林影像');
  assert.equal(created.issuerLogoImage, newest.issuerLogoImage);
  assert.deepEqual(created.paymentInfo, paymentInfo);
  assert.notEqual(created.paymentInfo, newest.paymentInfo);
  assert.equal(created.clientCompany, '');
  assert.equal(created.requestNumber, '');
  assert.equal(created.projectName, '');
  assert.equal(created.receivedAmount, 0);
  assert.equal(created.items[0].name, '');
  assert.equal(calculateTotals(created).itemsSubtotal, 0);
  assert.equal(created.issueDate, getTodayString());
  assert.equal(created.sent, false);
  assert.equal(store.createDocument(adapter, []).paymentInfo.accountNumber, '');
});

test('duplicating copies everything but the date, number and sent state', () => {
  const blank = adapter.createBlank();
  const source = doc({ issueDate: '2026-03-01', requestNumber: 'P-9', sent: true, clientCompany: '客戶乙',
    items: [{ ...blank.items[0], name: '剪輯', unitPrice: 5000 }] });
  const copy = store.duplicateDocument(adapter, source);
  assert.equal(copy.clientCompany, '客戶乙');
  assert.equal(copy.items[0].name, '剪輯');
  assert.notEqual(copy.items[0].id, source.items[0].id);
  assert.equal(copy.issueDate, getTodayString());
  assert.equal(copy.requestNumber, '');
  assert.equal(copy.sent, false);
  assert.notEqual(copy.id, source.id);
});

test('documents sort newest first and summarize with the request total', () => {
  const blank = adapter.createBlank();
  const a = doc({ issueDate: '2026-02-01', clientCompany: '甲' });
  const b = doc({ issueDate: '2026-12-02', clientName: '乙先生', sent: true, taxRate: 5,
    items: [{ ...blank.items[0], quantity: 2, unitPrice: 500 }] });
  const c = doc({ issueDate: '2026-02-01' });
  assert.deepEqual(store.sortDocuments(adapter, [a, b, c]).map((d) => d.id), [b.id, c.id, a.id]);
  assert.deepEqual(store.summarizeDocument(adapter, b),
    { id: b.id, date: '2026-12-02', sent: true, counterparty: '乙先生', amount: 'NT$1,050',
      payment: store.paymentStatusOf(adapter, b) });
});

test('backup export warns only when a bank account is included', () => {
  const blank = adapter.createBlank();
  assert.equal(adapter.sensitiveNotice([doc()]), '');
  assert.match(adapter.sensitiveNotice([doc({ paymentInfo: { ...blank.paymentInfo, accountNumber: '123' } })]), /收款帳號/);
});

// ---- 保存與衝突偵測（沿用第一階段） ----
test('saving round-trips, an empty first visit writes nothing, and clear removes both keys', () => {
  const persistence = store.createPersistence(adapter);
  const loaded = persistence.load();
  assert.equal(loaded.status, 'empty');
  assert.equal(persistence.save(loaded.store), 'skipped');
  assert.equal(values.size, 0);
  const next = { ...loaded.store, documents: [doc({ title: 'Synthetic check' })] };
  assert.equal(persistence.save(next), 'saved');
  assert.equal(store.createPersistence(adapter).load().store.documents[0].title, 'Synthetic check');
  values.set(LEGACY, '{}');
  assert.equal(persistence.clear(), true);
  assert.equal(values.size, 0);
});

test('blocked storage never prevents editing or resetting', () => {
  globalThis.localStorage = {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('QuotaExceededError'); },
    removeItem() { throw new Error('SecurityError'); },
  };
  const persistence = store.createPersistence(adapter);
  const loaded = persistence.load();
  assert.equal(loaded.status, 'unreadable');
  assert.equal(persistence.save({ ...loaded.store, documents: [doc()] }), 'blocked');
  assert.equal(persistence.clear(), false);
});

test('a failed write keeps the earlier record and a later write recovers', () => {
  let full = false;
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { if (full) throw new Error('QuotaExceededError'); values.set(key, value); },
    removeItem: (key) => values.delete(key),
  };
  const persistence = store.createPersistence(adapter);
  const base = persistence.load().store;
  assert.equal(persistence.save({ ...base, documents: [doc({ title: 'Earlier' })] }), 'saved');
  full = true;
  assert.equal(persistence.save({ ...base, documents: [doc({ title: 'Pending' })] }), 'failed');
  assert.equal(JSON.parse(values.get(KEY)).documents[0].title, 'Earlier');
  full = false;
  assert.equal(persistence.save({ ...base, documents: [doc({ title: 'Recovered' })] }), 'saved');
  assert.equal(JSON.parse(values.get(KEY)).documents[0].title, 'Recovered');
});

test('an unreadable record survives autosave until an explicit reset', () => {
  for (const original of ['{broken', 'null', '[]', '{"format":"dong-tools-payment","version":3}']) {
    memoryStorage();
    values.set(KEY, original);
    const persistence = store.createPersistence(adapter);
    const loaded = persistence.load();
    assert.equal(loaded.status, 'unreadable');
    assert.equal(loaded.raw, original);
    assert.equal(persistence.save({ ...loaded.store, documents: [doc()] }), 'blocked');
    assert.equal(values.get(KEY), original);
    persistence.clear();
    assert.equal(persistence.save({ ...loaded.store, documents: [doc({ title: 'Fresh start' })] }), 'saved');
  }
});

test('another tab update or deletion prevents stale autosave', () => {
  for (const externalValue of [JSON.stringify(envelope([doc({ title: 'Other tab' })])), null]) {
    memoryStorage();
    values.set(KEY, JSON.stringify(envelope([doc({ title: 'Shared' })])));
    const persistence = store.createPersistence(adapter);
    const loaded = persistence.load();
    if (externalValue === null) values.delete(KEY);
    else values.set(KEY, externalValue);
    const pending = { ...loaded.store, documents: [doc({ title: 'Unsaved local edits' })] };
    assert.equal(persistence.save(pending), 'conflict');
    assert.equal(values.get(KEY) ?? null, externalValue);
    assert.equal(persistence.save(pending), 'blocked');
    persistence.clear();
    assert.equal(persistence.save(pending), 'saved');
  }
});

test('the storage event marks changes from other tabs only', () => {
  const persistence = store.createPersistence(adapter);
  const loaded = persistence.load();
  const next = { ...loaded.store, documents: [doc()] };
  persistence.save(next);
  assert.equal(persistence.noteExternalChange(values.get(KEY)), false);
  assert.equal(persistence.noteExternalChange('{"changed":true}'), true);
  assert.equal(persistence.save(next), 'blocked');
});

// ---- 計算（沿用） ----
test('synthetic calculation boundaries: empty, NaN, decimals, discount and tax', () => {
  const base = adapter.createBlank();
  const item = { ...base.items[0], quantity: 2.5, unitPrice: 100 };
  let result = calculateTotals({ ...base, items: [item], discountEnabled: true,
    discountAmount: 50, taxRate: 5, receivedAmount: 100 });
  assert.equal(result.requestTotal, 210);
  result = calculateTotals({ ...base, items: [], discountAmount: 999,
    taxRate: Number.NaN, receivedAmount: 999 });
  assert.equal(result.requestTotal, 0);
  result = calculateTotals({ ...base, items: [{ ...item, quantity: '', unitPrice: Number.NaN }],
    discountAmount: '', taxRate: '' });
  assert.equal(result.requestTotal, 0);
});

test('payment overpayment never produces a negative remaining balance', () => {
  const base = adapter.createBlank();
  const result = calculateTotals({ ...base,
    items: [{ ...base.items[0], quantity: 1, unitPrice: 100 }],
    discountAmount: 0, taxRate: 5, receivedAmount: 200 });
  assert.equal(result.requestTotal, 105);
  assert.equal(result.remainingAmount, 0);
});

// ---- 收款狀態 ----
test('payment status follows sent, due date and paid date', () => {
  const base = { issueDate: '2026-12-01', dueDays: 7 };
  assert.equal(store.paymentStatusOf(adapter, doc(base), '2026-12-20'), '');
  assert.equal(store.paymentStatusOf(adapter, doc({ ...base, sent: true }), '2026-12-08'), 'pending');
  assert.equal(store.paymentStatusOf(adapter, doc({ ...base, sent: true }), '2026-12-09'), 'overdue');
  assert.equal(
    store.paymentStatusOf(adapter, doc({ ...base, sent: true, paidDate: '2026-12-10' }), '2026-12-20'),
    'paid',
  );
});

test('older records without paidDate load as unpaid, and duplicates start unpaid', () => {
  const old = doc({ sent: true });
  delete old.paidDate;
  const parsed = store.parseStore(adapter, envelope([old]));
  assert.equal(parsed.documents[0].paidDate, '');
  const copy = store.duplicateDocument(adapter, doc({ sent: true, paidDate: '2026-12-10' }));
  assert.equal(copy.paidDate, '');
  assert.equal(copy.sent, false);
});
