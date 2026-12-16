export const REPO_FULL_NAME = "network-awai/app-itonami-adserver" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.network-awai-app-itonami-adserver-v1" as const;
export const ONTOLOGY_NAMESPACE = "network.awai.itonamiadserver" as const;
export const ONTOLOGY_API_NAME = "networkAwaiAppItonamiAdserver" as const;
export const ONTOLOGY_DISPLAY_NAME = "Itonami Ad Server Ontology" as const;
export const ONTOLOGY_SUMMARY = "First-party ad-server ontology modelling campaigns, creatives, placements, billing, and on-chain settlement for the x402 USDC ad network." as const;
export const INTERFACE_API_NAME = "gov.DomainGovernedArtifact" as const;
export const CROSS_ONTOLOGY_MODE = true as const;
export const ONTOLOGY_VERIFICATION_STATE = "hypothesis" as const;
export const CANONICAL_PARENT_OBJECT = "oac.SekaiShushuDomain" as const;
export const CANONICAL_PARENT_INTERFACE = "gov.DomainGovernedArtifact" as const;
export const IMPORTED_ONTOLOGY_REFS = ["west-manifest.governance-core (gov.DomainGovernedArtifact, gov.RepositoryAnchor)","itonami.oac.keisan.shushu (oac.SekaiShushuDomain)"] as const;
export const CROSS_ONTOLOGY_LINKS = [
  {
    "apiName": "itonamiAdserverToRepositoryAnchor",
    "fromObject": "Campaign",
    "targetObject": "gov.RepositoryAnchor",
    "targetOntology": "west-manifest.governance-core",
    "foreignKey": "repositoryAnchorId"
  },
  {
    "apiName": "itonamiAdserverToCanonicalParent",
    "fromObject": "Campaign",
    "targetObject": "oac.SekaiShushuDomain",
    "targetOntology": "itonami.oac.keisan.shushu",
    "foreignKey": "canonicalTargetId"
  }
] as const;
export const MD_DOCS_INDEXED = 61 as const;
export const SDK_PACKAGE_NAME = "@itonami/itonami-adserver-osdk/1" as const;
export const GREEN_CROSS_ADR = "ADR-2608130100" as const;
export const CREDENTIAL_CARDS_ADR = "ADR-0093" as const;
export const RESERVED_YATAVERSE_PORT = 8788 as const;

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const GOVERNANCE_STATUSES = ["admitted", "passed", "recorded", "blocked"] as const;
export type GovernanceStatus = (typeof GOVERNANCE_STATUSES)[number];

export const OBJECT_TYPE_PRIMARY_KEYS = {
  "Campaign": "entityId",
  "Creative": "entityId",
  "PlacementSlot": "entityId",
  "BillingEvent": "entityId",
  "TopUpTransaction": "entityId",
  "HouseAd": "entityId"
} as const;
export const ACTION_BINDINGS = {
  "activate-campaign": {
    "objectType": "Campaign",
    "primaryKey": "entityId"
  },
  "pause-campaign": {
    "objectType": "Campaign",
    "primaryKey": "entityId"
  },
  "verify-topup-transaction": {
    "objectType": "TopUpTransaction",
    "primaryKey": "entityId"
  },
  "record-billing-event": {
    "objectType": "BillingEvent",
    "primaryKey": "entityId"
  },
  "approve-creative": {
    "objectType": "Creative",
    "primaryKey": "entityId"
  },
  "deactivate-placement-slot": {
    "objectType": "PlacementSlot",
    "primaryKey": "entityId"
  }
} as const;
export type ActionApiName = keyof typeof ACTION_BINDINGS;
