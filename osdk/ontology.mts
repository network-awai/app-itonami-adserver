import {
  defineCreateObjectAction,
  defineInterface,
  defineLink,
  defineObject,
  defineSharedPropertyType,
} from "@osdk/maker";
import {
  BILLING_RAILS,
  EVIDENCE_STATUSES,
  EXECUTION_MODES,
  EXECUTION_PLANES,
  OPERATION_STATUSES,
  PLACEMENT_TIERS,
} from "./constants.mts";

const str = () => ({ type: "string" as const });
const int = () => ({ type: "integer" as const });
const bool = () => ({ type: "boolean" as const });
const ts = () => ({ type: "timestamp" as const });

const oneOf = (values: readonly string[]) => ({
  type: "oneOf" as const,
  oneOf: values.map((value) => ({
    label: value,
    value: { type: "string" as const, string: value },
  })),
});

const requiredStr = () => ({ customParameterType: "string" as const, required: true });
const requiredInt = () => ({ customParameterType: "integer" as const, required: true });
const requiredBool = () => ({ customParameterType: "boolean" as const, required: true });
const requiredTs = () => ({ customParameterType: "timestamp" as const, required: true });
const requiredChoice = (values: readonly string[]) => ({
  customParameterType: "string" as const,
  required: true,
  allowedValues: oneOf(values),
});

export const sptValidationDigest = defineSharedPropertyType({
  apiName: "validationDigest",
  displayName: "Validation Digest",
  type: "string",
  description: "Canonical SHA-256 digest binding VALIDATE_ONLY admission to VALIDATE_AND_EXECUTE.",
});

export const sptExecutionMode = defineSharedPropertyType({
  apiName: "executionMode",
  displayName: "Execution Mode",
  type: "string",
  description: "Palantir OSDK governed execution mode (VALIDATE_ONLY or VALIDATE_AND_EXECUTE).",
});

export const sptEgressPermitted = defineSharedPropertyType({
  apiName: "egressPermitted",
  displayName: "Egress Permitted",
  type: "boolean",
  description: "Green-Cross ADR-2608130100 egress flag; defaults to false (fail-closed).",
});

export const sptStatus = defineSharedPropertyType({
  apiName: "status",
  displayName: "Governance Status",
  type: "string",
  description: "Fail-closed OSDK governance status.",
});

export const adServerGovernedArtifact = defineInterface({
  apiName: "AdServerGovernedArtifact",
  displayName: "AdServer Governed Artifact",
  description:
    "Common interface for app-itonami-adserver entities governed under Green-Cross (ADR-2608130100), Credential Cards (ADR-0093), static SHA-256 digest parity, and evidence-floor enforcement.",
  properties: {
    validationDigest: sptValidationDigest,
    executionMode: sptExecutionMode,
    egressPermitted: sptEgressPermitted,
    status: sptStatus,
  },
});

const interfaceMapping = [
  {
    implements: adServerGovernedArtifact,
    propertyMapping: [
      { interfaceProperty: "validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "status", mapsTo: "status" },
    ],
  },
];

export const adCampaignRegistry = defineObject({
  apiName: "AdCampaignRegistry",
  displayName: "Ad Campaign Registry",
  pluralDisplayName: "Ad Campaign Registries",
  description:
    "Verified static campaign registry derived from wrangler.jsonc CAMPAIGNS_JSON and public/campaigns.json with SHA-256 sidecar parity.",
  primaryKeyPropertyApiName: "registryId",
  titlePropertyApiName: "schemaVersion",
  implementsInterfaces: interfaceMapping,
  properties: {
    registryId: str(),
    schemaVersion: str(),
    sourceFile: str(),
    sourceVar: str(),
    inputsSha256: str(),
    campaignsSha256: str(),
    sidecarSha256: str(),
    campaignCount: int(),
    withheldCount: int(),
    generatedAt: ts(),
    egressPermitted: bool(),
    dryRunVerified: bool(),
    executionMode: str(),
    validationDigest: str(),
    status: str(),
    verifiedAt: ts(),
  },
});

export const adCatalogSnapshot = defineObject({
  apiName: "AdCatalogSnapshot",
  displayName: "Ad Catalog Snapshot",
  pluralDisplayName: "Ad Catalog Snapshots",
  description:
    "Verified static catalog snapshot derived from public/catalog.json and public/catalog.json.sha256, linked to its parent AdCampaignRegistry.",
  primaryKeyPropertyApiName: "snapshotId",
  titlePropertyApiName: "schemaVersion",
  implementsInterfaces: interfaceMapping,
  properties: {
    snapshotId: str(),
    registryId: str(),
    schemaVersion: str(),
    inputsSha256: str(),
    catalogSha256: str(),
    sidecarSha256: str(),
    campaignCount: int(),
    slotCount: int(),
    billingRail: str(),
    generatedAt: ts(),
    egressPermitted: bool(),
    dryRunVerified: bool(),
    executionMode: str(),
    validationDigest: str(),
    status: str(),
    verifiedAt: ts(),
  },
});

export const adPlacementPolicy = defineObject({
  apiName: "AdPlacementPolicy",
  displayName: "Ad Placement Policy",
  pluralDisplayName: "Ad Placement Policies",
  description:
    "Governed placement policy for first-party ad slots, tier constraints, billing rail, and Hermes profile runtime binding.",
  primaryKeyPropertyApiName: "policyId",
  titlePropertyApiName: "slotName",
  implementsInterfaces: interfaceMapping,
  properties: {
    policyId: str(),
    registryId: str(),
    slotName: str(),
    tier: str(),
    billingRail: str(),
    houseFallbackEnabled: bool(),
    profileId: str(),
    profileSchemaVersion: str(),
    cronScriptName: str(),
    egressPermitted: bool(),
    dryRunVerified: bool(),
    executionMode: str(),
    validationDigest: str(),
    status: str(),
    verifiedAt: ts(),
  },
});

export const growthEvidenceObservation = defineObject({
  apiName: "GrowthEvidenceObservation",
  displayName: "Growth Evidence Observation",
  pluralDisplayName: "Growth Evidence Observations",
  description:
    "Murakumo ad-network growth evidence probe observation enforcing MEASURE evidence floor (>=1 row) and unmeasured=null discipline.",
  primaryKeyPropertyApiName: "observationId",
  titlePropertyApiName: "summary",
  implementsInterfaces: interfaceMapping,
  properties: {
    observationId: str(),
    policyId: str(),
    summary: str(),
    evidenceStatus: str(),
    measureRowCount: int(),
    advertiserLeads: int(),
    unmeasuredNullVerified: bool(),
    evidenceFloorPassed: bool(),
    measuredAt: ts(),
    egressPermitted: bool(),
    dryRunVerified: bool(),
    executionMode: str(),
    validationDigest: str(),
    status: str(),
    recordedAt: ts(),
  },
});

export const verificationRun = defineObject({
  apiName: "VerificationRun",
  displayName: "Verification Run",
  pluralDisplayName: "Verification Runs",
  description:
    "Headless verification receipt across 21mbp (local-node24) and Awai VM (awai-vm-linux) recording SDK tree SHA-256 determinism, digest parity, and zero .sh/.mjs hygiene.",
  primaryKeyPropertyApiName: "runId",
  titlePropertyApiName: "executionPlane",
  implementsInterfaces: interfaceMapping,
  properties: {
    runId: str(),
    registryId: str(),
    executionPlane: str(),
    sdkTreeSha256: str(),
    sdkSha256: str(),
    shellScriptCount: int(),
    mjsFileCount: int(),
    hygieneClean: bool(),
    staticDigestsMatch: bool(),
    egressPermitted: bool(),
    dryRunVerified: bool(),
    executionMode: str(),
    validationDigest: str(),
    status: str(),
    verifiedAt: ts(),
  },
});

export const registryCatalogSnapshotsLink = defineLink({
  apiName: "registry-catalog-snapshots",
  one: {
    object: adCampaignRegistry,
    metadata: {
      apiName: "catalogSnapshots",
      displayName: "Ad Catalog Snapshot",
      pluralDisplayName: "Ad Catalog Snapshots",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: adCatalogSnapshot,
    metadata: {
      apiName: "campaignRegistry",
      displayName: "Ad Campaign Registry",
      pluralDisplayName: "Ad Campaign Registries",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "registryId",
});

export const registryPlacementPoliciesLink = defineLink({
  apiName: "registry-placement-policies",
  one: {
    object: adCampaignRegistry,
    metadata: {
      apiName: "placementPolicies",
      displayName: "Ad Placement Policy",
      pluralDisplayName: "Ad Placement Policies",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: adPlacementPolicy,
    metadata: {
      apiName: "campaignRegistry",
      displayName: "Ad Campaign Registry",
      pluralDisplayName: "Ad Campaign Registries",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "registryId",
});

export const registryVerificationRunsLink = defineLink({
  apiName: "registry-verification-runs",
  one: {
    object: adCampaignRegistry,
    metadata: {
      apiName: "verificationRuns",
      displayName: "Verification Run",
      pluralDisplayName: "Verification Runs",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: verificationRun,
    metadata: {
      apiName: "campaignRegistry",
      displayName: "Ad Campaign Registry",
      pluralDisplayName: "Ad Campaign Registries",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "registryId",
});

export const policyGrowthObservationsLink = defineLink({
  apiName: "policy-growth-observations",
  one: {
    object: adPlacementPolicy,
    metadata: {
      apiName: "growthObservations",
      displayName: "Growth Evidence Observation",
      pluralDisplayName: "Growth Evidence Observations",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: growthEvidenceObservation,
    metadata: {
      apiName: "placementPolicy",
      displayName: "Ad Placement Policy",
      pluralDisplayName: "Ad Placement Policies",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "policyId",
});

export const registerCampaignRegistry = defineCreateObjectAction({
  objectType: adCampaignRegistry,
  apiName: "register-campaign-registry",
  displayName: "Register Campaign Registry",
  description:
    "Verify and register public/campaigns.json and its SHA-256 sidecar digest under ADR-2608130100 & ADR-0093.",
  primaryKeyOption: "userInput",
  parameterConfiguration: {
    registryId: requiredStr(),
    schemaVersion: requiredStr(),
    sourceFile: requiredStr(),
    sourceVar: requiredStr(),
    inputsSha256: requiredStr(),
    campaignsSha256: requiredStr(),
    sidecarSha256: requiredStr(),
    campaignCount: requiredInt(),
    withheldCount: requiredInt(),
    generatedAt: requiredTs(),
    egressPermitted: requiredBool(),
    dryRunVerified: requiredBool(),
    executionMode: requiredChoice(EXECUTION_MODES),
    validationDigest: requiredStr(),
    status: requiredChoice(OPERATION_STATUSES),
    verifiedAt: requiredTs(),
  },
});

export const registerCatalogSnapshot = defineCreateObjectAction({
  objectType: adCatalogSnapshot,
  apiName: "register-catalog-snapshot",
  displayName: "Register Catalog Snapshot",
  description:
    "Verify and register public/catalog.json and its SHA-256 sidecar digest linked to an AdCampaignRegistry.",
  primaryKeyOption: "userInput",
  parameterConfiguration: {
    snapshotId: requiredStr(),
    registryId: requiredStr(),
    schemaVersion: requiredStr(),
    inputsSha256: requiredStr(),
    catalogSha256: requiredStr(),
    sidecarSha256: requiredStr(),
    campaignCount: requiredInt(),
    slotCount: requiredInt(),
    billingRail: requiredChoice(BILLING_RAILS),
    generatedAt: requiredTs(),
    egressPermitted: requiredBool(),
    dryRunVerified: requiredBool(),
    executionMode: requiredChoice(EXECUTION_MODES),
    validationDigest: requiredStr(),
    status: requiredChoice(OPERATION_STATUSES),
    verifiedAt: requiredTs(),
  },
});

export const registerPlacementPolicy = defineCreateObjectAction({
  objectType: adPlacementPolicy,
  apiName: "register-placement-policy",
  displayName: "Register Placement Policy",
  description:
    "Register a placement policy governing a first-party ad slot and its zero-.sh Hermes cron binding.",
  primaryKeyOption: "userInput",
  parameterConfiguration: {
    policyId: requiredStr(),
    registryId: requiredStr(),
    slotName: requiredStr(),
    tier: requiredChoice(PLACEMENT_TIERS),
    billingRail: requiredChoice(BILLING_RAILS),
    houseFallbackEnabled: requiredBool(),
    profileId: requiredStr(),
    profileSchemaVersion: requiredStr(),
    cronScriptName: requiredStr(),
    egressPermitted: requiredBool(),
    dryRunVerified: requiredBool(),
    executionMode: requiredChoice(EXECUTION_MODES),
    validationDigest: requiredStr(),
    status: requiredChoice(OPERATION_STATUSES),
    verifiedAt: requiredTs(),
  },
});

export const recordGrowthObservation = defineCreateObjectAction({
  objectType: growthEvidenceObservation,
  apiName: "record-growth-observation",
  displayName: "Record Growth Observation",
  description:
    "Record a Murakumo growth evidence observation after enforcing the MEASURE>=1 evidence floor and unmeasured=null discipline.",
  primaryKeyOption: "userInput",
  parameterConfiguration: {
    observationId: requiredStr(),
    policyId: requiredStr(),
    summary: requiredStr(),
    evidenceStatus: requiredChoice(EVIDENCE_STATUSES),
    measureRowCount: requiredInt(),
    advertiserLeads: requiredInt(),
    unmeasuredNullVerified: requiredBool(),
    evidenceFloorPassed: requiredBool(),
    measuredAt: requiredTs(),
    egressPermitted: requiredBool(),
    dryRunVerified: requiredBool(),
    executionMode: requiredChoice(EXECUTION_MODES),
    validationDigest: requiredStr(),
    status: requiredChoice(OPERATION_STATUSES),
    recordedAt: requiredTs(),
  },
});

export const recordVerificationRun = defineCreateObjectAction({
  objectType: verificationRun,
  apiName: "record-verification-run",
  displayName: "Record Verification Run",
  description:
    "Record a headless local-node24 or awai-vm-linux verification run with deterministic SDK SHA-256 and zero-.sh/.mjs hygiene.",
  primaryKeyOption: "userInput",
  parameterConfiguration: {
    runId: requiredStr(),
    registryId: requiredStr(),
    executionPlane: requiredChoice(EXECUTION_PLANES),
    sdkTreeSha256: requiredStr(),
    sdkSha256: requiredStr(),
    shellScriptCount: requiredInt(),
    mjsFileCount: requiredInt(),
    hygieneClean: requiredBool(),
    staticDigestsMatch: requiredBool(),
    egressPermitted: requiredBool(),
    dryRunVerified: requiredBool(),
    executionMode: requiredChoice(EXECUTION_MODES),
    validationDigest: requiredStr(),
    status: requiredChoice(OPERATION_STATUSES),
    verifiedAt: requiredTs(),
  },
});
