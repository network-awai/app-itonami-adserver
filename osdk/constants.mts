export const ONTOLOGY_RID = "ri.ontology.itonami.ontology.app-itonami-adserver" as const;
export const ONTOLOGY_API_NAME = "app-itonami-adserver" as const;
export const ONTOLOGY_DISPLAY_NAME =
  "Awai Itonami AdServer Campaign Registry, Catalog & Growth Evidence Ontology" as const;

export const ADSERVER_VERSION = "0.1.0" as const;
export const CAMPAIGNS_SCHEMA = "awai.adserver.campaigns.v1" as const;
export const CATALOG_SCHEMA = "awai.adserver.catalog.v1" as const;
export const PROFILE_SCHEMA_V1 = "cloud.itonami.profile.v1" as const;

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const OPERATION_STATUSES = ["validated", "planned", "verified", "rejected"] as const;
export type OperationStatus = (typeof OPERATION_STATUSES)[number];

export const EXECUTION_PLANES = ["awai-vm-linux", "local-node24"] as const;
export type ExecutionPlane = (typeof EXECUTION_PLANES)[number];

export const PLACEMENT_TIERS = ["general", "adult", "house-only"] as const;
export type PlacementTier = (typeof PLACEMENT_TIERS)[number];

export const BILLING_RAILS = ["usdc-base-x402"] as const;
export type BillingRail = (typeof BILLING_RAILS)[number];

export const EVIDENCE_STATUSES = ["measured", "refused-observer-failed", "refused-evidence-floor"] as const;
export type EvidenceStatus = (typeof EVIDENCE_STATUSES)[number];

export const GREEN_CROSS_POLICY = {
  adr: "ADR-2608130100",
  credentialCardAdr: "ADR-0093",
  egressPermitted: false,
  keychainProhibited: true,
  reservedPort: 8788,
  unmeasuredMustBeNull: true,
  refuseOnZeroMeasure: true,
  zeroShellAndMjs: true,
} as const;
