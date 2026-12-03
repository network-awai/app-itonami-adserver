import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [output, nexusSource] = process.argv.slice(2).map(path => resolve(path));
const fixtureSha = '266e8988925094df75ef0da5041cf320eb0d1a79';
const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
assert.equal(hash(readFileSync(nexusSource)), 'f45b7bea92f593f530a834c113fd4e11c5c498d39579b04329dbeae5e03ee275');

// The macOS harness denies all sockets. Check the kernel restriction before
// importing the fixture, using a bind that could only reach loopback.
await new Promise((accept, reject) => {
  const server = createServer();
  server.once('error', error => error.code === 'EPERM' || error.code === 'EACCES' ? accept() : reject(error));
  server.listen(0, '127.0.0.1', () => server.close(() => reject(new Error('network sandbox missing'))));
});

const { AdSlotDemo } = await import(pathToFileURL(nexusSource));
const directory = mkdtempSync(join(output, 'media-'));
const cli = fileURLToPath(new URL('../scripts/awai-331-media-ledger.mts', import.meta.url));
type MediaCommand = 'reserve' | 'read' | 'observe' | 'confirm';
type MediaArgs = { input?: unknown; id?: string; error?: string; clock?: number };
const calls: { pid: number; argv: string[]; input: unknown; status: number | null; response: unknown; error?: string }[] = [];
const network = 'denied (including loopback); fixtures use stdio';
const buyer = '0x3333333333333333333333333333333333333333';
const now = Date.now();
const endsAt = now + 600_000;
let sequence = 0;

function media(op: MediaCommand, { input, id, error, clock }: MediaArgs = {}) {
  const clockArgs = clock === undefined ? [] : ['--import', `data:text/javascript,Date.now=()=>${clock}`];
  const args = ['--disable-warning=ExperimentalWarning', ...clockArgs, cli, op, directory, ...(id ? [id] : [])];
  const result = spawnSync(process.execPath, args, {
    input: input === undefined ? undefined : JSON.stringify(input), encoding: 'utf8', timeout: 10_000,
  });
  if (result.error) throw result.error;
  assert.equal(result.status, error ? 1 : 0, result.stderr);
  if (error) assert.equal(result.stderr.trim(), error);
  const response = error ? null : JSON.parse(result.stdout);
  calls.push({ pid: result.pid, argv: [process.execPath, ...args], input, status: result.status, response, error });
  return response;
}

const proofs = new Map();
const envelopes = new Map();
let lastAck;
let responseLost = true;
const nexusFile = join(directory, 'nexus.sqlite');
const openNexus = () => new AdSlotDemo(nexusFile, {
  payment: (transaction: string) => proofs.get(transaction),
  reserve(request: { quoteId: string }) {
    const envelope = { ...envelopes.get(request.quoteId), requestJson: JSON.stringify(request) };
    envelopes.set(request.quoteId, envelope);
    lastAck = media('reserve', { input: envelope });
    if (responseLost) {
      responseLost = false;
      throw new Error('synthetic-response-lost');
    }
    return lastAck;
  },
}, () => now);
let nexus = openNexus();

function paid(startsAt: number, endsAt: number) {
  const { quote } = nexus.approve(randomUUID(), { payer: buyer, budgetAtomic: '12000', startsAt, endsAt });
  let receipt;
  for (const leg of ['media', 'operations']) {
    const { network, asset, payTo, amount, extra } = nexus.challenge(quote.id, leg).body.accepts[0];
    const transaction = `0x${(++sequence).toString(16).padStart(64, '0')}`;
    proofs.set(transaction, {
      transaction, network, asset, currency: 'USDC', from: buyer, to: payTo, amountAtomic: amount,
      authorizationNonce: extra.authorizationNonce, networkFeeWei: '0', confirmedAt: now,
    });
    ({ receipt } = nexus.confirmPayment(quote.id, leg, transaction));
  }
  const { id, approved, issuedAt, expiresAt } = quote;
  envelopes.set(id, { approval: { id, approved, issuedAt, expiresAt }, receipt });
  return id;
}

try {
  const quoteId = paid(now + 300_000, endsAt);
  assert.throws(() => nexus.book(quoteId), /synthetic-response-lost/);
  assert.equal(nexus.get(quoteId).quote.booking, undefined);
  const { reservationId } = lastAck;
  const firstAck = lastAck;
  const envelope = envelopes.get(quoteId);
  const request = JSON.parse(envelope.requestJson);
  const receiptId = request.receiptId;
  const requestDigest = hash(envelope.requestJson);
  assert.deepEqual(firstAck, { schema: request.schema, delivery: 'disabled', reservationId, requestDigest });

  const recovered = media('read', { id: reservationId });
  assert.equal(recovered.publicationStatus, 'unpublished');
  assert.deepEqual([recovered.reservationId, recovered.requestDigest, recovered.quoteId, recovered.receiptId],
    [reservationId, requestDigest, quoteId, receiptId]);
  assert.deepEqual(nexus.book(quoteId).quote.booking, { id: reservationId, receiptId });
  assert.deepEqual(lastAck, firstAck);

  // Reopen the client and invoke the authoritative read in another OS process.
  nexus.close();
  nexus = openNexus();
  assert.deepEqual(nexus.get(quoteId).quote.booking, { id: reservationId, receiptId });
  assert.deepEqual(media('read', { id: reservationId }), recovered);
  assert.deepEqual(media('reserve', { input: { requestJson: envelope.requestJson }, clock: endsAt }), firstAck);
  media('reserve', {
    input: { requestJson: JSON.stringify({ ...request, endsAt: endsAt + 1 }) }, error: 'reservation-content-conflict',
  });
  media('reserve', { input: { requestJson: `${envelope.requestJson} ` }, error: 'invalid-request-encoding' });
  for (const slotId of ['go-sidebar', 'go-wait', 'yataverse-house-placeholder', 'unknown']) {
    media('reserve', { input: { requestJson: JSON.stringify({ ...request, slotId }) }, error: 'unknown-or-external-slot' });
  }
  for (const changes of [{ catalogListed: true }, { delivery: 'enabled' }]) {
    media('reserve', { input: { requestJson: JSON.stringify({ ...request, ...changes }) }, error: 'unknown-or-external-slot' });
  }
  media('read', { id: randomUUID(), error: 'reservation-not-found' });

  const overlap = paid(now + 310_000, endsAt + 1000);
  const overlapping = envelopes.get(overlap);
  const overlapRequest = { ...request, quoteId: overlap, reservationId: `fixture-reservation-${overlap}`,
    receiptId: overlapping.receipt.id, startsAt: overlapping.approval.approved.startsAt,
    endsAt: overlapping.approval.approved.endsAt,
    mediaTransaction: overlapping.receipt.paymentProofs[0].transaction,
    operationsTransaction: overlapping.receipt.paymentProofs[1].transaction };
  media('reserve', { input: { ...overlapping, requestJson: JSON.stringify(overlapRequest) }, error: 'slot-already-reserved' });
  media('reserve', { input: { ...envelope, requestJson: JSON.stringify(overlapRequest) }, error: 'approval-mismatch' });
  media('reserve', { input: { ...overlapping, requestJson: JSON.stringify({ ...overlapRequest,
    operationsTransaction: request.operationsTransaction }) }, error: 'payment-binding-mismatch' });
  media('reserve', { input: { ...overlapping, requestJson: JSON.stringify({ ...overlapRequest,
    receiptId }) }, error: 'receipt-mismatch' });

  // Exactly adjacent windows are independent, and expiry is checked for fresh IDs.
  const adjacent = paid(endsAt, endsAt + 300_000);
  const adjacentEnvelope = envelopes.get(adjacent);
  const adjacentRequest = { ...overlapRequest, quoteId: adjacent, reservationId: `fixture-reservation-${adjacent}`,
    receiptId: adjacentEnvelope.receipt.id, startsAt: endsAt, endsAt: endsAt + 300_000,
    mediaTransaction: adjacentEnvelope.receipt.paymentProofs[0].transaction,
    operationsTransaction: adjacentEnvelope.receipt.paymentProofs[1].transaction };
  media('reserve', { input: { ...adjacentEnvelope, requestJson: JSON.stringify(adjacentRequest) },
    clock: adjacentEnvelope.approval.expiresAt, error: 'quote-outside-window' });
  assert.equal(nexus.book(adjacent).quote.booking.id, adjacentRequest.reservationId);

  const observation = { schema: 'adserver.awai331-publication.fixture.v1', mode: request.mode,
    reservationId, mediaId: 'fixture-publisher', evidenceId: randomUUID(), observedAt: request.startsAt };
  media('confirm', { input: observation, error: 'publication-evidence-mismatch' });
  media('observe', { input: { ...observation, mediaId: 'go-sidebar' }, error: 'publication-mismatch' });
  media('observe', { input: { ...observation, observedAt: request.startsAt - 1 }, error: 'observation-outside-period' });
  media('observe', { input: { ...observation, observedAt: request.endsAt }, error: 'observation-outside-period' });
  media('observe', { input: observation });
  assert.deepEqual(media('read', { id: reservationId }), recovered);
  media('confirm', { input: { ...observation, evidenceId: randomUUID() }, error: 'publication-evidence-mismatch' });
  media('confirm', { input: { ...observation, reservationId: adjacentRequest.reservationId }, error: 'publication-evidence-mismatch' });
  const confirmed = media('confirm', { input: observation });
  assert.deepEqual(confirmed, { ...recovered, publicationStatus: 'confirmed', publicationEvidenceId: observation.evidenceId });
  assert.deepEqual(media('confirm', { input: observation }), confirmed);
  assert.deepEqual(media('read', { id: reservationId }), confirmed);
  assert.equal(nexus.confirmFixturePublication(quoteId, observation).publicationStatus, 'confirmed');
  assert.equal(new Set(calls.map(({ pid }) => pid)).size, calls.length);

  const result = { fixtureSha, network, publicEndpointCalls: 0, quoteId, receiptId, reservationId, requestDigest,
    requestJson: envelope.requestJson, acknowledgment: firstAck, recovered, confirmed, calls };
  const evidence = join(directory, 'evidence.json');
  writeFileSync(evidence, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify({ fixtureSha, network, quoteId, receiptId, reservationId, requestDigest,
    processes: calls.length, rejectedCases: calls.filter(call => call.error).length, evidence }));
} finally {
  nexus.close();
}
