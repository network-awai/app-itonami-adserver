import assert from "node:assert/strict";
import { test } from "node:test";
import { adDigest, problems, termsDigest, uncovered, type Placement, type ReviewEvent } from "../scripts/sponsor-placements.mts";

const ad = { org: "Example Bakery", url: "https://example.com/", creative: "自家製パンを毎朝焼いています" };
const terms = { slot: "go-sidebar", startsAt: "2027-01-01T00:00:00Z", endsAt: "2027-02-01T00:00:00Z", fixedPriceUsdcMicros: 10_000_000, prepaidUsdcMicros: 10_000_000 };
const event: ReviewEvent = { case_id: "review-1", event_id: "e1", verdict: "approved", input_sha256: adDigest(ad), policy_version: "v2", at: "2026-12-25T00:00:00Z" };
const make = (over: Partial<Placement> = {}): Placement => {
  const base = { campaignId: "example-bakery", ad, terms, review: { caseId: "review-1", eventId: "e1", inputSha256: adDigest(ad), policyVersion: "v2" }, ...over };
  return { ...base, ownerApproval: over.ownerApproval ?? { termsDigest: termsDigest(base), approvedAt: "2026-12-26T00:00:00Z", ref: "https://example.com/approval" } };
};
const row = (over = {}) => ({ id: "example-bakery", advertiser: ad.org, status: "active", creative: { copy: ad.creative, "click-url": ad.url }, targeting: { placements: ["go-sidebar"] }, ...over });

test("a reviewed ad with the owner's approval of its terms is accepted", () => {
  assert.deepEqual(problems(make(), [event]), []);
  assert.deepEqual(uncovered([row()], [make()]), []);
});

test("the digest is the one the review publishes", () => {
  // printed by ads_review.cljk: sha256 of JSON {org,url,creative}
  assert.equal(adDigest({ org: "Example", url: "https://example.com", creative: "Ordinary service" }),
    "fbefcdb9cddfb8aec12c75474c70b06cc7fb8534155e6b37276dbecdb144dc96");
});

test("nothing is accepted without a matching public review", () => {
  assert.ok(problems(make(), []).includes("review-not-in-public-log"));
  for (const verdict of ["rejected", "needs_revision", "retry_pending"])
    assert.ok(problems(make(), [{ ...event, verdict }]).includes("review-not-approved"));
  assert.ok(problems(make({ ad: { ...ad, creative: "必ず痩せる" } }), [event]).includes("ad-differs-from-reviewed-text"));
  assert.ok(problems(make(), [event, { ...event, event_id: "e2", verdict: "rejected", at: "2026-12-26T00:00:00Z" }]).includes("review-superseded"));
});

test("a review is not a price agreement, and an approval covers only its own terms", () => {
  const none = make({ ownerApproval: { termsDigest: "", approvedAt: "", ref: "" } });
  assert.ok(problems(none, [event]).includes("owner-approval-missing-or-for-other-terms"));
  const approved = make();
  for (const change of [{ endsAt: "2027-03-01T00:00:00Z" }, { fixedPriceUsdcMicros: 1, prepaidUsdcMicros: 1 }, { prepaidUsdcMicros: 0 }])
    assert.ok(problems({ ...approved, terms: { ...terms, ...change } }, [event]).includes("owner-approval-missing-or-for-other-terms"));
});

test("a slot holds one ad at a time; back to back is fine", () => {
  const other = (startsAt: string, endsAt: string) => make({ campaignId: "other-shop", terms: { ...terms, startsAt, endsAt } });
  assert.ok(problems(other("2027-01-31T00:00:00Z", "2027-03-01T00:00:00Z"), [event], [make()]).includes("slot-already-taken"));
  assert.deepEqual(problems(other("2027-02-01T00:00:00Z", "2027-03-01T00:00:00Z"), [event], [make()]), []);
});

test("an active campaign without its exact record stops the build", () => {
  assert.equal(uncovered([row()], []).length, 1);
  assert.equal(uncovered([row({ status: undefined })], []).length, 1);
  assert.equal(uncovered([row({ creative: { copy: "changed", "click-url": ad.url } })], [make()]).length, 1);
  assert.equal(uncovered([row({ targeting: { placements: ["go-sidebar", "go-wait"] } })], [make()]).length, 1);
  const edited = { ...make(), terms: { ...terms, endsAt: "2028-01-01T00:00:00Z" } };
  assert.equal(uncovered([row()], [edited]).length, 1);
  assert.deepEqual(uncovered([row({ status: "paused" })], []), []);
});
