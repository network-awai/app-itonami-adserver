import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace registerCampaignRegistry {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    campaignCount: {
      displayName: 'CampaignCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    campaignsSha256: {
      displayName: 'CampaignsSha256';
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
    sourceFile: {
      displayName: 'SourceFile';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    sourceVar: {
      displayName: 'SourceVar';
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
    withheldCount: {
      displayName: 'WithheldCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
  };

  /**
   * Verify and register public/campaigns.json and its SHA-256 sidecar digest under ADR-2608130100 & ADR-0093.
   */
  export interface Params {
    readonly campaignCount: ActionParam.PrimitiveType<'integer'>;

    readonly campaignsSha256: ActionParam.PrimitiveType<'string'>;

    readonly dryRunVerified: ActionParam.PrimitiveType<'boolean'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly generatedAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly inputsSha256: ActionParam.PrimitiveType<'string'>;

    readonly registryId: ActionParam.PrimitiveType<'string'>;

    readonly schemaVersion: ActionParam.PrimitiveType<'string'>;

    readonly sidecarSha256: ActionParam.PrimitiveType<'string'>;

    readonly sourceFile: ActionParam.PrimitiveType<'string'>;

    readonly sourceVar: ActionParam.PrimitiveType<'string'>;

    readonly status: ActionParam.PrimitiveType<'string'>;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;

    readonly verifiedAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly withheldCount: ActionParam.PrimitiveType<'integer'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Verify and register public/campaigns.json and its SHA-256 sidecar digest under ADR-2608130100 & ADR-0093.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: registerCampaignRegistry.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<registerCampaignRegistry.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Verify and register public/campaigns.json and its SHA-256 sidecar digest under ADR-2608130100 & ADR-0093.
 * @param {ActionParam.PrimitiveType<"integer">} campaignCount
 * @param {ActionParam.PrimitiveType<"string">} campaignsSha256
 * @param {ActionParam.PrimitiveType<"boolean">} dryRunVerified
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"timestamp">} generatedAt
 * @param {ActionParam.PrimitiveType<"string">} inputsSha256
 * @param {ActionParam.PrimitiveType<"string">} registryId
 * @param {ActionParam.PrimitiveType<"string">} schemaVersion
 * @param {ActionParam.PrimitiveType<"string">} sidecarSha256
 * @param {ActionParam.PrimitiveType<"string">} sourceFile
 * @param {ActionParam.PrimitiveType<"string">} sourceVar
 * @param {ActionParam.PrimitiveType<"string">} status
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 * @param {ActionParam.PrimitiveType<"timestamp">} verifiedAt
 * @param {ActionParam.PrimitiveType<"integer">} withheldCount
 */
export interface registerCampaignRegistry extends ActionDefinition<registerCampaignRegistry.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'registerCampaignRegistry';
    description: 'Verify and register public/campaigns.json and its SHA-256 sidecar digest under ADR-2608130100 & ADR-0093.';
    displayName: 'Register Campaign Registry';
    modifiedEntities: {
      AdCampaignRegistry: {
        created: true;
        modified: false;
      };
    };
    parameters: registerCampaignRegistry.ParamsDefinition;
    rid: 'ri.action.register-campaign-registry';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'register-campaign-registry';

    signatures: registerCampaignRegistry.Signatures;
  };
  apiName: 'registerCampaignRegistry';
  type: 'action';
  unsanitizedApiName: 'register-campaign-registry';
  osdkMetadata: typeof $osdkMetadata;
}

export const registerCampaignRegistry: registerCampaignRegistry = {
  apiName: 'registerCampaignRegistry',
  type: 'action',
  unsanitizedApiName: 'register-campaign-registry',
  osdkMetadata: $osdkMetadata,
};
