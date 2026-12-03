import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const mode = 'local-fixture-test-only';
const mediaId = 'fixture-publisher';
const requestTerms = {
  schema: 'nexus.go-sidebar-reservation.fixture.v1', mode,
  slotId: 'own-test-sidebar', publisherId: 'own-test',
  status: 'draft', catalogListed: false, delivery: 'disabled',
} as const;
const publicationSchema = 'adserver.awai331-publication.fixture.v1';
const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;
const digestPattern = /^[\da-f]{64}$/;
const reference = /^0x[\da-f]{64}$/;
const address = /^0x[\da-f]{40}$/;
const atomic = /^(0|[1-9]\d{0,29})$/;
const network = 'eip155:84532';
const asset = '0x036cbd53842c5426634e7929541ec2318f3dcf7e';
const payees = [
  ['media', '0x1111111111111111111111111111111111111111', '10000'],
  ['operations', '0x2222222222222222222222222222222222222222', '2000'],
] as const;

type ReservationRequest = typeof requestTerms & {
  reservationId: string; quoteId: string; receiptId: string; startsAt: number; endsAt: number;
  mediaTransaction: string; operationsTransaction: string;
};
type QuoteApproval = {
  id: string; issuedAt: number; expiresAt: number;
  approved: { payer: string; budgetAtomic: string; startsAt: number; endsAt: number };
};
type FixtureReceipt = {
  id: string; quoteId: string; mode: string; mediaId: string; slotId: string; currency: string; network: string;
  paymentProofs: Array<{
    leg: string; transaction: string; network: string; asset: string; currency: string; from: string; to: string;
    amountAtomic: string; authorizationNonce: string; networkFeeWei: string; confirmedAt: number;
  }>;
};
type ReserveInput = { requestJson: string; approval?: QuoteApproval; receipt?: FixtureReceipt };
type PublicationInput = {
  schema: string; mode: string; mediaId: string; reservationId: string; evidenceId: string; observedAt?: number;
};
type ReservationRow = {
  request_json: string; digest: string; starts_at: number; ends_at: number; publication_evidence_id: string | null;
};

function check(condition: unknown, reason: string): asserts condition {
  if (!condition) throw new Error(reason);
}

function sha256(bytes: string) {
  return createHash('sha256').update(bytes, 'utf8').digest('hex');
}

function parseRequest(requestJson: unknown): ReservationRequest {
  check(typeof requestJson === 'string', 'request-json-required');
  const req = JSON.parse(requestJson);
  check(req && typeof req === 'object' && !Array.isArray(req), 'invalid-request');
  check(JSON.stringify(req) === requestJson && Object.keys(req).length === 14, 'invalid-request-encoding');
  check(Object.entries(requestTerms).every(([key, value]) => req[key] === value), 'unknown-or-external-slot');
  check(typeof req.quoteId === 'string' && uuid.test(req.quoteId)
    && typeof req.receiptId === 'string' && digestPattern.test(req.receiptId)
    && req.reservationId === `fixture-reservation-${req.quoteId}`, 'invalid-reservation-link');
  check(Number.isSafeInteger(req.startsAt) && Number.isSafeInteger(req.endsAt)
    && req.startsAt >= 0 && req.startsAt < req.endsAt, 'invalid-reservation-period');
  check(typeof req.mediaTransaction === 'string' && reference.test(req.mediaTransaction)
    && typeof req.operationsTransaction === 'string' && reference.test(req.operationsTransaction)
    && req.mediaTransaction !== req.operationsTransaction, 'invalid-payment-references');
  return req;
}

function verifyBinding(req: ReservationRequest, approval?: QuoteApproval, receipt?: FixtureReceipt) {
  check(approval?.id === req.quoteId && approval.approved?.startsAt === req.startsAt
    && approval.approved.endsAt === req.endsAt && Number.isSafeInteger(approval.issuedAt)
    && approval.issuedAt >= 0 && approval.issuedAt < approval.expiresAt
    && approval.expiresAt === Math.min(approval.issuedAt + 300_000, req.startsAt), 'approval-mismatch');
  const { payer, budgetAtomic } = approval.approved;
  check(typeof payer === 'string' && address.test(payer) && payees.every(([, payee]) => payer !== payee)
    && typeof budgetAtomic === 'string' && atomic.test(budgetAtomic) && BigInt(budgetAtomic) >= 12_000n,
    'approval-mismatch');
  check(receipt?.id === req.receiptId && receipt.quoteId === req.quoteId && receipt.mode === mode
    && receipt.mediaId === mediaId && receipt.slotId === req.slotId && receipt.currency === 'USDC'
    && receipt.network === network && Array.isArray(receipt.paymentProofs)
    && receipt.paymentProofs.length === payees.length, 'receipt-mismatch');
  const { id, ...core } = receipt;
  check(sha256(JSON.stringify(core)) === id, 'receipt-digest-mismatch');
  const transactions = [req.mediaTransaction, req.operationsTransaction];
  let fees = 0n;
  for (const [index, [leg, payee, amount]] of payees.entries()) {
    const proof = receipt.paymentProofs[index];
    check(proof?.leg === leg && proof.transaction === transactions[index] && proof.network === network
      && proof.asset === asset && proof.currency === 'USDC' && proof.from === payer
      && proof.to === payee && proof.amountAtomic === amount
      && proof.authorizationNonce === `0x${sha256(JSON.stringify([req.quoteId, leg]))}`
      && typeof proof.networkFeeWei === 'string' && atomic.test(proof.networkFeeWei)
      && Number.isSafeInteger(proof.confirmedAt) && proof.confirmedAt >= approval.issuedAt
      && proof.confirmedAt < approval.expiresAt, 'payment-binding-mismatch');
    fees += BigInt(proof.networkFeeWei);
  }
  check(fees <= 100_000_000_000_000n, 'payment-fee-budget-overrun');
  const now = Date.now();
  check(now >= approval.issuedAt && now < approval.expiresAt, 'quote-outside-window');
}

function ledgerPath(directory: string) {
  const output = fileURLToPath(new URL('../.agent-output', import.meta.url));
  const path = realpathSync(resolve(directory));
  check(path.startsWith(`${output}${sep}`), 'ledger-directory-must-be-under-worktree-output');
  const filename = join(path, 'awai-331-media.sqlite');
  // Reject links, including dangling ones, and refuse non-regular files.
  const existing = lstatSync(filename, { throwIfNoEntry: false });
  check(!existing || (existing.isFile() && existing.nlink === 1), 'invalid-ledger-file');
  return filename;
}

function transaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function getReservation(db: DatabaseSync, id: string) {
  return db.prepare('SELECT * FROM reservation WHERE id = ?').get(id) as ReservationRow | undefined;
}

function readback(row: ReservationRow) {
  check(sha256(row.request_json) === row.digest, 'stored-request-digest-mismatch');
  const req = parseRequest(row.request_json);
  return {
    schema: 'adserver.awai331-media-readback.fixture.v1', mode, mediaId,
    reservationId: req.reservationId, requestDigest: row.digest,
    quoteId: req.quoteId, receiptId: req.receiptId, publisherId: req.publisherId,
    slotId: req.slotId, startsAt: req.startsAt, endsAt: req.endsAt,
    mediaTransaction: req.mediaTransaction, operationsTransaction: req.operationsTransaction,
    status: req.status, catalogListed: req.catalogListed, delivery: req.delivery,
    publicationStatus: row.publication_evidence_id ? 'confirmed' : 'unpublished',
    publicationEvidenceId: row.publication_evidence_id,
  };
}

function reserve(db: DatabaseSync, { requestJson, approval, receipt }: ReserveInput) {
  const req = parseRequest(requestJson);
  const ack = {
    schema: req.schema, delivery: req.delivery,
    reservationId: req.reservationId, requestDigest: sha256(requestJson),
  };
  return transaction(db, () => {
    const existing = getReservation(db, req.reservationId);
    if (existing) {
      check(existing.request_json === requestJson, 'reservation-content-conflict');
      return ack;
    }
    verifyBinding(req, approval, receipt);
    const overlap = db.prepare('SELECT 1 FROM reservation WHERE starts_at < ? AND ends_at > ? LIMIT 1');
    check(!overlap.get(req.endsAt, req.startsAt), 'slot-already-reserved');
    db.prepare('INSERT INTO reservation (id, request_json, digest, starts_at, ends_at) VALUES (?, ?, ?, ?, ?)')
      .run(req.reservationId, requestJson, ack.requestDigest, req.startsAt, req.endsAt);
    return ack;
  });
}

function publication(db: DatabaseSync, op: 'observe' | 'confirm', input: PublicationInput) {
  const { schema, mediaId: observedMedia, reservationId, evidenceId, observedAt } = input;
  check(schema === publicationSchema && input.mode === mode && observedMedia === mediaId
    && typeof reservationId === 'string' && typeof evidenceId === 'string' && uuid.test(evidenceId), 'publication-mismatch');
  return transaction(db, () => {
    const row = getReservation(db, reservationId);
    check(row, 'reservation-not-found');
    if (op === 'observe') {
      check(typeof observedAt === 'number' && Number.isSafeInteger(observedAt)
        && observedAt >= row.starts_at && observedAt < row.ends_at,
        'observation-outside-period');
      const existing = db.prepare('SELECT * FROM observation WHERE evidence_id = ?').get(evidenceId);
      check(!existing || (existing.reservation_id === reservationId && existing.observed_at === observedAt), 'observation-conflict');
      if (!existing) db.prepare('INSERT INTO observation VALUES (?, ?, ?)').run(evidenceId, reservationId, observedAt);
      return { schema, reservationId, mediaId, evidenceId, observedAt };
    }
    const observation = db.prepare('SELECT 1 FROM observation WHERE evidence_id = ? AND reservation_id = ?')
      .get(evidenceId, reservationId);
    check(observation, 'publication-evidence-mismatch');
    check(!row.publication_evidence_id || row.publication_evidence_id === evidenceId, 'publication-conflict');
    if (!row.publication_evidence_id) db.prepare('UPDATE reservation SET publication_evidence_id = ? WHERE id = ?')
      .run(evidenceId, reservationId);
    return readback({ ...row, publication_evidence_id: evidenceId });
  });
}

function run(op?: string, directory?: string, key?: string) {
  check((op === 'reserve' || op === 'read' || op === 'observe' || op === 'confirm') && directory,
    'usage: <reserve|read|observe|confirm> <output-dir> [reservation-id]');
  const file = ledgerPath(directory);
  if (op === 'read') {
    check(key && existsSync(file), 'reservation-not-found');
    const db = new DatabaseSync(file, { readOnly: true });
    try {
      const row = getReservation(db, key);
      check(row, 'reservation-not-found');
      return readback(row);
    } finally {
      db.close();
    }
  }
  const input = JSON.parse(readFileSync(0, 'utf8'));
  check(input && typeof input === 'object' && !Array.isArray(input), 'invalid-command-input');
  const db = new DatabaseSync(file);
  try {
    db.exec(`PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS reservation (
        id TEXT PRIMARY KEY, request_json TEXT NOT NULL, digest TEXT NOT NULL,
        starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, publication_evidence_id TEXT
      ) STRICT;
      CREATE TABLE IF NOT EXISTS observation (
        evidence_id TEXT PRIMARY KEY, reservation_id TEXT NOT NULL REFERENCES reservation(id), observed_at INTEGER NOT NULL
      ) STRICT;`);
    return op === 'reserve' ? reserve(db, input) : publication(db, op, input);
  } finally {
    db.close();
  }
}

try {
  const [op, directory, key] = process.argv.slice(2);
  console.log(JSON.stringify(run(op, directory, key)));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
