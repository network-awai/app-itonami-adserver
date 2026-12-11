import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace registerPlacementPolicy {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    billingRail: {
      displayName: 'BillingRail';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    cronScriptName: {
      displayName: 'CronScriptName';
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
    houseFallbackEnabled: {
      displayName: 'HouseFallbackEnabled';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    policyId: {
      displayName: 'PolicyId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    profileId: {
      displayName: 'ProfileId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    profileSchemaVersion: {
      displayName: 'ProfileSchemaVersion';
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
    slotName: {
      displayName: 'SlotName';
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
    tier: {
      displayName: 'Tier';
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
   * Register a placement policy governing a first-party ad slot and its zero-.sh Hermes cron binding.
   */
  export interface Params {
    readonly billingRail: ActionParam.PrimitiveType<'string'>;

    readonly cronScriptName: ActionParam.PrimitiveType<'string'>;

    readonly dryRunVerified: ActionParam.PrimitiveType<'boolean'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly houseFallbackEnabled: ActionParam.PrimitiveType<'boolean'>;

    readonly policyId: ActionParam.PrimitiveType<'string'>;

    readonly profileId: ActionParam.PrimitiveType<'string'>;

    readonly profileSchemaVersion: ActionParam.PrimitiveType<'string'>;

    readonly registryId: ActionParam.PrimitiveType<'string'>;

    readonly slotName: ActionParam.PrimitiveType<'string'>;

    readonly status: ActionParam.PrimitiveType<'string'>;

    readonly tier: ActionParam.PrimitiveType<'string'>;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;

    readonly verifiedAt: ActionParam.PrimitiveType<'timestamp'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Register a placement policy governing a first-party ad slot and its zero-.sh Hermes cron binding.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: registerPlacementPolicy.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<registerPlacementPolicy.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Register a placement policy governing a first-party ad slot and its zero-.sh Hermes cron binding.
 * @param {ActionParam.PrimitiveType<"string">} billingRail
 * @param {ActionParam.PrimitiveType<"string">} cronScriptName
 * @param {ActionParam.PrimitiveType<"boolean">} dryRunVerified
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"boolean">} houseFallbackEnabled
 * @param {ActionParam.PrimitiveType<"string">} policyId
 * @param {ActionParam.PrimitiveType<"string">} profileId
 * @param {ActionParam.PrimitiveType<"string">} profileSchemaVersion
 * @param {ActionParam.PrimitiveType<"string">} registryId
 * @param {ActionParam.PrimitiveType<"string">} slotName
 * @param {ActionParam.PrimitiveType<"string">} status
 * @param {ActionParam.PrimitiveType<"string">} tier
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 * @param {ActionParam.PrimitiveType<"timestamp">} verifiedAt
 */
export interface registerPlacementPolicy extends ActionDefinition<registerPlacementPolicy.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'registerPlacementPolicy';
    description: 'Register a placement policy governing a first-party ad slot and its zero-.sh Hermes cron binding.';
    displayName: 'Register Placement Policy';
    modifiedEntities: {
      AdPlacementPolicy: {
        created: true;
        modified: false;
      };
    };
    parameters: registerPlacementPolicy.ParamsDefinition;
    rid: 'ri.action.register-placement-policy';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'register-placement-policy';

    signatures: registerPlacementPolicy.Signatures;
  };
  apiName: 'registerPlacementPolicy';
  type: 'action';
  unsanitizedApiName: 'register-placement-policy';
  osdkMetadata: typeof $osdkMetadata;
}

export const registerPlacementPolicy: registerPlacementPolicy = {
  apiName: 'registerPlacementPolicy',
  type: 'action',
  unsanitizedApiName: 'register-placement-policy',
  osdkMetadata: $osdkMetadata,
};
