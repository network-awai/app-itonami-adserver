import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace registerCatalogSnapshot {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    billingRail: {
      displayName: 'BillingRail';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    campaignCount: {
      displayName: 'CampaignCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    catalogSha256: {
      displayName: 'CatalogSha256';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    dryRunVerified: {
      displayName: 'DryRunVerified';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    egressPermitted: {
      displayName: 'EgressPermitted';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    executionMode: {
      displayName: 'ExecutionMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    generatedAt: {
      displayName: 'GeneratedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    inputsSha256: {
      displayName: 'InputsSha256';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    registryId: {
      displayName: 'RegistryId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    schemaVersion: {
      displayName: 'SchemaVersion';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    sidecarSha256: {
      displayName: 'SidecarSha256';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    slotCount: {
      displayName: 'SlotCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    snapshotId: {
      displayName: 'SnapshotId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    status: {
      displayName: 'Status';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    verifiedAt: {
      displayName: 'VerifiedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
  };

  /**
   * Verify and register public/catalog.json and its SHA-256 sidecar digest linked to an AdCampaignRegistry.
   */
  export interface Params {
    readonly billingRail: ActionParam.PrimitiveType<'string'>;

    readonly campaignCount: ActionParam.PrimitiveType<'integer'>;

    readonly catalogSha256: ActionParam.PrimitiveType<'string'>;

    readonly dryRunVerified: ActionParam.PrimitiveType<'boolean'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly generatedAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly inputsSha256: ActionParam.PrimitiveType<'string'>;

    readonly registryId: ActionParam.PrimitiveType<'string'>;

    readonly schemaVersion: ActionParam.PrimitiveType<'string'>;

    readonly sidecarSha256: ActionParam.PrimitiveType<'string'>;

    readonly slotCount: ActionParam.PrimitiveType<'integer'>;

    readonly snapshotId: ActionParam.PrimitiveType<'string'>;

    readonly status: ActionParam.PrimitiveType<'string'>;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;

    readonly verifiedAt: ActionParam.PrimitiveType<'timestamp'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Verify and register public/catalog.json and its SHA-256 sidecar digest linked to an AdCampaignRegistry.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: registerCatalogSnapshot.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<registerCatalogSnapshot.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Verify and register public/catalog.json and its SHA-256 sidecar digest linked to an AdCampaignRegistry.
 * @param {ActionParam.PrimitiveType<"string">} billingRail
 * @param {ActionParam.PrimitiveType<"integer">} campaignCount
 * @param {ActionParam.PrimitiveType<"string">} catalogSha256
 * @param {ActionParam.PrimitiveType<"boolean">} dryRunVerified
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"timestamp">} generatedAt
 * @param {ActionParam.PrimitiveType<"string">} inputsSha256
 * @param {ActionParam.PrimitiveType<"string">} registryId
 * @param {ActionParam.PrimitiveType<"string">} schemaVersion
 * @param {ActionParam.PrimitiveType<"string">} sidecarSha256
 * @param {ActionParam.PrimitiveType<"integer">} slotCount
 * @param {ActionParam.PrimitiveType<"string">} snapshotId
 * @param {ActionParam.PrimitiveType<"string">} status
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 * @param {ActionParam.PrimitiveType<"timestamp">} verifiedAt
 */
export interface registerCatalogSnapshot extends ActionDefinition<registerCatalogSnapshot.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'registerCatalogSnapshot';
    description: 'Verify and register public/catalog.json and its SHA-256 sidecar digest linked to an AdCampaignRegistry.';
    displayName: 'Register Catalog Snapshot';
    modifiedEntities: {
      AdCatalogSnapshot: {
        created: true;
        modified: false;
      };
    };
    parameters: registerCatalogSnapshot.ParamsDefinition;
    rid: 'ri.action.register-catalog-snapshot';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'register-catalog-snapshot';

    signatures: registerCatalogSnapshot.Signatures;
  };
  apiName: 'registerCatalogSnapshot';
  type: 'action';
  unsanitizedApiName: 'register-catalog-snapshot';
  osdkMetadata: typeof $osdkMetadata;
}

export const registerCatalogSnapshot: registerCatalogSnapshot = {
  apiName: 'registerCatalogSnapshot',
  type: 'action',
  unsanitizedApiName: 'register-catalog-snapshot',
  osdkMetadata: $osdkMetadata,
};
