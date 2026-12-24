// Fixed-price sponsor placements (AWAI-331): the one gate between a reviewed
// application and an ad that is shown.
//
//   node scripts/sponsor-placements.mts check
//       refuse the campaign list when an active row has no placement record
//   node scripts/sponsor-placements.mts terms <placement.json>
//       print the digest the owner approves
//   node scripts/sponsor-placements.mts add <placement.json> [--execute]
//       check one placement against the public review log, then record it
//
// The records live in sponsors/placements.json and are public. A record says
// what was shown, where, for how long and at what fixed price. It never counts
// views or clicks. "Approved" by the review means the text may be shown; it is
// not a price agreement. Price, period and prepayment are the owner's approval,
// bound to these exact terms by their digest.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

export const SCHEMA = "awai.adserver.sponsor-placements.v1";
export const REVIEW_LOG = "https://murakumo.cloud/advertise/review/events.json";
export const SLOTS = ["go-sidebar"];
export const RECORDS = "sponsors/placements.json";

export interface Creative { readonly org: string; readonly url: string; readonly creative: string }
export interface Terms {
  readonly slot: string;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly fixedPriceUsdcMicros: number;
  readonly prepaidUsdcMicros: number;
}
export interface Placement {
  readonly campaignId: string;
  readonly ad: Creative;
  readonly terms: Terms;
  readonly review: { readonly caseId: string; readonly eventId: string; readonly inputSha256: string; readonly policyVersion: string };
  readonly ownerApproval: { readonly termsDigest: string; readonly approvedAt: string; readonly ref: string };
}
export interface ReviewEvent { readonly case_id: string; readonly event_id: string; readonly verdict: string; readonly input_sha256: string; readonly policy_version: string; readonly at: string }

const sha256 = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");
const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const instant = (text: unknown): number => (typeof text === "string" && UTC.test(text) ? Date.parse(text) : NaN);
const amount = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;

/** The digest the review publishes for an ad: the same three fields, in the same order. */
export const adDigest = (ad: Creative): string => sha256(JSON.stringify({ org: ad.org, url: ad.url, creative: ad.creative }));

/** What the owner approves: this ad, in this slot, for this period, at this price. */
export const termsDigest = (p: Pick<Placement, "campaignId" | "ad" | "terms">): string =>
  sha256(JSON.stringify([SCHEMA, p.campaignId, adDigest(p.ad), p.terms.slot, p.terms.startsAt, p.terms.endsAt,
    p.terms.fixedPriceUsdcMicros, p.terms.prepaidUsdcMicros]));

/** Reasons a placement may not be recorded; empty when it may. */
export function problems(p: Placement, events: readonly ReviewEvent[], recorded: readonly Placement[] = []): string[] {
  const out: string[] = [];
  const t = p.terms;
  if (!/^[a-z0-9][a-z0-9-]{2,62}$/.test(p.campaignId ?? "")) out.push("campaign-id-malformed");
  if (!SLOTS.includes(t.slot)) out.push("slot-unknown");
  const start = instant(t.startsAt); const end = instant(t.endsAt);
  if (!(start < end)) out.push("period-malformed");
  if (!amount(t.fixedPriceUsdcMicros)) out.push("price-malformed");
  if (!amount(t.prepaidUsdcMicros) || t.prepaidUsdcMicros > t.fixedPriceUsdcMicros) out.push("prepayment-malformed");
  if (Object.values(p.ad).some((v) => typeof v !== "string" || v.includes("@"))) out.push("ad-malformed-or-personal");
  const event = events.find((e) => e.case_id === p.review.caseId && e.event_id === p.review.eventId);
  if (!event) out.push("review-not-in-public-log");
  else {
    if (event.verdict !== "approved") out.push("review-not-approved");
    if (event.input_sha256 !== adDigest(p.ad) || p.review.inputSha256 !== event.input_sha256) out.push("ad-differs-from-reviewed-text");
    if (event.policy_version !== p.review.policyVersion) out.push("review-policy-differs");
    // A later review of the same application replaces the earlier one.
    if (events.some((e) => e.case_id === event.case_id && Date.parse(e.at) > Date.parse(event.at) && e.verdict !== "approved")) out.push("review-superseded");
  }
  if (p.ownerApproval?.termsDigest !== termsDigest(p)) out.push("owner-approval-missing-or-for-other-terms");
  if (Number.isNaN(instant(p.ownerApproval?.approvedAt)) || !/^https:\/\//.test(p.ownerApproval?.ref ?? "")) out.push("owner-approval-has-no-record");
  for (const other of recorded) {
    if (other.campaignId === p.campaignId) out.push("campaign-id-already-recorded");
    if (other.terms.slot === t.slot && start < instant(other.terms.endsAt) && instant(other.terms.startsAt) < end) out.push("slot-already-taken");
  }
  return out;
}

interface Campaign { readonly id: string; readonly advertiser?: string; readonly status?: string; readonly creative?: Record<string, unknown>; readonly targeting?: { readonly placements?: readonly string[] } }

/** Active campaign rows that no placement record covers, with the reason. */
export function uncovered(campaigns: readonly Campaign[], recorded: readonly Placement[]): string[] {
  return campaigns.filter((c) => c.status !== "paused").flatMap((c) => {
    const p = recorded.find((r) => r.campaignId === c.id);
    if (!p) return [`${c.id}: no placement record`];
    if (p.ownerApproval.termsDigest !== termsDigest(p)) return [`${c.id}: record changed after the owner approved it`];
    const same = c.advertiser === p.ad.org && c.creative?.["copy"] === p.ad.creative && c.creative?.["click-url"] === p.ad.url;
    const slots = c.targeting?.placements ?? [];
    return same && slots.length === 1 && slots[0] === p.terms.slot ? [] : [`${c.id}: shown ad or slot differs from its record`];
  });
}

async function publicReviewLog(): Promise<ReviewEvent[]> {
  const all: ReviewEvent[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < 200; page++) {
    const res = await fetch(cursor ? `${REVIEW_LOG}?cursor=${encodeURIComponent(cursor)}` : REVIEW_LOG, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`review log answered ${res.status}`);
    const body = await res.json() as { events: ReviewEvent[]; cursor?: string | null };
    all.push(...body.events);
    cursor = body.cursor ?? null;
    if (!cursor) return all;
  }
  throw new Error("review log has more pages than this tool reads");
}

async function main([command, file, ...flags]: string[]): Promise<number> {
  const root = resolve(import.meta.dirname, "..");
  const records = JSON.parse(readFileSync(join(root, RECORDS), "utf8")) as { schema: string; placements: Placement[] };
  if (records.schema !== SCHEMA) throw new Error(`${RECORDS}: unexpected schema`);
  if (command === "check") {
    const { campaigns } = JSON.parse(readFileSync(join(root, "public/campaigns.json"), "utf8")) as { campaigns: Campaign[] };
    const bad = uncovered(campaigns, records.placements);
    console.log(JSON.stringify({ ok: bad.length === 0, campaigns: campaigns.length, placements: records.placements.length, problems: bad }));
    return bad.length === 0 ? 0 : 1;
  }
  if ((command !== "terms" && command !== "add") || !file) { console.error("usage: check | terms <file> | add <file> [--execute]"); return 2; }
  const p = JSON.parse(readFileSync(file, "utf8")) as Placement;
  if (command === "terms") { console.log(termsDigest(p)); return 0; }
  const bad = problems(p, await publicReviewLog(), records.placements);
  const write = bad.length === 0 && flags.includes("--execute");
  if (write) writeFileSync(join(root, RECORDS), `${JSON.stringify({ schema: SCHEMA, placements: [...records.placements, p] }, null, 2)}\n`);
  console.log(JSON.stringify({ ok: bad.length === 0, recorded: write, problems: bad }));
  return bad.length === 0 ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) process.exitCode = await main(process.argv.slice(2));
