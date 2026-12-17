import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readHistory} from '../wallet-src/public-reads.js';
import {cleanFee, cleanFees, feePurpose, feeReport, feesCSV, feesCsvName, feeSummaryLines, FEE_CSV_COLUMNS, cleanTransfers} from '../wallet-src/history-tools.js';

const h = n => '0x' + String(n).repeat(64).slice(0, 64);
const owner = '0x' + '1'.repeat(40), other = '0x' + '2'.repeat(40), usdc = '0x' + '3'.repeat(40);
const fee = (n, wei, extra = {}) => ({hash: h(n), wei, failed: false, block: 100 + n, time: `2026-1${n % 2 ? '1' : '2'}-0${n}T10:00:00.000Z`, to: other, method: null, ...extra});
const transfer = (n, direction, token, amount) => ({hash: h(n), direction, token, amount, from: direction === 'in' ? other : owner, to: direction === 'in' ? owner : other, block: 100 + n, time: null});

test('fees are cleaned exactly: bad hashes, non-integer or oversized wei are dropped, duplicates kept once', () => {
  assert.equal(cleanFee({hash: 'x', wei: '1'}), null);
  assert.equal(cleanFee({hash: h(1), wei: '1.5'}), null);
  assert.equal(cleanFee({hash: h(1), wei: (1n << 256n).toString()}), null);
  const f = cleanFee({hash: h(1).toUpperCase().replace('0X', '0x'), wei: '21000000000000', failed: 'yes', to: 'nope', method: 'bad name()', time: 'never'});
  assert.equal(f.eth, '0.000021'); assert.equal(f.failed, false); assert.equal(f.to, null); assert.equal(f.method, null); assert.equal(f.time, null);
  assert.equal(f.hash, h(1).toLowerCase());
  assert.equal(cleanFees([fee(1, '5'), fee(1, '7'), fee(2, '9'), null, 'x']).length, 2);
  assert.deepEqual(cleanFees([fee(1, '5'), fee(3, '9')]).map(x => x.block), [103, 101]);
});

test('each fee says what the transaction was for', () => {
  const transfers = cleanTransfers([transfer(1, 'out', 'ETH', '0.1'), transfer(2, 'out', 'USDC', '1'), transfer(3, 'out', 'ETH', '0.01'), transfer(3, 'in', 'USDC', '20'), transfer(4, 'in', 'ETH', '1')]);
  assert.equal(feePurpose(cleanFee(fee(1, '1')), transfers), 'ETH send');
  assert.equal(feePurpose(cleanFee(fee(2, '1')), transfers), 'USDC send');
  assert.equal(feePurpose(cleanFee(fee(3, '1')), transfers), 'Swap');
  assert.equal(feePurpose(cleanFee(fee(5, '1', {method: 'approve', to: usdc})), transfers), 'Spending permission');
  assert.equal(feePurpose(cleanFee(fee(6, '1', {method: 'verifyOwner'})), transfers), 'Other contract call');
  assert.equal(feePurpose(cleanFee(fee(7, '1')), transfers), 'Other');
  assert.equal(feePurpose(cleanFee(fee(1, '1', {failed: true})), transfers), 'Failed (fee paid, nothing done)');
});

test('the fee report adds up exactly, by purpose and by month, with failed fees and the most expensive transaction', () => {
  const transfers = cleanTransfers([transfer(1, 'out', 'ETH', '0.1'), transfer(2, 'out', 'USDC', '1')]);
  const r = feeReport([fee(1, '21000000000000'), fee(2, '65000000000001'), fee(3, '30000000000000', {failed: true}), fee(4, '4')], transfers);
  assert.equal(r.count, 4);
  assert.equal(r.total, '0.000116000000000005');
  assert.equal(r.failedCount, 1); assert.equal(r.failedTotal, '0.00003');
  assert.equal(r.average, '0.000029000000000001');
  assert.equal(r.biggest.hash, h(2)); assert.equal(r.biggest.purpose, 'USDC send');
  assert.deepEqual(r.byKind.map(k => [k.kind, k.count, k.total]), [['Failed (fee paid, nothing done)', 1, '0.00003'], ['ETH send', 1, '0.000021'], ['USDC send', 1, '0.000065000000000001'], ['Other', 1, '0.000000000000000004']]);
  assert.deepEqual(r.byMonth.map(m => [m.label, m.count, m.failed]), [['December 2026', 2, 0], ['November 2026', 2, 1]]);
  const empty = feeReport([], []);
  assert.equal(empty.count, 0); assert.equal(empty.total, '0'); assert.equal(empty.biggest, null);
});

test('fees spreadsheet and copied summary', () => {
  const transfers = cleanTransfers([transfer(1, 'out', 'ETH', '0.1')]);
  const csv = feesCSV([fee(1, '21000000000000'), fee(2, '5', {failed: true, method: '=cmd'})], transfers, {network: 'Base Sepolia', explorer: 'https://sepolia.basescan.org'});
  const lines = csv.replace(/^\uFEFF/, '').trim().split('\r\n');
  assert.equal(lines[0], FEE_CSV_COLUMNS.map(c => `"${c}"`).join(','));
  assert.equal(lines.length, 3);
  assert.match(lines[1], /"Failed","Failed \(fee paid, nothing done\)"/);
  assert.match(lines[2], new RegExp(`"0.000021","Succeeded","ETH send","","${other}","${h(1)}","101","https://sepolia.basescan.org/tx/${h(1)}"`));
  assert.doesNotMatch(csv, /"=cmd/);
  assert.equal(feesCsvName({network: 'Base Sepolia'}, '2026-12-17'), 'fynx-fees-base-sepolia-2026-12-17.csv');
  const summary = feeSummaryLines([fee(1, '21000000000000'), fee(2, '5', {failed: true})], transfers, {more: true}).join('\n');
  assert.match(summary, /Network fees you paid: 0.000021000000000005 ETH on 2 transactions loaded so far/);
  assert.match(summary, /1 failed transaction still cost 0.000000000000000005 ETH/);
  assert.doesNotMatch(summary, /0x[0-9a-f]{40}/i);
  assert.deepEqual(feeSummaryLines([], []), []);
});

test('the test-network history keeps when and what each paid transaction was', async () => {
  const now = 1800000000000, ts = new Date(now).toISOString();
  const fetcher = async url => {
    const u = new URL(url);
    if (!u.pathname.endsWith('/transactions')) return Response.json({items: []});
    const row = {hash: h(9), status: 'ok', value: '0', block_number: 42, timestamp: ts, from: {hash: owner}, to: {hash: usdc}, method: 'approve', fee: {type: 'actual', value: '1234'}};
    return Response.json({items: [row, {...row, hash: h(8), method: 'evil<script>', timestamp: 'x', block_number: 'y', to: {hash: 'bad'}}]});
  };
  const data = await readHistory(84532, owner, null, {fetcher, now});
  const byHash = Object.fromEntries(data.fees.map(f => [f.hash, f]));
  assert.deepEqual(byHash[h(9)], {hash: h(9), wei: '1234', failed: false, block: 42, time: ts, to: usdc, method: 'approve'});
  assert.deepEqual(byHash[h(8)], {hash: h(8), wei: '1234', failed: false, block: null, time: null, to: null, method: null});
  assert.equal(feeReport(data.fees, cleanTransfers(data.items)).byKind[0].kind, 'Spending permission');
});

test('owner page shows the fee section read-only and app.js wires it', () => {
  const page = readFileSync(new URL('../owner.html', import.meta.url), 'utf8'), app = readFileSync(new URL('../wallet-src/app.js', import.meta.url), 'utf8');
  for (const id of ['hx-fees', 'hx-fees-title', 'hx-fee-stats', 'hx-fee-kinds', 'hx-fee-months', 'hx-fee-top', 'hx-fee-csv', 'hx-fees-none']) assert.match(page, new RegExp(`id="${id}"`));
  assert.match(app, /function renderHistoryFees\(fees, transfers, data\)/);
  assert.match(app, /\$\('#hx-fee-csv'\)\.addEventListener\('click'/);
  const block = app.slice(app.indexOf('function renderHistoryFees'), app.indexOf('function renderHistory()'));
  assert.ok(block.length > 500);
  assert.doesNotMatch(block, /sendTransaction|signMessage|localStorage/);
});
