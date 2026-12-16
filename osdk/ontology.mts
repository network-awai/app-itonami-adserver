import {
  type InterfaceType,
  type ObjectType,
  OntologyEntityTypeEnum,
  defineCreateObjectAction,
  defineLink,
  defineObject,
  importOntologyEntity,
  importSharedPropertyType,
} from "@osdk/maker";

const str = () => ({ type: "string" as const });
const int = () => ({ type: "integer" as const });
const dbl = () => ({ type: "double" as const });
const bool = () => ({ type: "boolean" as const });
const ts = () => ({ type: "timestamp" as const });

const oneOf = (values: readonly string[]) => ({
  type: "oneOf" as const,
  oneOf: values.map((value) => ({
    label: value,
    value: { type: "string" as const, string: value },
  })),
});

const reqStr = () => ({ customParameterType: "string" as const, required: true });
const reqInt = () => ({ customParameterType: "integer" as const, required: true });
const reqDbl = () => ({ customParameterType: "double" as const, required: true });
const reqBool = () => ({ customParameterType: "boolean" as const, required: true });
const reqTs = () => ({ customParameterType: "timestamp" as const, required: true });
const reqChoice = (values: readonly string[]) => ({
  customParameterType: "string" as const,
  required: true,
  allowedValues: oneOf(values),
});

// Canonical SharedPropertyTypes imported from com-junkawasaki/west-manifest governance-core (zero local duplication)
export const sptValidationDigest = importSharedPropertyType({
  apiName: "validationDigest",
  packageName: "gov",
  typeHint: "string",
});
export const sptExecutionMode = importSharedPropertyType({
  apiName: "executionMode",
  packageName: "gov",
  typeHint: "string",
});
export const sptEgressPermitted = importSharedPropertyType({
  apiName: "egressPermitted",
  packageName: "gov",
  typeHint: "boolean",
});
export const sptGovernanceStatus = importSharedPropertyType({
  apiName: "governanceStatus",
  packageName: "gov",
  typeHint: "string",
});

// Canonical InterfaceType imported from west-manifest.governance-core
export const extDomainGovernedArtifact = {
  __type: OntologyEntityTypeEnum.INTERFACE_TYPE,
  apiName: "gov.DomainGovernedArtifact",
  displayMetadata: {
    displayName: "DomainGovernedArtifact",
    description: "Canonical governed artifact interface imported from west-manifest governance-core.",
  },
  status: { type: "active" as const },
  extendsInterfaces: [],
  links: [],
  propertiesV2: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
  propertiesV3: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
} as const;
importOntologyEntity(extDomainGovernedArtifact as unknown as Parameters<typeof importOntologyEntity>[0]);

// Canonical parent ObjectTypes imported for cross-ontology defineLink
export const extRepositoryAnchor = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "gov.RepositoryAnchor",
  displayName: "Repository Anchor",
  pluralDisplayName: "Repository Anchors",
  primaryKeyPropertyApiName: "repoId",
  titlePropertyApiName: "repoId",
  properties: [
    { apiName: "repoId", type: "string", displayName: "Repository ID" },
    { apiName: "org", type: "string", displayName: "Owned Organization" },
    { apiName: "verificationState", type: "string", displayName: "Verification State" },
  ],
} as const;
importOntologyEntity(extRepositoryAnchor as unknown as Parameters<typeof importOntologyEntity>[0]);

export const extCanonicalParent = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "oac.SekaiShushuDomain",
  displayName: "Sekai Shushu Domain",
  pluralDisplayName: "Sekai Shushu Domains",
  primaryKeyPropertyApiName: "domainId",
  titlePropertyApiName: "domainId",
  properties: [
    { apiName: "domainId", type: "string", displayName: "Canonical Parent ID" },
    { apiName: "canonicalCode", type: "string", displayName: "Canonical Code" },
  ],
} as const;
importOntologyEntity(extCanonicalParent as unknown as Parameters<typeof importOntologyEntity>[0]);

const interfaceMapping = [
  {
    implements: extDomainGovernedArtifact as unknown as InterfaceType,
    propertyMapping: [
      { interfaceProperty: "gov.validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "gov.executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "gov.egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "gov.governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objCampaign = defineObject({
  apiName: "Campaign",
  displayName: "Campaign",
  pluralDisplayName: "Campaigns",
  description: "A paid advertising campaign managed by cloud-itonami's governor loop, funded via x402 USDC deposits.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    advertiserId: str(),
    status: str(),
    bidModel: str(),
    bidAmountUsd: dbl(),
    budgetMicroUsdc: int(),
    targetingTier: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objCreative = defineObject({
  apiName: "Creative",
  displayName: "Creative",
  pluralDisplayName: "Creatives",
  description: "An ad creative asset served during auction wins, bound to a campaign.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    campaignId: str(),
    format: str(),
    assetUrl: str(),
    widthPx: int(),
    heightPx: int(),
    isActive: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objPlacementSlot = defineObject({
  apiName: "PlacementSlot",
  displayName: "Placement Slot",
  pluralDisplayName: "Placement Slots",
  description: "A publisher placement slot on a page or app surface that requests ads via /serve.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    publisherId: str(),
    slotName: str(),
    tier: str(),
    geoRegion: str(),
    maxImpressionsPerHour: int(),
    isActive: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objBillingEvent = defineObject({
  apiName: "BillingEvent",
  displayName: "Billing Event",
  pluralDisplayName: "Billing Events",
  description: "An impression or click event POSTed to /event, accruing against the advertiser's prepaid balance.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    campaignId: str(),
    eventKind: str(),
    chargeMicroUsdc: int(),
    placementSlotId: str(),
    occurredAt: ts(),
    isVerified: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objTopUpTransaction = defineObject({
  apiName: "TopUpTransaction",
  displayName: "Top-Up Transaction",
  pluralDisplayName: "Top-Up Transactions",
  description: "An x402 USDC on-chain deposit verified via treasury over a keyless Base RPC.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    advertiserId: str(),
    txHash: str(),
    amountMicroUsdc: int(),
    verificationStatus: str(),
    verifiedAt: ts(),
    chainId: int(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objHouseAd = defineObject({
  apiName: "HouseAd",
  displayName: "House Ad",
  pluralDisplayName: "House Ads",
  description: "A first-party promotional ad served when no paid campaign wins the auction.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    creativeUrl: str(),
    format: str(),
    isActive: bool(),
    fallbackPriority: int(),
    lastServedAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkCampaignHasCreative = defineLink({
  apiName: "campaignHasCreative",
  one: {
    object: objCampaign,
    metadata: {
      apiName: "creatives",
      displayName: "creatives",
      pluralDisplayName: "creatives",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objCreative,
    metadata: {
      apiName: "campaign",
      displayName: "campaign",
      pluralDisplayName: "campaign",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkCampaignHasBillingEvent = defineLink({
  apiName: "campaignHasBillingEvent",
  one: {
    object: objCampaign,
    metadata: {
      apiName: "billingEvents",
      displayName: "billingEvents",
      pluralDisplayName: "billingEvents",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objBillingEvent,
    metadata: {
      apiName: "campaign",
      displayName: "campaign",
      pluralDisplayName: "campaign",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkBillingEventOccuredAtSlot = defineLink({
  apiName: "billingEventOccuredAtSlot",
  one: {
    object: objBillingEvent,
    metadata: {
      apiName: "billingEvents",
      displayName: "billingEvents",
      pluralDisplayName: "billingEvents",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objPlacementSlot,
    metadata: {
      apiName: "placementSlot",
      displayName: "placementSlot",
      pluralDisplayName: "placementSlot",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkTopUpFundsCampaign = defineLink({
  apiName: "topUpFundsCampaign",
  one: {
    object: objTopUpTransaction,
    metadata: {
      apiName: "topUps",
      displayName: "topUps",
      pluralDisplayName: "topUps",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objCampaign,
    metadata: {
      apiName: "campaign",
      displayName: "campaign",
      pluralDisplayName: "campaign",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkPlacementSlotServesHouseAd = defineLink({
  apiName: "placementSlotServesHouseAd",
  one: {
    object: objPlacementSlot,
    metadata: {
      apiName: "houseAds",
      displayName: "houseAds",
      pluralDisplayName: "houseAds",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objHouseAd,
    metadata: {
      apiName: "placementSlot",
      displayName: "placementSlot",
      pluralDisplayName: "placementSlot",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkToRepositoryAnchor = defineLink({
  apiName: "itonamiAdserverToRepositoryAnchor",
  one: {
    object: extRepositoryAnchor as unknown as ObjectType,
    metadata: {
      apiName: "itonamiAdserverGovernedRecords",
      displayName: "itonamiAdserverGovernedRecords",
      pluralDisplayName: "itonamiAdserverGovernedRecords",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objCampaign,
    metadata: {
      apiName: "repositoryAnchor",
      displayName: "repositoryAnchor",
      pluralDisplayName: "repositoryAnchor",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "repositoryAnchorId",
});

export const linkToCanonicalParent = defineLink({
  apiName: "itonamiAdserverToCanonicalParent",
  one: {
    object: extCanonicalParent as unknown as ObjectType,
    metadata: {
      apiName: "itonamiAdserverDomainItems",
      displayName: "itonamiAdserverDomainItems",
      pluralDisplayName: "itonamiAdserverDomainItems",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objCampaign,
    metadata: {
      apiName: "canonicalDomain",
      displayName: "canonicalDomain",
      pluralDisplayName: "canonicalDomain",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "canonicalTargetId",
});

export const actionActivateCampaign = defineCreateObjectAction({
  objectType: objCampaign,
  apiName: "activate-campaign",
  displayName: "Activate Campaign",
  description: "Transition a campaign from paused or draft status to active, enabling auction participation.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    advertiserId: reqStr(),
    status: reqStr(),
    bidModel: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionPauseCampaign = defineCreateObjectAction({
  objectType: objCampaign,
  apiName: "pause-campaign",
  displayName: "Pause Campaign",
  description: "Halt a campaign's auction participation without consuming remaining budget.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    advertiserId: reqStr(),
    status: reqStr(),
    bidModel: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionVerifyTopupTransaction = defineCreateObjectAction({
  objectType: objTopUpTransaction,
  apiName: "verify-topup-transaction",
  displayName: "Verify Top-Up Transaction",
  description: "Confirm on-chain verification of an x402 USDC deposit via treasury RPC.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    advertiserId: reqStr(),
    txHash: reqStr(),
    amountMicroUsdc: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRecordBillingEvent = defineCreateObjectAction({
  objectType: objBillingEvent,
  apiName: "record-billing-event",
  displayName: "Record Billing Event",
  description: "Log an impression or click event and accrue the charge against the campaign budget.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    campaignId: reqStr(),
    eventKind: reqStr(),
    chargeMicroUsdc: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionApproveCreative = defineCreateObjectAction({
  objectType: objCreative,
  apiName: "approve-creative",
  displayName: "Approve Creative",
  description: "Mark a creative as approved for serving after review pipeline completion.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    campaignId: reqStr(),
    format: reqStr(),
    assetUrl: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionDeactivatePlacementSlot = defineCreateObjectAction({
  objectType: objPlacementSlot,
  apiName: "deactivate-placement-slot",
  displayName: "Deactivate Placement Slot",
  description: "Disable a placement slot from serving ad requests.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    publisherId: reqStr(),
    slotName: reqStr(),
    tier: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
