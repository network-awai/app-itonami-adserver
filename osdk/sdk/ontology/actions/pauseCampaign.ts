import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace pauseCampaign {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    advertiserId: {
      displayName: 'AdvertiserId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    bidAmountUsd: {
      displayName: 'BidAmountUsd';
      multiplicity: false;
      nullable: true;
      type: 'double';
    };
    bidModel: {
      displayName: 'BidModel';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    budgetMicroUsdc: {
      displayName: 'BudgetMicroUsdc';
      multiplicity: false;
      nullable: true;
      type: 'integer';
    };
    canonicalTargetId: {
      displayName: 'CanonicalTargetId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    egressPermitted: {
      displayName: 'EgressPermitted';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    entityId: {
      displayName: 'EntityId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    executionMode: {
      displayName: 'ExecutionMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    ontologyVerificationState: {
      displayName: 'OntologyVerificationState';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    repositoryAnchorId: {
      displayName: 'RepositoryAnchorId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    status: {
      displayName: 'Status';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    targetingTier: {
      displayName: 'TargetingTier';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    updatedAt: {
      displayName: 'UpdatedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Halt a campaign's auction participation without consuming remaining budget.
   */
  export interface Params {
    readonly advertiserId: ActionParam.PrimitiveType<'string'>;

    readonly bidAmountUsd?: ActionParam.PrimitiveType<'double'> | null;

    readonly bidModel: ActionParam.PrimitiveType<'string'>;

    readonly budgetMicroUsdc?: ActionParam.PrimitiveType<'integer'> | null;

    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly status: ActionParam.PrimitiveType<'string'>;

    readonly targetingTier?: ActionParam.PrimitiveType<'string'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Halt a campaign's auction participation without consuming remaining budget.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: pauseCampaign.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<pauseCampaign.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Halt a campaign's auction participation without consuming remaining budget.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} advertiserId
 * @param {ActionParam.PrimitiveType<"double">} [bidAmountUsd]
 * @param {ActionParam.PrimitiveType<"string">} bidModel
 * @param {ActionParam.PrimitiveType<"integer">} [budgetMicroUsdc]
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"string">} status
 * @param {ActionParam.PrimitiveType<"string">} [targetingTier]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface pauseCampaign extends ActionDefinition<pauseCampaign.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'pauseCampaign';
    description: "Halt a campaign's auction participation without consuming remaining budget.";
    displayName: 'Pause Campaign';
    modifiedEntities: {
      Campaign: {
        created: true;
        modified: false;
      };
    };
    parameters: pauseCampaign.ParamsDefinition;
    rid: 'ri.action.pause-campaign';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'pause-campaign';

    signatures: pauseCampaign.Signatures;
  };
  apiName: 'pauseCampaign';
  type: 'action';
  unsanitizedApiName: 'pause-campaign';
  osdkMetadata: typeof $osdkMetadata;
}

export const pauseCampaign: pauseCampaign = {
  apiName: 'pauseCampaign',
  type: 'action',
  unsanitizedApiName: 'pause-campaign',
  osdkMetadata: $osdkMetadata,
};
