import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createClient, type Client } from "@osdk/client";
import {
  BILLING_RAILS,
  CAMPAIGNS_SCHEMA,
  CATALOG_SCHEMA,
  EVIDENCE_STATUSES,
  EXECUTION_PLANES,
  GREEN_CROSS_POLICY,
  ONTOLOGY_API_NAME,
  OPERATION_STATUSES,
  PLACEMENT_TIERS,
  PROFILE_SCHEMA_V1,
  type ExecutionMode,
} from "./constants.mts";
import {
  $Actions,
  $Interfaces,
  $Objects,
  $ontologyRid,
  recordGrowthObservation,
  recordVerificationRun,
  registerCampaignRegistry,
  registerCatalogSnapshot,
  registerPlacementPolicy,
} from "./sdk/dist/index.js";

const osdkDir = import.meta.dirname;
const defaultRepoRoot = resolve(osdkDir, "..");

export const DEFAULT_METADATA_PATH = join(osdkDir, "ontology-metadata.json");
export const ONTOLOGY_RID = $ontologyRid;

const SHA256_HEX_RE = /^[0-9a-f]{64}$/;
const ISO_TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const FORBIDDEN_HOST_RE = /(^|\.)gftd(\.|$)/i;

const FORBIDDEN_CREDENTIAL_KEYS = new Set([
  "privatekey",
  "private_key",
  "passphrase",
  "rawpassphrase",
  "raw_passphrase",
  "secrettoken",
  "secret_token",
  "apikey",
  "api_key",
  "password",
  "accesstoken",
  "access_token",
  "clientsecret",
  "client_secret",
  "authorization",
  "bearer",
  "cookie",
]);

const SECRET_LEAK_PATTERNS: ReadonlyArray<{ name: string; re: RegExp }> = [
  { name: "postgres-uri", re: /postgres(?:ql)?:\/\/[^/\s]+:[^@\s]+@/i },
  { name: "github-pat", re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b/ },
  { name: "github-fine-grained-pat", re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { name: "aws-access-key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  {
    name: "private-key-pem",
    re: new RegExp(`-----${"BEGIN"} (?:RSA |EC |ED25519 |OPENSSH )?PRIVATE KEY-----`),
  },
  {
    name: "credential-assignment-marker",
    re: /\b(?:private[_-]?key|passphrase|secret[_-]?token|api[_-]?secret|signing[_-]?key|bearer[_-]?secret)\s*[:=]/i,
  },
  { name: "macos-keychain-cli", re: /\bsecurity\s+find-generic-password\b/i },
];

export type ActionApiName =
  | "register-campaign-registry"
  | "register-catalog-snapshot"
  | "register-placement-policy"
  | "record-growth-observation"
  | "record-verification-run";

type ActionBinding = {
  objectType:
    | "AdCampaignRegistry"
    | "AdCatalogSnapshot"
    | "AdPlacementPolicy"
    | "GrowthEvidenceObservation"
    | "VerificationRun";
  primaryKey: string;
};

export const ACTION_BINDINGS: Record<ActionApiName, ActionBinding> = {
  "register-campaign-registry": {
    objectType: "AdCampaignRegistry",
    primaryKey: "registryId",
  },
  "register-catalog-snapshot": {
    objectType: "AdCatalogSnapshot",
    primaryKey: "snapshotId",
  },
  "register-placement-policy": {
    objectType: "AdPlacementPolicy",
    primaryKey: "policyId",
  },
  "record-growth-observation": {
    objectType: "GrowthEvidenceObservation",
    primaryKey: "observationId",
  },
  "record-verification-run": {
    objectType: "VerificationRun",
    primaryKey: "runId",
  },
};

export type StoredObject = Record<string, unknown> & {
  __apiName: string;
  __primaryKey: string;
  __title: string;
};

export type StoreSnapshot = {
  objects: Record<string, Record<string, StoredObject>>;
};

export type FoundryValidationResult = {
  result: "VALID" | "INVALID";
  submissionCriteria: Array<{
    result: "VALID" | "INVALID";
    configuredFailureMessage?: string;
  }>;
  parameters: Record<string, unknown>;
};

export interface VerifiedStaticArtifacts {
  readonly ok: boolean;
  readonly repoRoot: string;
  readonly campaigns: {
    readonly schema: string;
    readonly sourceFile: string;
    readonly sourceVar: string;
    readonly inputsSha256: string;
    readonly generatedAt: string;
    readonly count: number;
    readonly withheld: number;
    readonly actualSha256: string;
    readonly sidecarSha256: string;
    readonly digestMatches: boolean;
  };
  readonly catalog: {
    readonly schema: string;
    readonly inputsSha256: string;
    readonly generatedAt: string;
    readonly campaigns: number;
    readonly slots: string[];
    readonly billing: string;
    readonly actualSha256: string;
    readonly sidecarSha256: string;
    readonly digestMatches: boolean;
  };
  readonly profile: {
    readonly profileId: string;
    readonly schemaVersion: string;
    readonly cronScripts: string[];
    readonly hasMithrilMts: boolean;
    readonly hasAnySh: boolean;
  };
  readonly errors: string[];
}

function sha256Buffer(bytes: Buffer | string): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function verifyStaticArtifacts(repoRoot: string = defaultRepoRoot): VerifiedStaticArtifacts {
  const errors: string[] = [];

  const campaignsBytes = readFileSync(join(repoRoot, "public/campaigns.json"));
  const campaignsActualSha = sha256Buffer(campaignsBytes);
  const campaignsSidecarSha =
    readFileSync(join(repoRoot, "public/campaigns.json.sha256"), "utf8").trim().split(/\s+/)[0] ??
    "";
  const campaignsJson = JSON.parse(campaignsBytes.toString("utf8")) as {
    schema?: string;
    source?: { file?: string; var?: string; inputsSha256?: string };
    generatedAt?: string;
    count?: number;
    withheld?: number;
  };
  const campaignsDigestMatches =
    SHA256_HEX_RE.test(campaignsSidecarSha) && campaignsActualSha === campaignsSidecarSha;
  if (!campaignsDigestMatches) {
    errors.push(
      `STATIC_DIGEST_MISMATCH: public/campaigns.json actual=${campaignsActualSha} != sidecar=${campaignsSidecarSha}`,
    );
  }

  const catalogBytes = readFileSync(join(repoRoot, "public/catalog.json"));
  const catalogActualSha = sha256Buffer(catalogBytes);
  const catalogSidecarSha =
    readFileSync(join(repoRoot, "public/catalog.json.sha256"), "utf8").trim().split(/\s+/)[0] ??
    "";
  const catalogJson = JSON.parse(catalogBytes.toString("utf8")) as {
    schema?: string;
    source?: { inputsSha256?: string };
    generatedAt?: string;
    campaigns?: number;
    slots?: string[];
    billing?: string;
  };
  const catalogDigestMatches =
    SHA256_HEX_RE.test(catalogSidecarSha) && catalogActualSha === catalogSidecarSha;
  if (!catalogDigestMatches) {
    errors.push(
      `STATIC_DIGEST_MISMATCH: public/catalog.json actual=${catalogActualSha} != sidecar=${catalogSidecarSha}`,
    );
  }

  const campaignsInputsSha = String(campaignsJson.source?.inputsSha256 ?? "");
  const catalogInputsSha = String(catalogJson.source?.inputsSha256 ?? "");
  if (campaignsInputsSha !== catalogInputsSha) {
    errors.push(
      `STATIC_INPUTS_SHA_DRIFT: campaigns inputsSha256=${campaignsInputsSha} != catalog inputsSha256=${catalogInputsSha}`,
    );
  }

  const itonamiEdn = readFileSync(
    join(repoRoot, "hermes/profiles/murakumo-adnetwork/itonami.edn"),
    "utf8",
  );
  const profileIdMatch = itonamiEdn.match(/:profile\/id\s+"([^"]+)"/);
  const schemaMatch = itonamiEdn.match(/:itonami\/schema\s+"([^"]+)"/);
  const profileId = profileIdMatch?.[1] ?? "";
  const profileSchemaVersion = schemaMatch?.[1] ?? "";
  if (profileSchemaVersion !== PROFILE_SCHEMA_V1) {
    errors.push(
      `PROFILE_SCHEMA_MISMATCH: expected "${PROFILE_SCHEMA_V1}", got "${profileSchemaVersion}"`,
    );
  }

  const cronJson = JSON.parse(
    readFileSync(join(repoRoot, "hermes/profiles/murakumo-adnetwork/cron/jobs.json"), "utf8"),
  ) as { jobs?: Array<{ script?: string }> };
  const cronScripts = (cronJson.jobs ?? [])
    .map((job) => String(job.script ?? ""))
    .filter((s) => s.length > 0);
  const hasMithrilMts = cronScripts.includes("mithril_growth_tick.mts");
  const hasAnySh = cronScripts.some((s) => s.endsWith(".sh"));
  if (!hasMithrilMts || hasAnySh) {
    errors.push(`CRON_SCRIPT_HYGIENE_FAILED: cronScripts=[${cronScripts.join(", ")}]`);
  }

  return {
    ok: errors.length === 0,
    repoRoot,
    campaigns: {
      schema: String(campaignsJson.schema ?? ""),
      sourceFile: String(campaignsJson.source?.file ?? ""),
      sourceVar: String(campaignsJson.source?.var ?? ""),
      inputsSha256: campaignsInputsSha,
      generatedAt: String(campaignsJson.generatedAt ?? ""),
      count: Number(campaignsJson.count ?? 0),
      withheld: Number(campaignsJson.withheld ?? 0),
      actualSha256: campaignsActualSha,
      sidecarSha256: campaignsSidecarSha,
      digestMatches: campaignsDigestMatches,
    },
    catalog: {
      schema: String(catalogJson.schema ?? ""),
      inputsSha256: catalogInputsSha,
      generatedAt: String(catalogJson.generatedAt ?? ""),
      campaigns: Number(catalogJson.campaigns ?? 0),
      slots: Array.isArray(catalogJson.slots) ? catalogJson.slots.map(String) : [],
      billing: String(catalogJson.billing ?? ""),
      actualSha256: catalogActualSha,
      sidecarSha256: catalogSidecarSha,
      digestMatches: catalogDigestMatches,
    },
    profile: {
      profileId,
      schemaVersion: profileSchemaVersion,
      cronScripts,
      hasMithrilMts,
      hasAnySh,
    },
    errors,
  };
}

export function assertSafeEndpoint(endpointUrl: string): void {
  const parsed = new URL(endpointUrl);
  if (FORBIDDEN_HOST_RE.test(parsed.hostname)) {
    throw new Error(`GREEN_CROSS_FORBIDDEN_HOST: refusing endpoint host "${parsed.hostname}"`);
  }
  const port = parsed.port ? Number.parseInt(parsed.port, 10) : parsed.protocol === "https:" ? 443 : 80;
  if (port === GREEN_CROSS_POLICY.reservedPort) {
    throw new Error(
      `RESERVED_PORT_8788: refusing to bind or interfere with port ${GREEN_CROSS_POLICY.reservedPort}`,
    );
  }
  if (parsed.hostname !== "127.0.0.1" && parsed.hostname !== "localhost" && parsed.hostname !== "::1") {
    throw new Error(
      `GREEN_CROSS_EGRESS_DENIED: ADR-2608130100 prohibits non-loopback OSDK endpoint "${parsed.hostname}"`,
    );
  }
}

export function computeActionDigest(
  actionApiName: ActionApiName,
  parameters: Record<string, unknown>,
): string {
  const canonicalEntries = Object.entries(parameters)
    .filter(
      ([k]) =>
        k !== "executionMode" &&
        k !== "validationDigest" &&
        k !== "dryRunVerified" &&
        k !== "status",
    )
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const payload = JSON.stringify({
    ontology: ONTOLOGY_API_NAME,
    action: actionApiName,
    parameters: Object.fromEntries(canonicalEntries),
  });
  return sha256Buffer(payload);
}

function scanSecrets(parameters: Record<string, unknown>): string[] {
  const failures: string[] = [];
  for (const [key, value] of Object.entries(parameters)) {
    if (FORBIDDEN_CREDENTIAL_KEYS.has(key.toLowerCase())) {
      failures.push(
        `ADR_0093_CREDENTIAL_FIELD_FORBIDDEN: parameter "${key}" is prohibited in OSDK objects/actions`,
      );
    }
    if (typeof value === "string") {
      for (const pattern of SECRET_LEAK_PATTERNS) {
        if (pattern.re.test(value)) {
          failures.push(
            `ADR_0093_SECRET_LEAK_DETECTED: parameter "${key}" matched forbidden pattern "${pattern.name}"`,
          );
        }
      }
      if (FORBIDDEN_HOST_RE.test(value)) {
        failures.push(`GREEN_CROSS_FORBIDDEN_HOST: parameter "${key}" references forbidden host`);
      }
    }
  }
  return failures;
}

function validateDomainParameters(
  actionApiName: ActionApiName,
  parameters: Record<string, unknown>,
  mode: ExecutionMode,
  objects: Record<string, Record<string, StoredObject>>,
  repoArtifacts?: VerifiedStaticArtifacts,
): string[] {
  const failures: string[] = [];
  const str = (key: string) => String(parameters[key] ?? "");
  const num = (key: string) => Number(parameters[key]);

  failures.push(...scanSecrets(parameters));

  if (parameters.egressPermitted !== false) {
    failures.push(
      "GREEN_CROSS_EGRESS_DENIED: ADR-2608130100 requires egressPermitted=false by default",
    );
  }
  if (str("executionMode") !== mode) {
    failures.push(`EXECUTION_MODE_MISMATCH: expected "${mode}", got "${str("executionMode")}"`);
  }
  if (mode === "VALIDATE_ONLY" && parameters.dryRunVerified !== false) {
    failures.push("DRY_RUN_FLAG_INVALID: dryRunVerified must be false during VALIDATE_ONLY");
  }
  if (mode === "VALIDATE_AND_EXECUTE" && parameters.dryRunVerified !== true) {
    failures.push("DRY_RUN_FLAG_INVALID: dryRunVerified must be true during VALIDATE_AND_EXECUTE");
  }
  if (!OPERATION_STATUSES.includes(str("status") as (typeof OPERATION_STATUSES)[number])) {
    failures.push(`INVALID_STATUS: "${str("status")}"`);
  }

  const binding = ACTION_BINDINGS[actionApiName];
  if (!str(binding.primaryKey).trim()) {
    failures.push(`MISSING_PRIMARY_KEY: "${binding.primaryKey}" must be non-empty`);
  }

  if (actionApiName === "register-campaign-registry") {
    if (str("schemaVersion") !== CAMPAIGNS_SCHEMA) {
      failures.push(`SCHEMA_MISMATCH: expected "${CAMPAIGNS_SCHEMA}", got "${str("schemaVersion")}"`);
    }
    if (!str("sourceFile").trim() || !str("sourceVar").trim()) {
      failures.push("MISSING_SOURCE_PROVENANCE: sourceFile and sourceVar are required");
    }
    for (const field of ["inputsSha256", "campaignsSha256", "sidecarSha256"] as const) {
      if (!SHA256_HEX_RE.test(str(field))) {
        failures.push(`INVALID_SHA256: ${field} must be 64 lowercase hex chars`);
      }
    }
    if (str("campaignsSha256") !== str("sidecarSha256")) {
      failures.push(
        `STATIC_DIGEST_MISMATCH: campaignsSha256 "${str("campaignsSha256")}" != sidecarSha256 "${str("sidecarSha256")}"`,
      );
    }
    if (repoArtifacts) {
      if (!repoArtifacts.campaigns.digestMatches) {
        failures.push("LIVE_STATIC_DIGEST_MISMATCH: public/campaigns.json sidecar check failed");
      }
      if (str("campaignsSha256") !== repoArtifacts.campaigns.actualSha256) {
        failures.push(
          `LIVE_CAMPAIGNS_SHA_DRIFT: provided "${str("campaignsSha256")}" != repo "${repoArtifacts.campaigns.actualSha256}"`,
        );
      }
      if (str("inputsSha256") !== repoArtifacts.campaigns.inputsSha256) {
        failures.push(
          `LIVE_INPUTS_SHA_DRIFT: provided "${str("inputsSha256")}" != repo "${repoArtifacts.campaigns.inputsSha256}"`,
        );
      }
    }
    if (!Number.isInteger(num("campaignCount")) || num("campaignCount") < 0) {
      failures.push("campaignCount must be a non-negative integer");
    }
    if (!Number.isInteger(num("withheldCount")) || num("withheldCount") < 0) {
      failures.push("withheldCount must be a non-negative integer");
    }
    if (!ISO_TS_RE.test(str("generatedAt")) || !ISO_TS_RE.test(str("verifiedAt"))) {
      failures.push("generatedAt and verifiedAt must be UTC ISO timestamps ending in Z");
    }
  } else if (actionApiName === "register-catalog-snapshot") {
    const registry = objects.AdCampaignRegistry?.[str("registryId")];
    if (!registry) {
      failures.push(`LINK_INTEGRITY_ERROR: AdCampaignRegistry "${str("registryId")}" not found`);
    }
    if (str("schemaVersion") !== CATALOG_SCHEMA) {
      failures.push(`SCHEMA_MISMATCH: expected "${CATALOG_SCHEMA}", got "${str("schemaVersion")}"`);
    }
    for (const field of ["inputsSha256", "catalogSha256", "sidecarSha256"] as const) {
      if (!SHA256_HEX_RE.test(str(field))) {
        failures.push(`INVALID_SHA256: ${field} must be 64 lowercase hex chars`);
      }
    }
    if (str("catalogSha256") !== str("sidecarSha256")) {
      failures.push(
        `STATIC_DIGEST_MISMATCH: catalogSha256 "${str("catalogSha256")}" != sidecarSha256 "${str("sidecarSha256")}"`,
      );
    }
    if (registry && str("inputsSha256") !== String(registry.inputsSha256 ?? "")) {
      failures.push(
        `INPUTS_SHA_DRIFT: catalog inputsSha256 "${str("inputsSha256")}" != registry "${String(registry.inputsSha256)}"`,
      );
    }
    if (repoArtifacts) {
      if (!repoArtifacts.catalog.digestMatches) {
        failures.push("LIVE_STATIC_DIGEST_MISMATCH: public/catalog.json sidecar check failed");
      }
      if (str("catalogSha256") !== repoArtifacts.catalog.actualSha256) {
        failures.push(
          `LIVE_CATALOG_SHA_DRIFT: provided "${str("catalogSha256")}" != repo "${repoArtifacts.catalog.actualSha256}"`,
        );
      }
    }
    if (!BILLING_RAILS.includes(str("billingRail") as (typeof BILLING_RAILS)[number])) {
      failures.push(`INVALID_BILLING_RAIL: "${str("billingRail")}"`);
    }
    if (!Number.isInteger(num("campaignCount")) || num("campaignCount") < 0) {
      failures.push("campaignCount must be a non-negative integer");
    }
    if (!Number.isInteger(num("slotCount")) || num("slotCount") < 0) {
      failures.push("slotCount must be a non-negative integer");
    }
    if (!ISO_TS_RE.test(str("generatedAt")) || !ISO_TS_RE.test(str("verifiedAt"))) {
      failures.push("generatedAt and verifiedAt must be UTC ISO timestamps ending in Z");
    }
  } else if (actionApiName === "register-placement-policy") {
    if (!objects.AdCampaignRegistry?.[str("registryId")]) {
      failures.push(`LINK_INTEGRITY_ERROR: AdCampaignRegistry "${str("registryId")}" not found`);
    }
    if (!str("slotName").trim()) {
      failures.push("slotName must be non-empty");
    }
    if (!PLACEMENT_TIERS.includes(str("tier") as (typeof PLACEMENT_TIERS)[number])) {
      failures.push(`INVALID_PLACEMENT_TIER: "${str("tier")}"`);
    }
    if (!BILLING_RAILS.includes(str("billingRail") as (typeof BILLING_RAILS)[number])) {
      failures.push(`INVALID_BILLING_RAIL: "${str("billingRail")}"`);
    }
    if (typeof parameters.houseFallbackEnabled !== "boolean") {
      failures.push("houseFallbackEnabled must be boolean");
    }
    if (str("profileSchemaVersion") !== PROFILE_SCHEMA_V1) {
      failures.push(
        `PROFILE_SCHEMA_MISMATCH: expected "${PROFILE_SCHEMA_V1}", got "${str("profileSchemaVersion")}"`,
      );
    }
    const cronScript = str("cronScriptName");
    if (!cronScript.endsWith(".mts") || cronScript.endsWith(".sh") || cronScript.endsWith(`.${"m"}js`)) {
      failures.push(
        `ZERO_SH_POLICY_VIOLATION: cronScriptName must be a .mts TypeScript script (got "${cronScript}")`,
      );
    }
    if (!ISO_TS_RE.test(str("verifiedAt"))) {
      failures.push("verifiedAt must be a UTC ISO timestamp ending in Z");
    }
  } else if (actionApiName === "record-growth-observation") {
    if (!objects.AdPlacementPolicy?.[str("policyId")]) {
      failures.push(`LINK_INTEGRITY_ERROR: AdPlacementPolicy "${str("policyId")}" not found`);
    }
    if (!str("summary").trim()) {
      failures.push("summary must be non-empty");
    }
    if (!EVIDENCE_STATUSES.includes(str("evidenceStatus") as (typeof EVIDENCE_STATUSES)[number])) {
      failures.push(`INVALID_EVIDENCE_STATUS: "${str("evidenceStatus")}"`);
    }
    if (str("evidenceStatus") !== "measured") {
      failures.push(
        `EVIDENCE_REFUSED: cannot persist growth observation with evidenceStatus="${str("evidenceStatus")}"`,
      );
    }
    if (!Number.isInteger(num("measureRowCount")) || num("measureRowCount") < 1) {
      failures.push(
        `EVIDENCE_FLOOR_ZERO_MEASURE: measureRowCount must be >= 1 (got ${String(parameters.measureRowCount)})`,
      );
    }
    if (parameters.evidenceFloorPassed !== true) {
      failures.push("EVIDENCE_FLOOR_FAILED: evidenceFloorPassed must be true");
    }
    if (parameters.unmeasuredNullVerified !== true) {
      failures.push(
        "UNMEASURED_NOT_NULL: unmeasuredNullVerified must be true (unmeasured values must remain null)",
      );
    }
    if (!Number.isInteger(num("advertiserLeads")) || num("advertiserLeads") < 0) {
      failures.push("advertiserLeads must be a non-negative integer");
    }
    if (!ISO_TS_RE.test(str("measuredAt")) || !ISO_TS_RE.test(str("recordedAt"))) {
      failures.push("measuredAt and recordedAt must be UTC ISO timestamps ending in Z");
    }
  } else if (actionApiName === "record-verification-run") {
    if (!objects.AdCampaignRegistry?.[str("registryId")]) {
      failures.push(`LINK_INTEGRITY_ERROR: AdCampaignRegistry "${str("registryId")}" not found`);
    }
    if (!EXECUTION_PLANES.includes(str("executionPlane") as (typeof EXECUTION_PLANES)[number])) {
      failures.push(`INVALID_EXECUTION_PLANE: "${str("executionPlane")}"`);
    }
    if (!SHA256_HEX_RE.test(str("sdkTreeSha256"))) {
      failures.push("sdkTreeSha256 must be 64 lowercase hex chars");
    }
    if (!SHA256_HEX_RE.test(str("sdkSha256"))) {
      failures.push("sdkSha256 must be 64 lowercase hex chars");
    }
    if (num("shellScriptCount") !== 0) {
      failures.push(
        `ZERO_SH_VIOLATION: shellScriptCount must be 0 (got ${String(parameters.shellScriptCount)})`,
      );
    }
    if (num("mjsFileCount") !== 0) {
      failures.push(
        `ZERO_MJS_VIOLATION: mjsFileCount must be 0 (got ${String(parameters.mjsFileCount)})`,
      );
    }
    if (parameters.hygieneClean !== true) {
      failures.push("HYGIENE_NOT_CLEAN: hygieneClean must be true");
    }
    if (parameters.staticDigestsMatch !== true) {
      failures.push("STATIC_DIGEST_PARITY_FAILED: staticDigestsMatch must be true");
    }
    if (!ISO_TS_RE.test(str("verifiedAt"))) {
      failures.push("verifiedAt must be a UTC ISO timestamp ending in Z");
    }
  }

  return failures;
}

type OntologyMetadataShape = {
  ontology: {
    rid: string;
    apiName: string;
    displayName: string;
    description: string;
  };
  objectTypes: Record<string, { objectType: { apiName: string; titleProperty: string } }>;
  actionTypes: Record<string, { apiName: string }>;
};

export interface AdServerOsdkRuntime {
  readonly client: Client;
  readonly ontologyRid: string;
  readonly endpointUrl: string;
  readonly requests: ReadonlyArray<{ method: string; path: string; body?: unknown }>;
  getSnapshot(): StoreSnapshot;
  hasValidationTicket(digest: string): boolean;
}

export function createAdServerOsdkRuntime(options?: {
  endpointUrl?: string;
  storagePath?: string;
  metadataPath?: string;
  token?: string;
  repoRoot?: string | false;
}): AdServerOsdkRuntime {
  const endpointUrl = options?.endpointUrl ?? "http://127.0.0.1:18935";
  assertSafeEndpoint(endpointUrl);

  const metadataPath = options?.metadataPath ?? DEFAULT_METADATA_PATH;
  const metadata = JSON.parse(readFileSync(metadataPath, "utf8")) as OntologyMetadataShape;
  const repoArtifacts =
    options?.repoRoot === false
      ? undefined
      : verifyStaticArtifacts(options?.repoRoot ?? defaultRepoRoot);

  const objects: Record<string, Record<string, StoredObject>> = {
    AdCampaignRegistry: {},
    AdCatalogSnapshot: {},
    AdPlacementPolicy: {},
    GrowthEvidenceObservation: {},
    VerificationRun: {},
  };

  if (options?.storagePath && existsSync(options.storagePath)) {
    const saved = JSON.parse(readFileSync(options.storagePath, "utf8")) as StoreSnapshot;
    for (const [typeName, entries] of Object.entries(saved.objects ?? {})) {
      objects[typeName] = { ...(objects[typeName] ?? {}), ...entries };
    }
  }

  const persist = () => {
    if (!options?.storagePath) return;
    mkdirSync(dirname(options.storagePath), { recursive: true });
    const tmpPath = `${options.storagePath}.${process.pid}.tmp`;
    writeFileSync(tmpPath, `${JSON.stringify({ objects }, null, 2)}\n`, "utf8");
    renameSync(tmpPath, options.storagePath);
  };

  const validationTickets = new Map<string, { actionApiName: string; validatedAt: string }>();
  const requests: Array<{ method: string; path: string; body?: unknown }> = [];

  const actionMetaByApiName = new Map<string, OntologyMetadataShape["actionTypes"][string]>();
  for (const [key, value] of Object.entries(metadata.actionTypes)) {
    actionMetaByApiName.set(key, value);
    actionMetaByApiName.set(value.apiName, value);
  }

  const jsonResponse = (payload: unknown, status = 200) =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { "content-type": "application/json" },
    });

  const fetchImpl: typeof fetch = async (input, init) => {
    const reqUrl = input instanceof Request ? input.url : String(input);
    const parsed = new URL(reqUrl);
    const pathname = parsed.pathname;
    const method = (input instanceof Request ? input.method : init?.method ?? "GET").toUpperCase();

    let rawBody = "";
    if (input instanceof Request) {
      rawBody = await input.clone().text();
    } else if (typeof init?.body === "string") {
      rawBody = init.body;
    }
    const parsedBody = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : undefined;
    requests.push({ method, path: pathname + parsed.search, body: parsedBody });

    if (method === "GET" && pathname === "/api/v2/ontologies") {
      return jsonResponse({ data: [metadata.ontology] });
    }

    const objMetaMatch = pathname.match(
      /^\/api\/v2\/ontologies\/[^/]+\/objectTypes\/([^/]+)\/fullMetadata$/,
    );
    if (method === "GET" && objMetaMatch) {
      const typeName = decodeURIComponent(objMetaMatch[1]);
      const objMeta = metadata.objectTypes[typeName];
      if (!objMeta) {
        return jsonResponse({ errorCode: "NOT_FOUND", errorName: "ObjectTypeNotFound" }, 404);
      }
      return jsonResponse(objMeta);
    }

    const actMetaMatch = pathname.match(/^\/api\/v2\/ontologies\/[^/]+\/actionTypes\/([^/]+)$/);
    if (method === "GET" && actMetaMatch) {
      const apiName = decodeURIComponent(actMetaMatch[1]);
      const actMeta = actionMetaByApiName.get(apiName);
      if (!actMeta) {
        return jsonResponse({ errorCode: "NOT_FOUND", errorName: "ActionTypeNotFound" }, 404);
      }
      return jsonResponse(actMeta);
    }

    const getObjMatch = pathname.match(/^\/api\/v2\/ontologies\/[^/]+\/objects\/([^/]+)\/([^/]+)$/);
    if (method === "GET" && getObjMatch) {
      const typeName = decodeURIComponent(getObjMatch[1]);
      const pk = decodeURIComponent(getObjMatch[2]);
      const record = objects[typeName]?.[pk];
      if (!record) {
        return jsonResponse({ errorCode: "NOT_FOUND", errorName: "ObjectNotFound" }, 404);
      }
      return jsonResponse(record);
    }

    if (method === "POST" && pathname.endsWith("/objectSets/loadObjects")) {
      const objectSet = parsedBody?.objectSet as Record<string, unknown> | undefined;
      const pageSize = typeof parsedBody?.pageSize === "number" ? parsedBody.pageSize : 100;
      let rows: StoredObject[] = [];

      if (objectSet?.type === "base" && typeof objectSet.objectType === "string") {
        rows = Object.values(objects[objectSet.objectType] ?? {});
      } else if (objectSet?.type === "filter") {
        const inner = objectSet.objectSet as Record<string, unknown> | undefined;
        const where = objectSet.where as
          | { type?: string; field?: string; value?: unknown }
          | undefined;
        if (inner?.type === "base" && typeof inner.objectType === "string") {
          rows = Object.values(objects[inner.objectType] ?? {});
          if (where?.type === "eq" && typeof where.field === "string") {
            rows = rows.filter((row) => row[where.field!] === where.value);
          }
        }
      } else if (objectSet?.type === "searchAround" && typeof objectSet.link === "string") {
        const link = objectSet.link;
        const inner = objectSet.objectSet as Record<string, unknown> | undefined;
        const filterIds = new Set<string>();
        if (inner?.type === "filter") {
          const where = inner.where as { type?: string; value?: unknown } | undefined;
          if (where?.type === "eq" && typeof where.value === "string") {
            filterIds.add(where.value);
          }
        }
        if (link === "catalogSnapshots") {
          rows = Object.values(objects.AdCatalogSnapshot ?? {}).filter(
            (row) => filterIds.size === 0 || filterIds.has(String(row.registryId ?? "")),
          );
        } else if (link === "placementPolicies") {
          rows = Object.values(objects.AdPlacementPolicy ?? {}).filter(
            (row) => filterIds.size === 0 || filterIds.has(String(row.registryId ?? "")),
          );
        } else if (link === "verificationRuns") {
          rows = Object.values(objects.VerificationRun ?? {}).filter(
            (row) => filterIds.size === 0 || filterIds.has(String(row.registryId ?? "")),
          );
        } else if (link === "growthObservations") {
          rows = Object.values(objects.GrowthEvidenceObservation ?? {}).filter(
            (row) => filterIds.size === 0 || filterIds.has(String(row.policyId ?? "")),
          );
        }
      }

      const slice = rows.slice(0, pageSize);
      return jsonResponse({
        data: slice,
        totalCount: String(rows.length),
      });
    }

    const applyMatch = pathname.match(/^\/api\/v2\/ontologies\/[^/]+\/actions\/([^/]+)\/apply$/);
    if (method === "POST" && applyMatch) {
      const rawActionName = decodeURIComponent(applyMatch[1]);
      const resolvedApiName =
        rawActionName in ACTION_BINDINGS
          ? (rawActionName as ActionApiName)
          : (Object.keys(ACTION_BINDINGS) as ActionApiName[]).find(
              (kebab) =>
                kebab.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase()) === rawActionName,
            );
      const binding: ActionBinding | undefined = resolvedApiName
        ? ACTION_BINDINGS[resolvedApiName]
        : undefined;
      if (!binding || !resolvedApiName) {
        return jsonResponse({ errorCode: "NOT_FOUND", errorName: "ActionTypeNotFound" }, 404);
      }

      const parameters = (parsedBody?.parameters ?? {}) as Record<string, unknown>;
      const reqOptions = (parsedBody?.options ?? {}) as { mode?: string; returnEdits?: string };
      const mode: ExecutionMode =
        reqOptions.mode === "VALIDATE_ONLY" ? "VALIDATE_ONLY" : "VALIDATE_AND_EXECUTE";

      const failures = validateDomainParameters(
        resolvedApiName,
        parameters,
        mode,
        objects,
        repoArtifacts,
      );
      const computedDigest = computeActionDigest(resolvedApiName, parameters);
      const providedDigest = String(parameters.validationDigest ?? "");
      if (providedDigest !== computedDigest) {
        failures.push(
          `VALIDATION_DIGEST_MISMATCH: expected "${computedDigest}", got "${providedDigest}"`,
        );
      }

      if (mode === "VALIDATE_AND_EXECUTE") {
        const ticket = validationTickets.get(computedDigest);
        if (!ticket || ticket.actionApiName !== resolvedApiName) {
          failures.push(
            "MISSING_VALIDATE_ONLY_TICKET: run VALIDATE_ONLY before VALIDATE_AND_EXECUTE",
          );
        }
      }

      const validation: FoundryValidationResult = {
        result: failures.length === 0 ? "VALID" : "INVALID",
        submissionCriteria:
          failures.length === 0
            ? [{ result: "VALID" }]
            : failures.map((msg) => ({ result: "INVALID", configuredFailureMessage: msg })),
        parameters: {},
      };

      if (mode === "VALIDATE_ONLY") {
        if (validation.result === "VALID") {
          validationTickets.set(computedDigest, {
            actionApiName: resolvedApiName,
            validatedAt: new Date().toISOString(),
          });
        }
        return jsonResponse({ validation });
      }

      if (validation.result === "INVALID") {
        return jsonResponse({ validation });
      }

      const objMeta = metadata.objectTypes[binding.objectType]?.objectType;
      const pk = String(parameters[binding.primaryKey] ?? "");
      const titleProp = objMeta?.titleProperty ?? binding.primaryKey;
      const stored: StoredObject = {
        ...parameters,
        __apiName: binding.objectType,
        __primaryKey: pk,
        __title: String(parameters[titleProp] ?? pk),
      };
      objects[binding.objectType][pk] = stored;
      persist();

      return jsonResponse({
        validation,
        edits: {
          type: "edits",
          edits: [{ type: "addObject", primaryKey: pk, objectType: binding.objectType }],
          addedObjectCount: 1,
          modifiedObjectsCount: 0,
          deletedObjectsCount: 0,
          addedLinksCount: 0,
          deletedLinksCount: 0,
        },
      });
    }

    return jsonResponse({ errorCode: "NOT_FOUND", errorName: "NotFound" }, 404);
  };

  const client = createClient(
    endpointUrl,
    $ontologyRid,
    async () => options?.token ?? "awai-adserver-local-osdk-token",
    undefined,
    fetchImpl,
  );

  return {
    client,
    ontologyRid: $ontologyRid,
    endpointUrl,
    requests,
    getSnapshot: () => structuredClone({ objects }),
    hasValidationTicket: (digest: string) => validationTickets.has(digest),
  };
}

export type GovernedExecutionResult = {
  executionMode: ExecutionMode;
  actionApiName: ActionApiName;
  validationDigest: string;
  validationResult: "VALID" | "INVALID";
  executed: boolean;
  receiptId: string;
  failureMessages: string[];
};

const ACTION_DEF_BY_API_NAME = {
  "register-campaign-registry": registerCampaignRegistry,
  "register-catalog-snapshot": registerCatalogSnapshot,
  "register-placement-policy": registerPlacementPolicy,
  "record-growth-observation": recordGrowthObservation,
  "record-verification-run": recordVerificationRun,
} as const;

export async function runGovernedAction(
  runtime: AdServerOsdkRuntime,
  actionApiName: ActionApiName,
  rawParameters: Record<string, unknown>,
  mode: ExecutionMode,
): Promise<GovernedExecutionResult> {
  const actionDef = ACTION_DEF_BY_API_NAME[actionApiName];
  const digest = computeActionDigest(actionApiName, rawParameters);
  const validationDigest =
    typeof rawParameters.validationDigest === "string" &&
    SHA256_HEX_RE.test(rawParameters.validationDigest)
      ? rawParameters.validationDigest
      : digest;

  const preflightFailures = scanSecrets(rawParameters);
  if (preflightFailures.length > 0) {
    return {
      executionMode: mode,
      actionApiName,
      validationDigest,
      validationResult: "INVALID",
      executed: false,
      receiptId: `${ONTOLOGY_API_NAME}:${actionApiName}:${mode === "VALIDATE_ONLY" ? "validate" : "exec"}:${validationDigest.slice(0, 12)}`,
      failureMessages: preflightFailures,
    };
  }

  const parameters: Record<string, unknown> = {
    ...rawParameters,
    executionMode: mode,
    validationDigest,
  };

  const actionClient = runtime.client(actionDef as never) as unknown as {
    applyAction: (
      params: Record<string, unknown>,
      options: { $validateOnly?: boolean; $returnEdits?: boolean },
    ) => Promise<
      | FoundryValidationResult
      | {
          validation?: FoundryValidationResult;
          type?: string;
        }
    >;
  };

  if (mode === "VALIDATE_ONLY") {
    const resp = await actionClient.applyAction(parameters, { $validateOnly: true });
    const validation: FoundryValidationResult =
      resp && "result" in resp
        ? resp
        : resp && "validation" in resp && resp.validation
          ? resp.validation
          : {
              result: "INVALID",
              submissionCriteria: [
                { result: "INVALID", configuredFailureMessage: "MISSING_VALIDATION_RESPONSE" },
              ],
              parameters: {},
            };
    const failureMessages = (validation.submissionCriteria ?? [])
      .filter((c) => c.result === "INVALID")
      .map((c) => c.configuredFailureMessage ?? "validation failed");
    return {
      executionMode: "VALIDATE_ONLY",
      actionApiName,
      validationDigest,
      validationResult: validation.result,
      executed: false,
      receiptId: `${ONTOLOGY_API_NAME}:${actionApiName}:validate:${validationDigest.slice(0, 12)}`,
      failureMessages,
    };
  }

  try {
    const resp = await actionClient.applyAction(parameters, { $returnEdits: true });
    const validation: FoundryValidationResult | undefined =
      resp && "result" in resp
        ? resp
        : resp && "validation" in resp
          ? resp.validation
          : undefined;
    if (validation && validation.result === "INVALID") {
      const failureMessages = (validation.submissionCriteria ?? [])
        .filter((c) => c.result === "INVALID")
        .map((c) => c.configuredFailureMessage ?? "execution rejected");
      return {
        executionMode: "VALIDATE_AND_EXECUTE",
        actionApiName,
        validationDigest,
        validationResult: "INVALID",
        executed: false,
        receiptId: `${ONTOLOGY_API_NAME}:${actionApiName}:exec:${validationDigest.slice(0, 12)}`,
        failureMessages,
      };
    }
    return {
      executionMode: "VALIDATE_AND_EXECUTE",
      actionApiName,
      validationDigest,
      validationResult: "VALID",
      executed: true,
      receiptId: `${ONTOLOGY_API_NAME}:${actionApiName}:exec:${validationDigest.slice(0, 12)}`,
      failureMessages: [],
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return {
      executionMode: "VALIDATE_AND_EXECUTE",
      actionApiName,
      validationDigest,
      validationResult: "INVALID",
      executed: false,
      receiptId: `${ONTOLOGY_API_NAME}:${actionApiName}:exec:${validationDigest.slice(0, 12)}`,
      failureMessages: [msg],
    };
  }
}

export async function executeWithGovernance(
  runtime: AdServerOsdkRuntime,
  actionApiName: ActionApiName,
  baseParameters: Record<string, unknown>,
  targetMode: ExecutionMode,
): Promise<{
  validation: GovernedExecutionResult;
  execution?: GovernedExecutionResult;
}> {
  const validation = await runGovernedAction(
    runtime,
    actionApiName,
    {
      ...baseParameters,
      dryRunVerified: false,
      status: "validated",
    },
    "VALIDATE_ONLY",
  );

  if (targetMode === "VALIDATE_ONLY" || validation.validationResult !== "VALID") {
    return { validation };
  }

  const execution = await runGovernedAction(
    runtime,
    actionApiName,
    {
      ...baseParameters,
      dryRunVerified: true,
      validationDigest: validation.validationDigest,
      status: "verified",
    },
    "VALIDATE_AND_EXECUTE",
  );

  return { validation, execution };
}

export { $Actions, $Interfaces, $Objects, $ontologyRid };
