import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { runHygieneCheck } from "../scripts/check-hygiene.mts";
import { verifySdkManifestIntegrity } from "./cli.mts";
import { ONTOLOGY_API_NAME, ONTOLOGY_RID } from "./constants.mts";
import {
  $Actions,
  $Interfaces,
  $Objects,
  assertSafeEndpoint,
  createAdServerOsdkRuntime,
  executeWithGovernance,
  runGovernedAction,
  verifyStaticArtifacts,
} from "./runtime.mts";

const repoRoot = resolve(import.meta.dirname, "..");
const NOW_ISO = "2026-12-12T05:00:00.000Z";

test("SDK manifest integrity and ontology exports match schema specification", async () => {
  const manifest = await verifySdkManifestIntegrity();
  assert.equal(manifest.ontologyRid, ONTOLOGY_RID);
  assert.equal(manifest.ontologyApiName, ONTOLOGY_API_NAME);
  assert.match(manifest.sdkTreeSha256, /^[0-9a-f]{64}$/);
  assert.match(manifest.sdkSha256, /^[0-9a-f]{64}$/);
  assert.ok(manifest.fileCount >= 18);

  assert.deepEqual(Object.keys($Interfaces).sort(), ["AdServerGovernedArtifact"]);
  assert.deepEqual(Object.keys($Objects).sort(), [
    "AdCampaignRegistry",
    "AdCatalogSnapshot",
    "AdPlacementPolicy",
    "GrowthEvidenceObservation",
    "VerificationRun",
  ]);
  assert.deepEqual(Object.keys($Actions).sort(), [
    "recordGrowthObservation",
    "recordVerificationRun",
    "registerCampaignRegistry",
    "registerCatalogSnapshot",
    "registerPlacementPolicy",
  ]);
});

test("live repository hygiene and static campaigns/catalog SHA-256 sidecars pass", async () => {
  const hygiene = await runHygieneCheck({ repoRoot });
  assert.equal(hygiene.ok, true, `hygiene errors: ${hygiene.errors.join("; ")}`);
  assert.equal(hygiene.shellScripts.length, 0);
  assert.equal(hygiene.mjsFiles.length, 0);
  assert.equal(hygiene.rootForbiddenLockfiles.length, 0);
  assert.equal(hygiene.surface.packageManager, "pnpm@10.17.1");
  assert.equal(hygiene.surface.campaignsDigest.matches, true);
  assert.equal(hygiene.surface.catalogDigest.matches, true);

  const artifacts = verifyStaticArtifacts(repoRoot);
  assert.equal(artifacts.ok, true, `artifact errors: ${artifacts.errors.join("; ")}`);
  assert.equal(artifacts.campaigns.digestMatches, true);
  assert.equal(artifacts.catalog.digestMatches, true);
  assert.equal(artifacts.profile.schemaVersion, "cloud.itonami.profile.v1");
  assert.equal(artifacts.profile.hasMithrilMts, true);
  assert.equal(artifacts.profile.hasAnySh, false);
});

test("assertSafeEndpoint fails closed on reserved port 8788, gftd hosts, and remote egress", () => {
  assert.throws(() => assertSafeEndpoint("http://127.0.0.1:8788"), /RESERVED_PORT_8788/);
  assert.throws(() => assertSafeEndpoint("https://api.gftd.ai"), /GREEN_CROSS_FORBIDDEN_HOST/);
  assert.throws(() => assertSafeEndpoint("https://example.com"), /GREEN_CROSS_EGRESS_DENIED/);
  assert.doesNotThrow(() => assertSafeEndpoint("http://127.0.0.1:18935"));
});

test("all 5 OSDK actions pass VALIDATE_ONLY -> VALIDATE_AND_EXECUTE and persist cleanly", async () => {
  const tmpDir = mkdtempSync(join(tmpdir(), "adserver-osdk-test-"));
  const storagePath = join(tmpDir, "store.json");
  try {
    const manifest = await verifySdkManifestIntegrity();
    const artifacts = verifyStaticArtifacts(repoRoot);
    const runtime = createAdServerOsdkRuntime({ storagePath });

    const reg = await executeWithGovernance(
      runtime,
      "register-campaign-registry",
      {
        registryId: "reg-live-1",
        schemaVersion: artifacts.campaigns.schema,
        sourceFile: artifacts.campaigns.sourceFile,
        sourceVar: artifacts.campaigns.sourceVar,
        inputsSha256: artifacts.campaigns.inputsSha256,
        campaignsSha256: artifacts.campaigns.actualSha256,
        sidecarSha256: artifacts.campaigns.sidecarSha256,
        campaignCount: artifacts.campaigns.count,
        withheldCount: artifacts.campaigns.withheld,
        generatedAt: artifacts.campaigns.generatedAt,
        egressPermitted: false,
        verifiedAt: NOW_ISO,
      },
      "VALIDATE_AND_EXECUTE",
    );
    assert.equal(reg.validation.validationResult, "VALID");
    assert.equal(reg.execution?.validationResult, "VALID");
    assert.equal(reg.execution?.executed, true);

    const cat = await executeWithGovernance(
      runtime,
      "register-catalog-snapshot",
      {
        snapshotId: "cat-live-1",
        registryId: "reg-live-1",
        schemaVersion: artifacts.catalog.schema,
        inputsSha256: artifacts.catalog.inputsSha256,
        catalogSha256: artifacts.catalog.actualSha256,
        sidecarSha256: artifacts.catalog.sidecarSha256,
        campaignCount: artifacts.catalog.campaigns,
        slotCount: artifacts.catalog.slots.length,
        billingRail: "usdc-base-x402",
        generatedAt: artifacts.catalog.generatedAt,
        egressPermitted: false,
        verifiedAt: NOW_ISO,
      },
      "VALIDATE_AND_EXECUTE",
    );
    assert.equal(cat.validation.validationResult, "VALID");
    assert.equal(cat.execution?.executed, true);

    const pol = await executeWithGovernance(
      runtime,
      "register-placement-policy",
      {
        policyId: "pol-go-wait-1",
        registryId: "reg-live-1",
        slotName: "go-wait",
        tier: "general",
        billingRail: "usdc-base-x402",
        houseFallbackEnabled: true,
        profileId: "murakumo-adnetwork",
        profileSchemaVersion: "cloud.itonami.profile.v1",
        cronScriptName: "mithril_growth_tick.mts",
        egressPermitted: false,
        verifiedAt: NOW_ISO,
      },
      "VALIDATE_AND_EXECUTE",
    );
    assert.equal(pol.validation.validationResult, "VALID");
    assert.equal(pol.execution?.executed, true);

    const obs = await executeWithGovernance(
      runtime,
      "record-growth-observation",
      {
        observationId: "obs-1",
        policyId: "pol-go-wait-1",
        summary: "The live Murakumo ad-network evidence probe completed with MEASURE rows.",
        evidenceStatus: "measured",
        measureRowCount: 4,
        advertiserLeads: 2,
        unmeasuredNullVerified: true,
        evidenceFloorPassed: true,
        measuredAt: NOW_ISO,
        egressPermitted: false,
        recordedAt: NOW_ISO,
      },
      "VALIDATE_AND_EXECUTE",
    );
    assert.equal(obs.validation.validationResult, "VALID");
    assert.equal(obs.execution?.executed, true);

    const run = await executeWithGovernance(
      runtime,
      "record-verification-run",
      {
        runId: "verify-1",
        registryId: "reg-live-1",
        executionPlane: "awai-vm-linux",
        sdkTreeSha256: manifest.sdkTreeSha256,
        sdkSha256: manifest.sdkSha256,
        shellScriptCount: 0,
        mjsFileCount: 0,
        hygieneClean: true,
        staticDigestsMatch: true,
        egressPermitted: false,
        verifiedAt: NOW_ISO,
      },
      "VALIDATE_AND_EXECUTE",
    );
    assert.equal(run.validation.validationResult, "VALID");
    assert.equal(run.execution?.executed, true);

    const reloaded = createAdServerOsdkRuntime({ storagePath });
    const snap = reloaded.getSnapshot();
    assert.equal(Object.keys(snap.objects.AdCampaignRegistry).length, 1);
    assert.equal(Object.keys(snap.objects.AdCatalogSnapshot).length, 1);
    assert.equal(Object.keys(snap.objects.AdPlacementPolicy).length, 1);
    assert.equal(Object.keys(snap.objects.GrowthEvidenceObservation).length, 1);
    assert.equal(Object.keys(snap.objects.VerificationRun).length, 1);
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("fail-closed rejections: missing VALIDATE_ONLY ticket, unreviewed egress, secret leak, digest mismatch, zero-MEASURE, unmeasured-not-null, non-zero .sh/.mjs", async () => {
  const artifacts = verifyStaticArtifacts(repoRoot);
  const manifest = await verifySdkManifestIntegrity();
  const runtime = createAdServerOsdkRuntime();

  const validRegistryBase = {
    registryId: "reg-guard-1",
    schemaVersion: artifacts.campaigns.schema,
    sourceFile: artifacts.campaigns.sourceFile,
    sourceVar: artifacts.campaigns.sourceVar,
    inputsSha256: artifacts.campaigns.inputsSha256,
    campaignsSha256: artifacts.campaigns.actualSha256,
    sidecarSha256: artifacts.campaigns.sidecarSha256,
    campaignCount: artifacts.campaigns.count,
    withheldCount: artifacts.campaigns.withheld,
    generatedAt: artifacts.campaigns.generatedAt,
    egressPermitted: false,
    verifiedAt: NOW_ISO,
  };

  // 1. Direct VALIDATE_AND_EXECUTE without prior VALIDATE_ONLY ticket
  const noTicket = await runGovernedAction(
    runtime,
    "register-campaign-registry",
    { ...validRegistryBase, dryRunVerified: true, status: "verified" },
    "VALIDATE_AND_EXECUTE",
  );
  assert.equal(noTicket.validationResult, "INVALID");
  assert.equal(noTicket.executed, false);
  assert.ok(noTicket.failureMessages.some((m) => m.includes("MISSING_VALIDATE_ONLY_TICKET")));

  // 2. Unreviewed egress (ADR-2608130100)
  const badEgress = await executeWithGovernance(
    runtime,
    "register-campaign-registry",
    { ...validRegistryBase, egressPermitted: true },
    "VALIDATE_ONLY",
  );
  assert.equal(badEgress.validation.validationResult, "INVALID");
  assert.ok(badEgress.validation.failureMessages.some((m) => m.includes("GREEN_CROSS_EGRESS_DENIED")));

  // 3. Secret leak in parameter value (ADR-0093)
  const leakedPat = `${"ghp"}_${"A1b2C3d4E5f6G7h8I9j0K1l2"}`;
  const badSecret = await executeWithGovernance(
    runtime,
    "register-campaign-registry",
    { ...validRegistryBase, sourceFile: leakedPat },
    "VALIDATE_ONLY",
  );
  assert.equal(badSecret.validation.validationResult, "INVALID");
  assert.ok(badSecret.validation.failureMessages.some((m) => m.includes("ADR_0093_SECRET_LEAK_DETECTED")));

  // 4. Static campaigns digest mismatch
  const badDigest = await executeWithGovernance(
    runtime,
    "register-campaign-registry",
    { ...validRegistryBase, sidecarSha256: "0".repeat(64) },
    "VALIDATE_ONLY",
  );
  assert.equal(badDigest.validation.validationResult, "INVALID");
  assert.ok(badDigest.validation.failureMessages.some((m) => m.includes("STATIC_DIGEST_MISMATCH")));

  // Register valid parent registry + placement policy to test child guardrails
  const okReg = await executeWithGovernance(
    runtime,
    "register-campaign-registry",
    validRegistryBase,
    "VALIDATE_AND_EXECUTE",
  );
  assert.equal(okReg.execution?.executed, true);

  // 5. Reject .sh cronScriptName in placement policy
  const badCron = await executeWithGovernance(
    runtime,
    "register-placement-policy",
    {
      policyId: "pol-bad-sh",
      registryId: "reg-guard-1",
      slotName: "go-wait",
      tier: "general",
      billingRail: "usdc-base-x402",
      houseFallbackEnabled: true,
      profileId: "murakumo-adnetwork",
      profileSchemaVersion: "cloud.itonami.profile.v1",
      cronScriptName: "mithril_growth_tick.sh",
      egressPermitted: false,
      verifiedAt: NOW_ISO,
    },
    "VALIDATE_ONLY",
  );
  assert.equal(badCron.validation.validationResult, "INVALID");
  assert.ok(badCron.validation.failureMessages.some((m) => m.includes("ZERO_SH_POLICY_VIOLATION")));

  const okPol = await executeWithGovernance(
    runtime,
    "register-placement-policy",
    {
      policyId: "pol-guard-1",
      registryId: "reg-guard-1",
      slotName: "go-wait",
      tier: "general",
      billingRail: "usdc-base-x402",
      houseFallbackEnabled: true,
      profileId: "murakumo-adnetwork",
      profileSchemaVersion: "cloud.itonami.profile.v1",
      cronScriptName: "mithril_growth_tick.mts",
      egressPermitted: false,
      verifiedAt: NOW_ISO,
    },
    "VALIDATE_AND_EXECUTE",
  );
  assert.equal(okPol.execution?.executed, true);

  // 6. Zero MEASURE rows & unmeasured!=null rejected
  const zeroMeasure = await executeWithGovernance(
    runtime,
    "record-growth-observation",
    {
      observationId: "obs-zero",
      policyId: "pol-guard-1",
      summary: "Probe returned zero MEASURE rows.",
      evidenceStatus: "measured",
      measureRowCount: 0,
      advertiserLeads: 0,
      unmeasuredNullVerified: false,
      evidenceFloorPassed: false,
      measuredAt: NOW_ISO,
      egressPermitted: false,
      recordedAt: NOW_ISO,
    },
    "VALIDATE_ONLY",
  );
  assert.equal(zeroMeasure.validation.validationResult, "INVALID");
  assert.ok(
    zeroMeasure.validation.failureMessages.some((m) => m.includes("EVIDENCE_FLOOR_ZERO_MEASURE")),
  );
  assert.ok(zeroMeasure.validation.failureMessages.some((m) => m.includes("UNMEASURED_NOT_NULL")));

  // 7. Non-zero .sh or .mjs count rejected in verification run
  const badHygiene = await executeWithGovernance(
    runtime,
    "record-verification-run",
    {
      runId: "verify-bad",
      registryId: "reg-guard-1",
      executionPlane: "awai-vm-linux",
      sdkTreeSha256: manifest.sdkTreeSha256,
      sdkSha256: manifest.sdkSha256,
      shellScriptCount: 1,
      mjsFileCount: 1,
      hygieneClean: false,
      staticDigestsMatch: false,
      egressPermitted: false,
      verifiedAt: NOW_ISO,
    },
    "VALIDATE_ONLY",
  );
  assert.equal(badHygiene.validation.validationResult, "INVALID");
  assert.ok(badHygiene.validation.failureMessages.some((m) => m.includes("ZERO_SH_VIOLATION")));
  assert.ok(badHygiene.validation.failureMessages.some((m) => m.includes("ZERO_MJS_VIOLATION")));
});
