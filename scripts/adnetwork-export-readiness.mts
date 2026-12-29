import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { uncovered, type Placement } from "./sponsor-placements.mts";

export const READINESS_REPORT_SCHEMA = "awai.adnetwork-export-readiness.v1";
export const CAMPAIGNS_SCHEMA = "awai.adserver.campaigns.v1";
export const CATALOG_SCHEMA = "awai.adserver.catalog.v1";
export const SPONSOR_PLACEMENTS_SCHEMA = "awai.adserver.sponsor-placements.v1";
export const SCOUT_EXPORT_SCHEMA = "awai.adnetwork-scout.public-export.v1";
export const SCOUT_EXPORT_FIELDS = [
  "network",
  "advertiserKey",
  "advertiserName",
  "evidenceUrl",
  "observedAt",
  "kind",
] as const;
export const SCOUT_MAX_RESPONSE_BYTES = 1_048_576;
export const SCOUT_MAX_ROWS = 10_000;
export const YATAVERSE_SNAPSHOT_V2_SCHEMA = "yataverse.b2.snapshot.v2";

const SHA256_HEX_RE = /^[0-9a-f]{64}$/;
const SIDECAR_RE = /^([0-9a-f]{64})  (.+)$/;
const NETWORK_RE = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const KEY_RE = /^(?=.{3,253}$)[a-z0-9-]+(\.[a-z0-9-]+)+(\/[A-Za-z0-9._~-]+)*$/;
const KIND_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const URL_RE = /^https:\/\/[A-Za-z0-9.-]+(:[0-9]{1,5})?(\/[^\s@]*)?$/;
const STAMP_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const SNAPSHOT_ID_RE = /^[0-9]{1,20}$/;
const SNAPSHOT_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TABLE_RE = /^[a-z0-9_]+\.[a-z0-9_]+$/;
const CID_RE = /^(?:bafk[a-z2-7]{20,}|bafy[a-z2-7]{20,}|Qm[1-9A-HJ-NP-Za-km-z]{44})$/;
const CONTROL_CHAR_RE = /[\x00-\x1f]/;
const FORBIDDEN_SNAPSHOT_KEY_RE =
  /^(?:token|secret|password|api[_-]?key|private[_-]?key|master[_-]?key|key[_-]?value|authorization|rows|advertisers|raw[_-]?json|rawRows|plaintext|records)$/i;
const SECRET_VALUE_MARKERS = ["Bearer ", "ghp_", "ops_", "CF_CATALOG_TOKEN="] as const;

export interface YataverseSnapshotMetadataV2 {
  readonly schema: typeof YATAVERSE_SNAPSHOT_V2_SCHEMA;
  readonly sourceRef?: string;
  readonly sourceFormat?: string;
  readonly table?: string;
  readonly snapshotId?: string;
  readonly snapshotDate?: string;
  readonly manifestCid: string;
  readonly manifestSha256: string;
  readonly fileCount?: number;
  readonly totalBytes?: number;
  readonly totalRecords: number;
  readonly encrypted: true;
  readonly cutover?: boolean;
  readonly bytesPlaneUrl?: string;
  readonly storageBackend?: "backblaze-b2";
  readonly b2BackedOnly: true;
  readonly r2Used: false;
  readonly fullTextBytesHeld: 0;
  readonly piiExcluded: true;
}

export const YATAVERSE_20260927_SNAPSHOT_METADATA: YataverseSnapshotMetadataV2 = {
  schema: "yataverse.b2.snapshot.v2",
  sourceRef:
    "com-junkawasaki/root:90-docs/storage/itonami-protected-cloud_itonami-adnetwork_advertiser-20260927.json",
  sourceFormat: "itonami-ipfs-table-snapshot-v1",
  table: "cloud_itonami.adnetwork_advertiser",
  snapshotId: "590850739748882904",
  snapshotDate: "2026-09-27",
  manifestCid: "bafkreifwld45f6gtsifzokcq7xuuuzhxiadcrxb7fdx5cwv6f5han5ltvy",
  manifestSha256: "b658f9d2f8d3920b972850fde94a64f7400628dc3f28efd15abe2f4e06f573ae",
  fileCount: 15,
  totalBytes: 100269,
  totalRecords: 247,
  encrypted: true,
  cutover: false,
  bytesPlaneUrl:
    "https://yataverse.com/ipfs/bafkreifwld45f6gtsifzokcq7xuuuzhxiadcrxb7fdx5cwv6f5han5ltvy",
  storageBackend: "backblaze-b2",
  b2BackedOnly: true,
  r2Used: false,
  fullTextBytesHeld: 0,
  piiExcluded: true,
};

export interface DigestCheck {
  readonly ok: boolean;
  readonly file: string;
  readonly sidecar: string;
  readonly exists: boolean;
  readonly sidecarExists: boolean;
  readonly expectedSha256: string | null;
  readonly actualSha256: string | null;
  readonly matches: boolean;
  readonly errors: readonly string[];
}

export interface CampaignRecord {
  readonly id: string;
  readonly advertiser?: string;
  readonly status?: string;
  readonly creative?: Record<string, unknown>;
  readonly targeting?: { readonly placements?: readonly string[] };
}

export interface CampaignsSurfaceReport {
  readonly ok: boolean;
  readonly schema: string | null;
  readonly generatedAt: string | null;
  readonly count: number | null;
  readonly withheld: number | null;
  readonly activeCount: number;
  readonly pausedCount: number;
  readonly campaignIds: readonly string[];
  readonly digest: DigestCheck;
  readonly errors: readonly string[];
}

export interface CatalogSurfaceReport {
  readonly ok: boolean;
  readonly schema: string | null;
  readonly generatedAt: string | null;
  readonly campaigns: number | null;
  readonly slots: readonly string[];
  readonly campaignsUrl: string | null;
  readonly catalogUrl: string | null;
  readonly digest: DigestCheck;
  readonly errors: readonly string[];
}

export interface SponsorPlacementsSurfaceReport {
  readonly ok: boolean;
  readonly schema: string | null;
  readonly placementCount: number;
  readonly uncoveredProblems: readonly string[];
  readonly errors: readonly string[];
}

export type ScoutExportStatus = "unpublished-404" | "published-valid" | "invalid";

export interface ScoutExportSurfaceReport {
  readonly ok: boolean;
  readonly status: ScoutExportStatus;
  readonly published: boolean;
  readonly readmeExists: boolean;
  readonly fileExists: boolean;
  readonly sidecarExists: boolean;
  readonly byteLength: number | null;
  readonly schema: string | null;
  readonly generatedAt: string | null;
  readonly snapshotId: string | null;
  readonly count: number | null;
  readonly withheld: number | null;
  readonly digest: DigestCheck | null;
  readonly errors: readonly string[];
}

export interface YataverseSnapshotValidation {
  readonly ok: boolean;
  readonly schema: string | null;
  readonly contractSha256: string | null;
  readonly metadata: YataverseSnapshotMetadataV2 | null;
  readonly errors: readonly string[];
}

export interface PythonCheckStatus {
  readonly provided: boolean;
  readonly exitCode: number | null;
  readonly tokenReady: boolean;
  readonly status: "tokenReady" | "blocked-403-requires-owner";
  readonly reasons: readonly string[];
}

export interface HumanStep {
  readonly id: "awai-3341-renew-cf-catalog-token";
  readonly issue: "AWAI-3341";
  readonly relatedIssues: readonly ["AWAI-4803", "AWAI-3335", "AWAI-3260"];
  readonly handanScope: "codex:AWAI-4803";
  readonly requiresOwner: true;
  readonly status: "pending-owner" | "satisfied";
  readonly requiredPermissions: readonly ["R2 Data Catalog: Read", "Workers R2 Storage: Read"];
  readonly writePathNote: string;
  readonly instruction: string;
  readonly precondition: string;
  readonly completionSignal: string;
  readonly doNotDoUntilSignal: string;
  readonly stopRule: string;
}

export type ReadinessStatus =
  | "invalid-surface"
  | "published-valid"
  | "token-ready-awaiting-export"
  | "blocked-403-requires-owner";

export interface ReadinessReport {
  readonly schema: typeof READINESS_REPORT_SCHEMA;
  readonly issue: "AWAI-4803";
  readonly relatedIssues: readonly ["AWAI-3341", "AWAI-3335", "AWAI-3260"];
  readonly handanScope: "codex:AWAI-4803";
  readonly ok: boolean;
  readonly readinessStatus: ReadinessStatus;
  readonly tokenReady: boolean;
  readonly requiresOwner: boolean;
  readonly campaigns: CampaignsSurfaceReport;
  readonly catalog: CatalogSurfaceReport;
  readonly sponsorPlacements: SponsorPlacementsSurfaceReport;
  readonly scoutExport: ScoutExportSurfaceReport;
  readonly yataverseSnapshot: YataverseSnapshotValidation;
  readonly pythonCheck: PythonCheckStatus;
  readonly humanStep: HumanStep;
  readonly reportDigest: string;
}

export interface ReadinessOptions {
  readonly repoRoot?: string;
  readonly snapshotMetadata?: unknown;
  readonly pythonCheckReport?: {
    readonly output: string;
    readonly exitCode: number;
  };
}

const defaultRepoRoot = resolve(import.meta.dirname, "..");

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonNegativeSafeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isPositiveSafeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => canonicalize(item));
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      const prop = value[key];
      if (prop !== undefined) {
        out[key] = canonicalize(prop);
      }
    }
    return out;
  }
  return value;
}

function sha256Hex(data: string | Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

function hasSecretMarker(text: string): boolean {
  return SECRET_VALUE_MARKERS.some((marker) => text.includes(marker));
}

function readJsonFile(fullPath: string): { ok: true; value: unknown } | { ok: false; error: string } {
  try {
    const raw = readFileSync(fullPath, "utf8");
    return { ok: true, value: JSON.parse(raw) as unknown };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `json-read-error:${msg}` };
  }
}

export function verifySha256Sidecar(
  repoRoot: string,
  fileRel: string,
  sidecarRel: string,
): DigestCheck {
  const filePath = join(repoRoot, fileRel);
  const sidecarPath = join(repoRoot, sidecarRel);
  const exists = existsSync(filePath);
  const sidecarExists = existsSync(sidecarPath);
  const errors: string[] = [];

  if (!exists) errors.push(`missing-file:${fileRel}`);
  if (!sidecarExists) errors.push(`missing-sidecar:${sidecarRel}`);

  const actualSha256 = exists ? sha256Hex(readFileSync(filePath)) : null;
  let expectedSha256: string | null = null;

  if (sidecarExists) {
    const raw = readFileSync(sidecarPath, "utf8").replace(/\r?\n$/, "");
    const match = SIDECAR_RE.exec(raw);
    if (!match) {
      errors.push(`malformed-sidecar:${sidecarRel}`);
    } else {
      expectedSha256 = match[1];
      const namedFile = match[2];
      const expectedName = basename(fileRel);
      if (namedFile !== expectedName) {
        errors.push(`sidecar-filename-mismatch:${sidecarRel}:${namedFile}!=${expectedName}`);
      }
    }
  }

  const matches =
    errors.length === 0 &&
    expectedSha256 !== null &&
    actualSha256 !== null &&
    SHA256_HEX_RE.test(expectedSha256) &&
    expectedSha256 === actualSha256;

  if (exists && sidecarExists && expectedSha256 !== null && actualSha256 !== expectedSha256) {
    errors.push(`sha256-mismatch:${fileRel}`);
  }

  return {
    ok: matches && errors.length === 0,
    file: fileRel,
    sidecar: sidecarRel,
    exists,
    sidecarExists,
    expectedSha256,
    actualSha256,
    matches,
    errors,
  };
}

function isCampaignRecord(value: unknown): value is CampaignRecord {
  if (!isPlainObject(value)) return false;
  if (typeof value.id !== "string" || value.id.length === 0) return false;
  if (value.advertiser !== undefined && typeof value.advertiser !== "string") return false;
  if (value.status !== undefined && typeof value.status !== "string") return false;
  if (value.creative !== undefined && !isPlainObject(value.creative)) return false;
  if (value.targeting !== undefined) {
    if (!isPlainObject(value.targeting)) return false;
    if (
      value.targeting.placements !== undefined &&
      (!Array.isArray(value.targeting.placements) ||
        !value.targeting.placements.every((p) => typeof p === "string"))
    ) {
      return false;
    }
  }
  return true;
}

export function validateCampaignsSurface(
  repoRoot: string,
): { readonly report: CampaignsSurfaceReport; readonly campaigns: readonly CampaignRecord[] } {
  const fileRel = "public/campaigns.json";
  const sidecarRel = "public/campaigns.json.sha256";
  const digest = verifySha256Sidecar(repoRoot, fileRel, sidecarRel);
  const errors: string[] = [...digest.errors];
  let schema: string | null = null;
  let generatedAt: string | null = null;
  let count: number | null = null;
  let withheld: number | null = null;
  const campaigns: CampaignRecord[] = [];
  let activeCount = 0;
  let pausedCount = 0;

  if (digest.exists) {
    const parsed = readJsonFile(join(repoRoot, fileRel));
    if (!parsed.ok) {
      errors.push(`campaigns-${parsed.error}`);
    } else if (!isPlainObject(parsed.value)) {
      errors.push("campaigns-not-object");
    } else {
      const doc = parsed.value;
      schema = typeof doc.schema === "string" ? doc.schema : null;
      generatedAt = typeof doc.generatedAt === "string" ? doc.generatedAt : null;
      count = typeof doc.count === "number" ? doc.count : null;
      withheld = typeof doc.withheld === "number" ? doc.withheld : null;

      if (schema !== CAMPAIGNS_SCHEMA) errors.push("campaigns-schema-mismatch");
      if (!generatedAt || !STAMP_RE.test(generatedAt)) errors.push("campaigns-generated-at-invalid");
      if (!isNonNegativeSafeInt(withheld)) errors.push("campaigns-withheld-invalid");

      if (!Array.isArray(doc.campaigns)) {
        errors.push("campaigns-array-missing");
      } else {
        if (!isNonNegativeSafeInt(count) || count !== doc.campaigns.length) {
          errors.push("campaigns-count-mismatch");
        }
        doc.campaigns.forEach((entry, idx) => {
          if (!isCampaignRecord(entry)) {
            errors.push(`campaigns-row-invalid:${idx}`);
          } else {
            campaigns.push(entry);
            if (entry.status === "paused") {
              pausedCount += 1;
            } else {
              activeCount += 1;
            }
          }
        });
      }
    }
  }

  return {
    report: {
      ok: errors.length === 0,
      schema,
      generatedAt,
      count,
      withheld,
      activeCount,
      pausedCount,
      campaignIds: campaigns.map((c) => c.id),
      digest,
      errors,
    },
    campaigns,
  };
}

export function validateCatalogSurface(
  repoRoot: string,
  expectedCampaignCount?: number,
): CatalogSurfaceReport {
  const fileRel = "public/catalog.json";
  const sidecarRel = "public/catalog.json.sha256";
  const digest = verifySha256Sidecar(repoRoot, fileRel, sidecarRel);
  const errors: string[] = [...digest.errors];
  let schema: string | null = null;
  let generatedAt: string | null = null;
  let campaigns: number | null = null;
  let slots: string[] = [];
  let campaignsUrl: string | null = null;
  let catalogUrl: string | null = null;

  if (digest.exists) {
    const parsed = readJsonFile(join(repoRoot, fileRel));
    if (!parsed.ok) {
      errors.push(`catalog-${parsed.error}`);
    } else if (!isPlainObject(parsed.value)) {
      errors.push("catalog-not-object");
    } else {
      const doc = parsed.value;
      schema = typeof doc.schema === "string" ? doc.schema : null;
      generatedAt = typeof doc.generatedAt === "string" ? doc.generatedAt : null;
      campaigns = typeof doc.campaigns === "number" ? doc.campaigns : null;
      campaignsUrl = typeof doc.campaignsUrl === "string" ? doc.campaignsUrl : null;
      catalogUrl = typeof doc.catalogUrl === "string" ? doc.catalogUrl : null;

      if (schema !== CATALOG_SCHEMA) errors.push("catalog-schema-mismatch");
      if (!generatedAt || !STAMP_RE.test(generatedAt)) errors.push("catalog-generated-at-invalid");
      if (!isNonNegativeSafeInt(campaigns)) {
        errors.push("catalog-campaigns-count-invalid");
      } else if (expectedCampaignCount !== undefined && campaigns !== expectedCampaignCount) {
        errors.push("catalog-campaigns-count-mismatch");
      }

      if (
        !Array.isArray(doc.slots) ||
        doc.slots.length === 0 ||
        !doc.slots.every((s) => typeof s === "string" && s.length > 0)
      ) {
        errors.push("catalog-slots-invalid");
      } else {
        slots = [...doc.slots];
      }

      if (!campaignsUrl || !URL_RE.test(campaignsUrl)) errors.push("catalog-campaigns-url-invalid");
      if (!catalogUrl || !URL_RE.test(catalogUrl)) errors.push("catalog-url-invalid");
    }
  }

  return {
    ok: errors.length === 0,
    schema,
    generatedAt,
    campaigns,
    slots,
    campaignsUrl,
    catalogUrl,
    digest,
    errors,
  };
}

export function validateSponsorPlacementsSurface(
  repoRoot: string,
  campaigns: readonly CampaignRecord[],
): SponsorPlacementsSurfaceReport {
  const fileRel = "sponsors/placements.json";
  const fullPath = join(repoRoot, fileRel);
  const errors: string[] = [];
  let schema: string | null = null;
  let placementCount = 0;
  let uncoveredProblems: string[] = [];

  if (!existsSync(fullPath)) {
    errors.push(`missing-file:${fileRel}`);
    return { ok: false, schema, placementCount, uncoveredProblems, errors };
  }

  const parsed = readJsonFile(fullPath);
  if (!parsed.ok) {
    errors.push(`sponsors-${parsed.error}`);
    return { ok: false, schema, placementCount, uncoveredProblems, errors };
  }
  if (!isPlainObject(parsed.value)) {
    errors.push("sponsors-not-object");
    return { ok: false, schema, placementCount, uncoveredProblems, errors };
  }

  const doc = parsed.value;
  schema = typeof doc.schema === "string" ? doc.schema : null;
  if (schema !== SPONSOR_PLACEMENTS_SCHEMA) errors.push("sponsors-schema-mismatch");
  if (!Array.isArray(doc.placements)) {
    errors.push("sponsors-placements-array-missing");
  } else {
    placementCount = doc.placements.length;
    try {
      uncoveredProblems = uncovered(campaigns, doc.placements as readonly Placement[]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`sponsors-uncovered-check-error:${msg}`);
    }
  }

  return {
    ok: errors.length === 0 && uncoveredProblems.length === 0,
    schema,
    placementCount,
    uncoveredProblems,
    errors,
  };
}

function validateScoutRow(row: unknown, idx: number): string[] {
  const errors: string[] = [];
  if (!isPlainObject(row)) {
    return [`scout-row-not-object:${idx}`];
  }
  const keys = Object.keys(row).sort();
  const expectedKeys = [...SCOUT_EXPORT_FIELDS].sort();
  if (keys.length !== expectedKeys.length || keys.some((k, i) => k !== expectedKeys[i])) {
    errors.push(`scout-row-fields-mismatch:${idx}`);
    return errors;
  }

  for (const field of SCOUT_EXPORT_FIELDS) {
    const val = row[field];
    if (val !== null && typeof val !== "string") {
      errors.push(`scout-row-field-type:${idx}:${field}`);
      return errors;
    }
    if (typeof val === "string" && val.includes("@")) {
      errors.push(`scout-row-email-like:${idx}:${field}`);
    }
  }

  const network = row.network;
  const advertiserKey = row.advertiserKey;
  const advertiserName = row.advertiserName;
  const evidenceUrl = row.evidenceUrl;
  const observedAt = row.observedAt;
  const kind = row.kind;

  if (typeof network !== "string" || !NETWORK_RE.test(network)) {
    errors.push(`scout-row-network-invalid:${idx}`);
  }
  if (typeof advertiserKey !== "string" || !KEY_RE.test(advertiserKey)) {
    errors.push(`scout-row-advertiser-key-invalid:${idx}`);
  }
  if (typeof evidenceUrl !== "string" || !URL_RE.test(evidenceUrl)) {
    errors.push(`scout-row-evidence-url-invalid:${idx}`);
  }
  if (typeof observedAt !== "string" || !STAMP_RE.test(observedAt)) {
    errors.push(`scout-row-observed-at-invalid:${idx}`);
  }
  if (kind !== null && (typeof kind !== "string" || !KIND_RE.test(kind))) {
    errors.push(`scout-row-kind-invalid:${idx}`);
  }
  if (advertiserName !== null) {
    if (
      typeof advertiserName !== "string" ||
      advertiserName.length === 0 ||
      advertiserName.length > 200 ||
      advertiserName !== advertiserName.trim() ||
      CONTROL_CHAR_RE.test(advertiserName)
    ) {
      errors.push(`scout-row-advertiser-name-invalid:${idx}`);
    }
  }

  return errors;
}

export function validateScoutExportSurface(repoRoot: string): ScoutExportSurfaceReport {
  const readmeRel = "public/adnetwork-scout/README.md";
  const fileRel = "public/adnetwork-scout/advertisers.v1.json";
  const sidecarRel = "public/adnetwork-scout/advertisers.v1.json.sha256";
  const readmeExists = existsSync(join(repoRoot, readmeRel));
  const filePath = join(repoRoot, fileRel);
  const sidecarPath = join(repoRoot, sidecarRel);
  const fileExists = existsSync(filePath);
  const sidecarExists = existsSync(sidecarPath);

  if (!fileExists && !sidecarExists) {
    const errors = readmeExists ? [] : ["missing-readme"];
    return {
      ok: errors.length === 0,
      status: "unpublished-404",
      published: false,
      readmeExists,
      fileExists: false,
      sidecarExists: false,
      byteLength: null,
      schema: null,
      generatedAt: null,
      snapshotId: null,
      count: null,
      withheld: null,
      digest: null,
      errors,
    };
  }

  if (fileExists !== sidecarExists) {
    const missing = fileExists ? sidecarRel : fileRel;
    return {
      ok: false,
      status: "invalid",
      published: false,
      readmeExists,
      fileExists,
      sidecarExists,
      byteLength: fileExists ? statSync(filePath).size : null,
      schema: null,
      generatedAt: null,
      snapshotId: null,
      count: null,
      withheld: null,
      digest: null,
      errors: [`partial-export:missing-${missing}`],
    };
  }

  const digest = verifySha256Sidecar(repoRoot, fileRel, sidecarRel);
  const errors: string[] = [...digest.errors];
  const byteLength = statSync(filePath).size;
  if (byteLength > SCOUT_MAX_RESPONSE_BYTES) {
    errors.push(`scout-export-exceeds-max-bytes:${byteLength}>${SCOUT_MAX_RESPONSE_BYTES}`);
  }

  let schema: string | null = null;
  let generatedAt: string | null = null;
  let snapshotId: string | null = null;
  let count: number | null = null;
  let withheld: number | null = null;

  const parsed = readJsonFile(filePath);
  if (!parsed.ok) {
    errors.push(`scout-${parsed.error}`);
  } else if (!isPlainObject(parsed.value)) {
    errors.push("scout-export-not-object");
  } else {
    const doc = parsed.value;
    schema = typeof doc.schema === "string" ? doc.schema : null;
    generatedAt = typeof doc.generatedAt === "string" ? doc.generatedAt : null;
    count = typeof doc.count === "number" ? doc.count : null;
    withheld = typeof doc.withheld === "number" ? doc.withheld : null;

    if (schema !== SCOUT_EXPORT_SCHEMA) errors.push("scout-schema-mismatch");
    if (!generatedAt || !STAMP_RE.test(generatedAt)) errors.push("scout-generated-at-invalid");

    if (!isPlainObject(doc.source)) {
      errors.push("scout-source-missing");
    } else {
      if (doc.source.profile !== "adnetwork-scout") errors.push("scout-source-profile-invalid");
      if (doc.source.catalog !== "cloud_itonami.adnetwork_advertiser") {
        errors.push("scout-source-catalog-invalid");
      }
      if (doc.source.snapshotId === null) {
        snapshotId = null;
      } else if (
        typeof doc.source.snapshotId === "string" &&
        SNAPSHOT_ID_RE.test(doc.source.snapshotId)
      ) {
        snapshotId = doc.source.snapshotId;
      } else {
        errors.push("scout-source-snapshot-id-invalid");
      }
    }

    if (
      !Array.isArray(doc.fields) ||
      doc.fields.length !== SCOUT_EXPORT_FIELDS.length ||
      doc.fields.some((f, idx) => f !== SCOUT_EXPORT_FIELDS[idx])
    ) {
      errors.push("scout-fields-mismatch");
    }

    if (!isNonNegativeSafeInt(withheld)) errors.push("scout-withheld-invalid");

    if (!Array.isArray(doc.advertisers)) {
      errors.push("scout-advertisers-array-missing");
    } else {
      if (
        !isNonNegativeSafeInt(count) ||
        count !== doc.advertisers.length ||
        count < 1 ||
        count > SCOUT_MAX_ROWS
      ) {
        errors.push("scout-count-invalid-or-empty");
      }
      doc.advertisers.forEach((row, idx) => {
        errors.push(...validateScoutRow(row, idx));
      });
    }
  }

  const valid = errors.length === 0;
  return {
    ok: valid,
    status: valid ? "published-valid" : "invalid",
    published: valid,
    readmeExists,
    fileExists: true,
    sidecarExists: true,
    byteLength,
    schema,
    generatedAt,
    snapshotId,
    count,
    withheld,
    digest,
    errors,
  };
}

function scanSnapshotForForbiddenContent(value: unknown, path: string, errors: string[]): void {
  if (typeof value === "string") {
    if (value.includes("@")) {
      errors.push(`snapshot-email-like-value:${path}`);
    }
    if (hasSecretMarker(value)) {
      errors.push(`snapshot-secret-marker:${path}`);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => scanSnapshotForForbiddenContent(item, `${path}[${idx}]`, errors));
    return;
  }
  if (isPlainObject(value)) {
    for (const [key, entry] of Object.entries(value)) {
      const nextPath = path ? `${path}.${key}` : key;
      if (FORBIDDEN_SNAPSHOT_KEY_RE.test(key)) {
        errors.push(`snapshot-forbidden-key:${nextPath}`);
        continue;
      }
      scanSnapshotForForbiddenContent(entry, nextPath, errors);
    }
  }
}

export function validateYataverseSnapshotContract(input: unknown): YataverseSnapshotValidation {
  if (!isPlainObject(input)) {
    return {
      ok: false,
      schema: null,
      contractSha256: null,
      metadata: null,
      errors: ["snapshot-not-object"],
    };
  }

  const errors: string[] = [];
  scanSnapshotForForbiddenContent(input, "", errors);

  const schema = typeof input.schema === "string" ? input.schema : null;
  if (schema !== YATAVERSE_SNAPSHOT_V2_SCHEMA) {
    errors.push("snapshot-schema-invalid");
  }
  if (typeof input.manifestCid !== "string" || !CID_RE.test(input.manifestCid)) {
    errors.push("snapshot-manifest-cid-invalid");
  }
  if (typeof input.manifestSha256 !== "string" || !SHA256_HEX_RE.test(input.manifestSha256)) {
    errors.push("snapshot-manifest-sha256-invalid");
  }
  if (!isPositiveSafeInt(input.totalRecords)) {
    errors.push("snapshot-total-records-invalid");
  }
  if (input.encrypted !== true) {
    errors.push("snapshot-encrypted-must-be-true");
  }
  if (input.b2BackedOnly !== true) {
    errors.push("snapshot-b2-backed-only-must-be-true");
  }
  if (input.r2Used !== false) {
    errors.push("snapshot-r2-used-must-be-false");
  }
  if (input.fullTextBytesHeld !== 0) {
    errors.push("snapshot-full-text-bytes-held-must-be-zero");
  }
  if (input.piiExcluded !== true) {
    errors.push("snapshot-pii-excluded-must-be-true");
  }

  if (input.table !== undefined && (typeof input.table !== "string" || !TABLE_RE.test(input.table))) {
    errors.push("snapshot-table-invalid");
  }
  if (
    input.snapshotId !== undefined &&
    (typeof input.snapshotId !== "string" || !SNAPSHOT_ID_RE.test(input.snapshotId))
  ) {
    errors.push("snapshot-id-invalid");
  }
  if (
    input.sourceFormat !== undefined &&
    (typeof input.sourceFormat !== "string" || input.sourceFormat.length === 0)
  ) {
    errors.push("snapshot-source-format-invalid");
  }
  if (
    input.sourceRef !== undefined &&
    (typeof input.sourceRef !== "string" || input.sourceRef.length === 0)
  ) {
    errors.push("snapshot-source-ref-invalid");
  }
  if (
    input.snapshotDate !== undefined &&
    (typeof input.snapshotDate !== "string" || !SNAPSHOT_DATE_RE.test(input.snapshotDate))
  ) {
    errors.push("snapshot-date-invalid");
  }
  if (input.fileCount !== undefined && !isPositiveSafeInt(input.fileCount)) {
    errors.push("snapshot-file-count-invalid");
  }
  if (input.totalBytes !== undefined && !isPositiveSafeInt(input.totalBytes)) {
    errors.push("snapshot-total-bytes-invalid");
  }
  if (
    input.bytesPlaneUrl !== undefined &&
    (typeof input.bytesPlaneUrl !== "string" ||
      !input.bytesPlaneUrl.startsWith("https://yataverse.com/ipfs/") ||
      !URL_RE.test(input.bytesPlaneUrl))
  ) {
    errors.push("snapshot-bytes-plane-url-invalid");
  }
  if (input.storageBackend !== undefined && input.storageBackend !== "backblaze-b2") {
    errors.push("snapshot-storage-backend-invalid");
  }
  if (input.cutover !== undefined && typeof input.cutover !== "boolean") {
    errors.push("snapshot-cutover-invalid");
  }

  if (errors.length > 0) {
    return {
      ok: false,
      schema,
      contractSha256: null,
      metadata: null,
      errors,
    };
  }

  const metadata: YataverseSnapshotMetadataV2 = {
    schema: YATAVERSE_SNAPSHOT_V2_SCHEMA,
    ...(typeof input.sourceRef === "string" ? { sourceRef: input.sourceRef } : {}),
    ...(typeof input.sourceFormat === "string" ? { sourceFormat: input.sourceFormat } : {}),
    ...(typeof input.table === "string" ? { table: input.table } : {}),
    ...(typeof input.snapshotId === "string" ? { snapshotId: input.snapshotId } : {}),
    ...(typeof input.snapshotDate === "string" ? { snapshotDate: input.snapshotDate } : {}),
    manifestCid: input.manifestCid as string,
    manifestSha256: input.manifestSha256 as string,
    ...(typeof input.fileCount === "number" ? { fileCount: input.fileCount } : {}),
    ...(typeof input.totalBytes === "number" ? { totalBytes: input.totalBytes } : {}),
    totalRecords: input.totalRecords as number,
    encrypted: true,
    ...(typeof input.cutover === "boolean" ? { cutover: input.cutover } : {}),
    ...(typeof input.bytesPlaneUrl === "string" ? { bytesPlaneUrl: input.bytesPlaneUrl } : {}),
    ...(input.storageBackend === "backblaze-b2" ? { storageBackend: "backblaze-b2" } : {}),
    b2BackedOnly: true,
    r2Used: false,
    fullTextBytesHeld: 0,
    piiExcluded: true,
  };

  return {
    ok: true,
    schema: YATAVERSE_SNAPSHOT_V2_SCHEMA,
    contractSha256: sha256Hex(JSON.stringify(canonicalize(metadata))),
    metadata,
    errors: [],
  };
}

export function parsePythonCheckOutput(output: string, exitCode: number): PythonCheckStatus {
  if (hasSecretMarker(output)) {
    return {
      provided: true,
      exitCode,
      tokenReady: false,
      status: "blocked-403-requires-owner",
      reasons: ["secret-pattern-detected"],
    };
  }

  const reasons: string[] = [];
  if (exitCode !== 0) reasons.push("exit-code-nonzero");
  if (/(?:^|[\s,])module=missing(?:$|[\s,])/.test(output)) reasons.push("module-missing");
  if (/(?:^|[\s,])token=absent(?:$|[\s,])/.test(output)) reasons.push("token-absent");
  if (/(?:^|[\s,])authorization_timeout(?:$|[\s,:])/.test(output)) {
    reasons.push("authorization-timeout");
  }
  if (/(?:^|[\s,])permissions_missing=/.test(output)) reasons.push("permissions-missing");
  if (
    /(?:^|[\s,])verify_success=false(?:$|[\s,])/.test(output) ||
    /(?:^|[\s,])verify_status=(?!active(?:$|[\s,]))/.test(output)
  ) {
    reasons.push("verify-failed");
  }
  if (!/(?:^|[\s,])verify_status=active(?:$|[\s,])/.test(output)) {
    reasons.push("missing-verify-status-active");
  }
  if (!/(?:^|[\s,])verify_success=true(?:$|[\s,])/.test(output)) {
    reasons.push("missing-verify-success-true");
  }
  if (!/(?:^|[\s,])permissions_ok=true(?:$|[\s,])/.test(output)) {
    reasons.push("missing-permissions-ok");
  }
  if (!/(?:^|[\s,])catalog_read=NOT_ATTEMPTED(?:$|[\s,])/.test(output)) {
    reasons.push("missing-catalog-read-not-attempted");
  }

  const tokenReady = reasons.length === 0;
  return {
    provided: true,
    exitCode,
    tokenReady,
    status: tokenReady ? "tokenReady" : "blocked-403-requires-owner",
    reasons,
  };
}

export function buildAwai3341HumanStep(tokenReady: boolean): HumanStep {
  return {
    id: "awai-3341-renew-cf-catalog-token",
    issue: "AWAI-3341",
    relatedIssues: ["AWAI-4803", "AWAI-3335", "AWAI-3260"],
    handanScope: "codex:AWAI-4803",
    requiresOwner: true,
    status: tokenReady ? "satisfied" : "pending-owner",
    requiredPermissions: ["R2 Data Catalog: Read", "Workers R2 Storage: Read"],
    writePathNote:
      "scripts/adnetwork_public_export.py --check currently asserts R2 Data Catalog: Edit + Workers R2 Storage: Edit (for writers); align --check to Read-only for export or supply a write-capable token when invoking that script directly.",
    instruction:
      "Renew CF_CATALOG_TOKEN with R2 Data Catalog: Read + Workers R2 Storage: Read into the canonical keystore (macOS Keychain, 1Password, or runtime env injection only; never print, commit, or fall back to wrangler OAuth).",
    precondition:
      "Cloudflare account 4da88288dc30d9ee257f319d3c33ecf0 (cloud-itonami-datalake) owner authority confirmed and public/adnetwork-scout/ contains no partial or synthetic export.",
    completionSignal:
      "scripts/adnetwork-export-readiness.mts returns tokenReady: true after verifying sanitized scripts/adnetwork_public_export.py --check output with exit code 0.",
    doNotDoUntilSignal:
      "do not publish partial/synthetic export into public/adnetwork-scout/advertisers.v1.json before tokenReady is confirmed and a real authorized catalog read succeeds.",
    stopRule:
      "ADR-0093 & Scout Stop-Rule: on 403 or absent token, stop immediately and record blocked-403-requires-owner; never try alternative credentials or wrangler OAuth fallback.",
  };
}

export function runAdnetworkExportReadiness(options: ReadinessOptions = {}): ReadinessReport {
  const repoRoot = options.repoRoot ?? defaultRepoRoot;
  const campaignsResult = validateCampaignsSurface(repoRoot);
  const catalog = validateCatalogSurface(
    repoRoot,
    campaignsResult.report.count ?? undefined,
  );
  const sponsorPlacements = validateSponsorPlacementsSurface(
    repoRoot,
    campaignsResult.campaigns,
  );
  const scoutExport = validateScoutExportSurface(repoRoot);
  const yataverseSnapshot = validateYataverseSnapshotContract(
    options.snapshotMetadata ?? YATAVERSE_20260927_SNAPSHOT_METADATA,
  );

  const pythonCheck: PythonCheckStatus = options.pythonCheckReport
    ? parsePythonCheckOutput(
        options.pythonCheckReport.output,
        options.pythonCheckReport.exitCode,
      )
    : {
        provided: false,
        exitCode: null,
        tokenReady: false,
        status: "blocked-403-requires-owner",
        reasons: ["check-report-not-provided"],
      };

  const tokenReady = pythonCheck.tokenReady;
  const surfacesValid =
    campaignsResult.report.ok &&
    catalog.ok &&
    sponsorPlacements.ok &&
    yataverseSnapshot.ok &&
    scoutExport.status !== "invalid";

  let readinessStatus: ReadinessStatus;
  let ok: boolean;
  let requiresOwner: boolean;
  if (!surfacesValid) {
    readinessStatus = "invalid-surface";
    ok = false;
    requiresOwner = false;
  } else if (scoutExport.status === "published-valid") {
    readinessStatus = "published-valid";
    ok = true;
    requiresOwner = false;
  } else if (tokenReady) {
    readinessStatus = "token-ready-awaiting-export";
    ok = true;
    requiresOwner = false;
  } else {
    readinessStatus = "blocked-403-requires-owner";
    ok = true;
    requiresOwner = true;
  }

  const payload = {
    schema: READINESS_REPORT_SCHEMA as typeof READINESS_REPORT_SCHEMA,
    issue: "AWAI-4803" as const,
    relatedIssues: ["AWAI-3341", "AWAI-3335", "AWAI-3260"] as const,
    handanScope: "codex:AWAI-4803" as const,
    ok,
    readinessStatus,
    tokenReady,
    requiresOwner,
    campaigns: campaignsResult.report,
    catalog,
    sponsorPlacements,
    scoutExport,
    yataverseSnapshot,
    pythonCheck,
    humanStep: buildAwai3341HumanStep(tokenReady),
  };

  const reportDigest = sha256Hex(JSON.stringify(canonicalize(payload)));
  return { ...payload, reportDigest };
}

interface ParsedArgs {
  repoRoot?: string;
  snapshotMetadataPath?: string;
  checkReportPath?: string;
  checkExitCode?: number;
  requireReady: boolean;
}

function parseArgs(argv: readonly string[]): ParsedArgs {
  const parsed: ParsedArgs = { requireReady: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--require-ready") {
      parsed.requireReady = true;
    } else if (arg === "--repo-root") {
      const value = argv[++i];
      if (!value) throw new Error("missing value for --repo-root");
      parsed.repoRoot = resolve(value);
    } else if (arg === "--snapshot-metadata") {
      const value = argv[++i];
      if (!value) throw new Error("missing value for --snapshot-metadata");
      parsed.snapshotMetadataPath = value;
    } else if (arg === "--check-report") {
      const value = argv[++i];
      if (!value) throw new Error("missing value for --check-report");
      parsed.checkReportPath = value;
    } else if (arg === "--check-exit-code") {
      const value = argv[++i];
      if (!value || !/^-?\d+$/.test(value)) {
        throw new Error("invalid integer value for --check-exit-code");
      }
      parsed.checkExitCode = Number.parseInt(value, 10);
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  return parsed;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = parseArgs(process.argv.slice(2));
    const snapshotMetadata = args.snapshotMetadataPath
      ? (JSON.parse(readFileSync(args.snapshotMetadataPath, "utf8")) as unknown)
      : undefined;

    let pythonCheckReport: ReadinessOptions["pythonCheckReport"];
    if (args.checkReportPath !== undefined) {
      if (args.checkExitCode === undefined) {
        throw new Error("--check-exit-code is required when --check-report is provided");
      }
      const output =
        args.checkReportPath === "-"
          ? readFileSync(0, "utf8")
          : readFileSync(args.checkReportPath, "utf8");
      pythonCheckReport = { output, exitCode: args.checkExitCode };
    }

    const report = runAdnetworkExportReadiness({
      ...(args.repoRoot ? { repoRoot: args.repoRoot } : {}),
      ...(snapshotMetadata !== undefined ? { snapshotMetadata } : {}),
      ...(pythonCheckReport ? { pythonCheckReport } : {}),
    });

    console.log(JSON.stringify(report, null, 2));

    if (!report.ok) {
      process.exitCode = 1;
    } else if (args.requireReady && report.readinessStatus === "blocked-403-requires-owner") {
      process.exitCode = 2;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(JSON.stringify({ ok: false, error: msg }));
    process.exitCode = 1;
  }
}
