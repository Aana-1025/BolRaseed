import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, mkdir, rename } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createApp } from '../server.mjs';

const proposal = '100 pieces embroidery karne hain, har piece ke 8 rupaye.';
const restatement = '100 pieces embroidery karne hain, har piece ke 10 rupaye.';

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'bolraseed-test-'));
  const file = join(directory, 'workspaces.json');
  let clock = Date.now();
  let server;
  let base;
  const stop = () => server?.listening ? new Promise((resolve, reject) =>
    server.close(error => error ? reject(error) : resolve())) : Promise.resolve();
  const start = async () => {
    server = await createApp({ file, now: () => clock });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    base = `http://127.0.0.1:${server.address().port}`;
  };
  await start();
  t.after(async () => {
    await stop();
    await rm(directory, { recursive: true, force: true });
  });
  async function request(path, options = {}) {
    const { token, body, status = 200, headers = {} } = options;
    const response = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        ...headers, ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' })
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    const data = await response.json();
    assert.equal(response.status, status, JSON.stringify(data));
    return data;
  }
  const startDemo = async () => (await request('/api/workspace', { body: {}, status: 201 })).tokens;
  const view = token => request('/api/state', { token });
  const preview = (token, task, text, options = {}) => {
    const { status, ...fields } = options;
    return request('/api/preview', { token, body: { task, text, ...fields }, status });
  };
  const commit = (token, draft, status, confirmation = 'हाँ') =>
    request('/api/commit', { token, body: { previewId: draft.previewId, confirmation }, status });
  const act = async (token, task, text) => (await commit(token, await preview(token, task, text))).state;
  return { file, request, startDemo, view, preview, commit, act, elapse: ms => { clock += ms; },
    restart: async () => { await stop(); await start(); } };
}

test('independent restatement, ₹200 dispute, revision, receipt, and ₹48 balance survive restart', async t => {
  const app = await fixture(t);
  assert.deepEqual(await app.request('/health'), { status: 'ok' });
  const { contractor, worker } = await app.startDemo();
  await app.act(contractor, 'statement', proposal);
  const privateView = await app.view(worker);
  assert.equal(privateView.stage, 'restatement');
  assert.deepEqual(privateView.statements, {});
  assert.equal(privateView.comparison, null);
  assert.equal((await app.preview(worker, 'statement', 'yes', { status: 422 })).error.code, 'describe_terms');
  const draft = await app.preview(worker, 'statement', restatement);
  assert.deepEqual(draft.fields, { workType: 'embroidery', quantity: 100, ratePaise: 1000 });
  assert.deepEqual((await app.view(worker)).statements, {});
  const mismatch = (await app.commit(worker, draft)).state;
  assert.equal(mismatch.stage, 'mismatch');
  assert.equal(mismatch.receipt, null);
  assert.deepEqual(mismatch.comparison, {
    differences: ['ratePaise'], totals: { contractor: 80000, worker: 100000 }, deltaPaise: 20000
  });
  await app.preview(worker, 'approve', undefined, { status: 409 });
  const revised = await app.act(worker, 'revise');
  assert.equal(revised.version, 2);
  assert.deepEqual(revised.previousVersions, [{ number: 1, status: 'superseded' }]);
  assert.deepEqual(revised.statements, {});
  await app.act(contractor, 'statement', proposal);
  await app.act(worker, 'statement', proposal);
  assert.equal((await app.act(contractor, 'approve')).receipt, null);
  await app.preview(contractor, 'approve', undefined, { status: 409 });
  const agreed = await app.act(worker, 'approve');
  assert.equal(agreed.receipt.version, 2);
  assert.equal(agreed.receipt.potentialPaise, 80000);
  assert.deepEqual(Object.keys(agreed.receipt.approvals), ['contractor', 'worker']);
  assert.ok(agreed.receipt.agreedAt);
  await app.preview(worker, 'revise', undefined, { status: 409 });
  const pending = await app.act(worker, 'delivery', '100 pieces diye, 96 accept hue aur 4 reject hue.');
  assert.equal(pending.balance.earnedPaise, 0);
  assert.equal(pending.balance.pending.values.accepted, 96);
  await app.preview(worker, 'acknowledge', undefined, { status: 403 });
  const delivered = await app.act(contractor, 'acknowledge');
  assert.equal(delivered.balance.earnedPaise, 76800);
  assert.equal(delivered.balance.rejected, 4);
  const payment = await app.act(worker, 'payment', '720 rupaye mile.');
  assert.equal(payment.balance.paidPaise, 0);
  const acknowledgment = await app.preview(contractor, 'acknowledge');
  await app.commit(contractor, acknowledgment);
  await app.restart();
  assert.equal((await app.commit(contractor, acknowledgment)).replayed, true);
  const { value } = await app.preview(worker, 'balance');
  assert.equal(value.earnedPaise, 76800);
  assert.equal(value.paidPaise, 72000);
  assert.equal(value.outstandingPaise, 4800);
  assert.equal((await app.view(worker)).receipt.id, agreed.receipt.id);
  const data = await readFile(app.file, 'utf8');
  assert.ok(!data.includes(worker) && !data.includes(contractor) && !data.includes('karne hain'));
});

test('equal totals still block approval and a participant may decline', async t => {
  const app = await fixture(t);
  const { contractor, worker } = await app.startDemo();
  await app.act(contractor, 'statement', proposal);
  const disputed = await app.act(worker, 'statement', '80 embroidery pieces at ₹10 per piece');
  assert.deepEqual(disputed.comparison.differences, ['quantity', 'ratePaise']);
  assert.equal(disputed.comparison.deltaPaise, 0);
  assert.equal((await app.act(worker, 'decline')).stage, 'declined');
  assert.equal((await app.view(contractor)).receipt, null);
  await app.preview(contractor, 'approve', undefined, { status: 409 });
});

test('clarification preserves fields, and correction removes stale previews and approvals', async t => {
  const app = await fixture(t);
  const { contractor, worker } = await app.startDemo();
  const partial = await app.preview(contractor, 'statement', '100 pieces embroidery rate 8 or 80 rupees', { status: 422 });
  assert.deepEqual(partial.fields, { workType: 'embroidery', quantity: 100 });
  assert.deepEqual(partial.issue, { field: 'ratePaise', reason: 'ambiguous' });
  assert.equal((await app.commit(contractor, partial, 422)).error.code, 'incomplete_preview');
  const complete = await app.preview(contractor, 'statement', 'eight rupees', { previousId: partial.previewId, slot: partial.issue.field });
  assert.equal(complete.fields.ratePaise, 800);
  await app.commit(contractor, partial, 409);
  await app.commit(contractor, complete, 400, 'yes maybe');
  await app.commit(contractor, complete);
  await app.act(worker, 'statement', proposal);
  await app.act(contractor, 'approve');
  const obsolete = await app.preview(worker, 'approve');
  await app.act(worker, 'revise');
  await app.commit(worker, obsolete, 409);
  assert.deepEqual((await app.view(contractor)).approvals, {});
  assert.equal((await app.view(worker)).receipt, null);
  const expiring = await app.preview(contractor, 'statement', proposal);
  app.elapse(600001);
  await app.commit(contractor, expiring, 409);
});

test('decimal earnings, ledger constraints, declined transactions, partial and full payment, overpayment', async t => {
  const app = await fixture(t);
  const { contractor, worker } = await app.startDemo();
  const terms = 'thirty-seven packing pieces at twelve point five rupees per piece';
  await app.act(contractor, 'statement', terms);
  await app.act(worker, 'statement', terms);
  await app.act(worker, 'approve');
  await app.act(contractor, 'approve');
  assert.equal((await app.view(worker)).balance.earnedPaise, 0);
  await app.preview(worker, 'delivery', 'delivered 38, accepted 37, rejected 1', { status: 422 });
  await app.preview(worker, 'delivery', 'delivered 37, accepted 35, rejected 3', { status: 422 });
  await app.act(worker, 'delivery', 'delivered 20, accepted 20, rejected 0');
  await app.act(contractor, 'decline');
  assert.equal((await app.view(worker)).balance.earnedPaise, 0);
  await app.act(worker, 'delivery', 'delivered 37, accepted 37, rejected 0');
  await app.act(contractor, 'acknowledge');
  await app.preview(worker, 'payment', 'negative 7 rupees', { status: 422 });
  await app.act(worker, 'payment', '400 rupees received');
  await app.act(contractor, 'acknowledge');
  assert.equal((await app.view(worker)).balance.outstandingPaise, 6250);
  await app.act(worker, 'payment', '62.50 rupees received');
  await app.act(contractor, 'acknowledge');
  assert.equal((await app.view(worker)).balance.outstandingPaise, 0);
  const excess = await app.preview(worker, 'payment', '5 rupees received');
  assert.equal(excess.fields.exceedsOutstanding, true);
  await app.commit(worker, excess);
  await app.act(contractor, 'acknowledge');
  assert.equal((await app.view(worker)).balance.overpaidPaise, 500);
});

test('isolates roles and workspaces, rejects stale writes, and serializes concurrent commits', async t => {
  const app = await fixture(t);
  const { contractor, worker } = await app.startDemo();
  const other = await app.startDemo();
  await app.request('/api/state', { status: 401 });
  await app.request('/api/workspace', { body: {}, status: 403, headers: { Origin: 'https://example.com' } });
  await app.preview(worker, 'statement', proposal, { status: 409 });
  await app.preview(contractor, 'statement', proposal, { status: 409, expectedRevision: 9 });
  const draft = await app.preview(contractor, 'statement', proposal);
  await app.commit(worker, draft, 403);
  await app.commit(other.contractor, draft, 403);
  const responses = await Promise.all([app.commit(contractor, draft), app.commit(contractor, draft)]);
  assert.deepEqual(responses.map(response => response.replayed).sort(), [false, true]);
  assert.equal((await app.view(contractor)).revision, 1);
  assert.equal((await app.view(other.contractor)).revision, 0);
  await app.commit(worker, draft, 403);
  assert.deepEqual((await app.view(worker)).statements, {});
});

test('a failed durable write does not change visible state; the same preview can be retried', async t => {
  const app = await fixture(t);
  const { contractor } = await app.startDemo();
  const draft = await app.preview(contractor, 'statement', proposal);
  const original = `${app.file}.backup`;
  await rename(app.file, original);
  await mkdir(app.file);
  try {
    assert.equal((await app.commit(contractor, draft, 503)).error.code, 'storage_unavailable');
    assert.equal((await app.view(contractor)).revision, 0);
  } finally {
    await rm(app.file, { recursive: true });
    await rename(original, app.file);
  }
  assert.equal((await app.commit(contractor, draft)).state.revision, 1);
});
