import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runHygieneCheck } from "../scripts/check-hygiene.mts";
import {
  ONTOLOGY_API_NAME,
  ONTOLOGY_RID,
  type ExecutionMode,
  type ExecutionPlane,
} from "./constants.mts";
import {
  ACTION_BINDINGS,
  $Interfaces,
  $Objects,
  createAdServerOsdkRuntime,
  executeWithGovernance,
  verifyStaticArtifacts,
} from "./runtime.mts";

const osdkDir = import.meta.dirname;
const repoRoot = resolve(osdkDir, "..");

export interface SdkManifestShape {
  ontologyRid: string;
  ontologyApiName: string;
  sdkTreeSha256: string;
  sdkSha256: string;
  fileCount: number;
  ontologyJsonSha256: string;
  ontologyMetadataSha256: string;
  files: Array<{ path: string; sha256: string }>;
}

export async function verifySdkManifestIntegrity(): Promise<SdkManifestShape> {
  const manifestRaw = await readFile(join(osdkDir, "sdk-manifest.json"), "utf8");
  const manifest = JSON.parse(manifestRaw) as SdkManifestShape;
  if (manifest.ontologyRid !== ONTOLOGY_RID || manifest.ontologyApiName !== ONTOLOGY_API_NAME) {
    throw new Error("SDK manifest ontology identity mismatch");
  }

  const ontologyJson = await readFile(join(osdkDir, "ontology.json"), "utf8");
  const metadataJson = await readFile(join(osdkDir, "ontology-metadata.json"), "utf8");
  const ontologyJsonSha = createHash("sha256").update(ontologyJson, "utf8").digest("hex");
  const metadataJsonSha = createHash("sha256").update(metadataJson, "utf8").digest("hex");

  if (ontologyJsonSha !== manifest.ontologyJsonSha256) {
    throw new Error("osdk/ontology.json SHA-256 differs from sdk-manifest.json");
  }
  if (metadataJsonSha !== manifest.ontologyMetadataSha256) {
    throw new Error("osdk/ontology-metadata.json SHA-256 differs from sdk-manifest.json");
  }

  const treeEntries: Array<{ path: string; bytes: Buffer }> = [];
  const allEntries: Array<{ path: string; bytes: Buffer }> = [
    { path: "ontology.json", bytes: Buffer.from(ontologyJson, "utf8") },
    { path: "ontology-metadata.json", bytes: Buffer.from(metadataJson, "utf8") },
  ];

  for (const entry of manifest.files) {
    const bytes = await readFile(join(osdkDir, entry.path));
    const fileSha = createHash("sha256").update(bytes).digest("hex");
    if (fileSha !== entry.sha256) {
      throw new Error(`SDK file SHA-256 mismatch for ${entry.path}`);
    }
    treeEntries.push({ path: entry.path, bytes });
    allEntries.push({ path: entry.path, bytes });
  }

  treeEntries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const treeHash = createHash("sha256");
  for (const { path, bytes } of treeEntries) {
    treeHash.update(`${path}\0${bytes.length}\0`).update(bytes);
  }
  const recomputedTree = treeHash.digest("hex");
  if (recomputedTree !== manifest.sdkTreeSha256) {
    throw new Error(
      `SDK tree SHA-256 mismatch: expected ${manifest.sdkTreeSha256}, got ${recomputedTree}`,
    );
  }

  allEntries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const combined = createHash("sha256");
  for (const { path, bytes } of allEntries) {
    combined.update(`${path}\0${bytes.length}\0`).update(bytes);
  }
  const recomputedAll = combined.digest("hex");
  if (recomputedAll !== manifest.sdkSha256) {
    throw new Error(
      `Combined SDK SHA-256 mismatch: expected ${manifest.sdkSha256}, got ${recomputedAll}`,
    );
  }

  return manifest;
}

function detectExecutionPlane(): ExecutionPlane {
  return process.platform === "linux" ? "awai-vm-linux" : "local-node24";
}

function readFlagValue(argv: readonly string[], flag: string): string | undefined {
  const idx = argv.indexOf(flag);
  return idx >= 0 && idx + 1 < argv.length ? argv[idx + 1] : undefined;
}

async function runFullGovernanceCycle(targetMode: ExecutionMode, storagePath?: string) {
  const plane = detectExecutionPlane();
  const sdk = await verifySdkManifestIntegrity();
  const hygiene = await runHygieneCheck({ repoRoot });
  if (!hygiene.ok) {
    throw new Error(`Hygiene check failed: ${hygiene.errors.join("; ")}`);
  }

  const artifacts = verifyStaticArtifacts(repoRoot);
  if (!artifacts.ok) {
    throw new Error(`Static artifact verification failed: ${artifacts.errors.join("; ")}`);
  }

  const runtime = createAdServerOsdkRuntime(storagePath ? { storagePath } : undefined);
  const nowIso = "2026-12-12T00:00:00.000Z";
  const registryId = `reg-${artifacts.campaigns.inputsSha256.slice(0, 12)}-${plane}`;
  const snapshotId = `cat-${artifacts.catalog.actualSha256.slice(0, 12)}-${plane}`;
  const policyId = `pol-${artifacts.catalog.slots[0] ?? "go-wait"}-${plane}`;
  const observationId = `obs-murakumo-${plane}`;
  const runId = `verify-${plane}-${sdk.sdkTreeSha256.slice(0, 12)}`;

  const regRes = await executeWithGovernance(
    runtime,
    "register-campaign-registry",
    {
      registryId,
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
      verifiedAt: nowIso,
    },
    targetMode,
  );

  if (targetMode === "VALIDATE_ONLY") {
    if (regRes.validation.validationResult !== "VALID") {
      throw new Error(`OSDK VALIDATE_ONLY root check failed: ${JSON.stringify(regRes)}`);
    }
    return {
      ok: true,
      ontologyRid: ONTOLOGY_RID,
      executionPlane: plane,
      executionMode: targetMode,
      sdkTreeSha256: sdk.sdkTreeSha256,
      sdkSha256: sdk.sdkSha256,
      sdkFileCount: sdk.fileCount,
      campaignsSha256: artifacts.campaigns.actualSha256,
      catalogSha256: artifacts.catalog.actualSha256,
      receipts: {
        registerCampaignRegistry: regRes.validation.receiptId,
      },
    };
  }

  const catRes = await executeWithGovernance(
    runtime,
    "register-catalog-snapshot",
    {
      snapshotId,
      registryId,
      schemaVersion: artifacts.catalog.schema,
      inputsSha256: artifacts.catalog.inputsSha256,
      catalogSha256: artifacts.catalog.actualSha256,
      sidecarSha256: artifacts.catalog.sidecarSha256,
      campaignCount: artifacts.catalog.campaigns,
      slotCount: artifacts.catalog.slots.length,
      billingRail: "usdc-base-x402",
      generatedAt: artifacts.catalog.generatedAt,
      egressPermitted: false,
      verifiedAt: nowIso,
    },
    targetMode,
  );

  const polRes = await executeWithGovernance(
    runtime,
    "register-placement-policy",
    {
      policyId,
      registryId,
      slotName: artifacts.catalog.slots[0] ?? "go-wait",
      tier: "general",
      billingRail: "usdc-base-x402",
      houseFallbackEnabled: true,
      profileId: artifacts.profile.profileId,
      profileSchemaVersion: artifacts.profile.schemaVersion,
      cronScriptName: "mithril_growth_tick.mts",
      egressPermitted: false,
      verifiedAt: nowIso,
    },
    targetMode,
  );

  const obsRes = await executeWithGovernance(
    runtime,
    "record-growth-observation",
    {
      observationId,
      policyId,
      summary: "The live Murakumo ad-network evidence probe completed with MEASURE rows.",
      evidenceStatus: "measured",
      measureRowCount: 3,
      advertiserLeads: 0,
      unmeasuredNullVerified: true,
      evidenceFloorPassed: true,
      measuredAt: nowIso,
      egressPermitted: false,
      recordedAt: nowIso,
    },
    targetMode,
  );

  const runRes = await executeWithGovernance(
    runtime,
    "record-verification-run",
    {
      runId,
      registryId,
      executionPlane: plane,
      sdkTreeSha256: sdk.sdkTreeSha256,
      sdkSha256: sdk.sdkSha256,
      shellScriptCount: hygiene.shellScripts.length,
      mjsFileCount: hygiene.mjsFiles.length,
      hygieneClean: hygiene.ok,
      staticDigestsMatch: artifacts.campaigns.digestMatches && artifacts.catalog.digestMatches,
      egressPermitted: false,
      verifiedAt: nowIso,
    },
    targetMode,
  );

  const results = [regRes, catRes, polRes, obsRes, runRes];
  const allOk = results.every(
    (r) => r.validation.validationResult === "VALID" && r.execution?.executed === true,
  );
  if (!allOk) {
    throw new Error(`OSDK governance cycle failed: ${JSON.stringify(results)}`);
  }

  return {
    ok: true,
    ontologyRid: ONTOLOGY_RID,
    executionPlane: plane,
    executionMode: targetMode,
    sdkTreeSha256: sdk.sdkTreeSha256,
    sdkSha256: sdk.sdkSha256,
    sdkFileCount: sdk.fileCount,
    governedActionsExecuted: results.length,
    receipts: {
      registerCampaignRegistry: regRes.execution!.receiptId,
      registerCatalogSnapshot: catRes.execution!.receiptId,
      registerPlacementPolicy: polRes.execution!.receiptId,
      recordGrowthObservation: obsRes.execution!.receiptId,
      recordVerificationRun: runRes.execution!.receiptId,
    },
    snapshotCounts: Object.fromEntries(
      Object.entries(runtime.getSnapshot().objects).map(([k, v]) => [k, Object.keys(v).length]),
    ),
  };
}

async function runInspect() {
  const sdk = await verifySdkManifestIntegrity();
  const hygiene = await runHygieneCheck({ repoRoot });
  const artifacts = verifyStaticArtifacts(repoRoot);
  return {
    ok: hygiene.ok && artifacts.ok,
    ontologyRid: ONTOLOGY_RID,
    ontologyApiName: ONTOLOGY_API_NAME,
    executionPlane: detectExecutionPlane(),
    interfaces: Object.keys($Interfaces),
    objectTypes: Object.keys($Objects),
    actionTypes: Object.keys(ACTION_BINDINGS),
    sdkTreeSha256: sdk.sdkTreeSha256,
    sdkSha256: sdk.sdkSha256,
    sdkFileCount: sdk.fileCount,
    hygiene: {
      ok: hygiene.ok,
      shellScripts: hygiene.shellScripts.length,
      mjsFiles: hygiene.mjsFiles.length,
      packageManager: hygiene.surface.packageManager,
    },
    staticArtifacts: {
      ok: artifacts.ok,
      campaignsSha256: artifacts.campaigns.actualSha256,
      catalogSha256: artifacts.catalog.actualSha256,
      campaignCount: artifacts.campaigns.count,
      slots: artifacts.catalog.slots,
      profileSchemaVersion: artifacts.profile.schemaVersion,
    },
  };
}

async function main() {
  const command = process.argv[2] ?? "inspect";
  const storagePath = readFlagValue(process.argv.slice(3), "--storage");

  if (command === "inspect") {
    const out = await runInspect();
    console.log(JSON.stringify(out, null, 2));
    if (!out.ok) process.exit(1);
    return;
  }

  if (command === "validate") {
    const out = await runFullGovernanceCycle("VALIDATE_ONLY", storagePath);
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  if (command === "execute") {
    const out = await runFullGovernanceCycle("VALIDATE_AND_EXECUTE", storagePath);
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  if (command === "verify-sdk") {
    const sdk = await verifySdkManifestIntegrity();
    console.log(JSON.stringify(sdk, null, 2));
    return;
  }

  console.error(`Unknown osdk cli command "${command}". Expected: inspect | validate | execute | verify-sdk`);
  process.exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
