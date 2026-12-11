import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace recordGrowthObservation {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    advertiserLeads: {
      displayName: 'AdvertiserLeads';
      multiplicity: false;
      nullable: false;
      type: 'integer';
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
    evidenceFloorPassed: {
      displayName: 'EvidenceFloorPassed';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    evidenceStatus: {
      displayName: 'EvidenceStatus';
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
    measuredAt: {
      displayName: 'MeasuredAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    measureRowCount: {
      displayName: 'MeasureRowCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    observationId: {
      displayName: 'ObservationId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    policyId: {
      displayName: 'PolicyId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    recordedAt: {
      displayName: 'RecordedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    status: {
      displayName: 'Status';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    summary: {
      displayName: 'Summary';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    unmeasuredNullVerified: {
      displayName: 'UnmeasuredNullVerified';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Record a Murakumo growth evidence observation after enforcing the MEASURE>=1 evidence floor and unmeasured=null discipline.
   */
  export interface Params {
    readonly advertiserLeads: ActionParam.PrimitiveType<'integer'>;

    readonly dryRunVerified: ActionParam.PrimitiveType<'boolean'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly evidenceFloorPassed: ActionParam.PrimitiveType<'boolean'>;

    readonly evidenceStatus: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly measuredAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly measureRowCount: ActionParam.PrimitiveType<'integer'>;

    readonly observationId: ActionParam.PrimitiveType<'string'>;

    readonly policyId: ActionParam.PrimitiveType<'string'>;

    readonly recordedAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly status: ActionParam.PrimitiveType<'string'>;

    readonly summary: ActionParam.PrimitiveType<'string'>;

    readonly unmeasuredNullVerified: ActionParam.PrimitiveType<'boolean'>;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Record a Murakumo growth evidence observation after enforcing the MEASURE>=1 evidence floor and unmeasured=null discipline.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: recordGrowthObservation.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<recordGrowthObservation.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Record a Murakumo growth evidence observation after enforcing the MEASURE>=1 evidence floor and unmeasured=null discipline.
 * @param {ActionParam.PrimitiveType<"integer">} advertiserLeads
 * @param {ActionParam.PrimitiveType<"boolean">} dryRunVerified
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"boolean">} evidenceFloorPassed
 * @param {ActionParam.PrimitiveType<"string">} evidenceStatus
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"timestamp">} measuredAt
 * @param {ActionParam.PrimitiveType<"integer">} measureRowCount
 * @param {ActionParam.PrimitiveType<"string">} observationId
 * @param {ActionParam.PrimitiveType<"string">} policyId
 * @param {ActionParam.PrimitiveType<"timestamp">} recordedAt
 * @param {ActionParam.PrimitiveType<"string">} status
 * @param {ActionParam.PrimitiveType<"string">} summary
 * @param {ActionParam.PrimitiveType<"boolean">} unmeasuredNullVerified
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface recordGrowthObservation extends ActionDefinition<recordGrowthObservation.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'recordGrowthObservation';
    description: 'Record a Murakumo growth evidence observation after enforcing the MEASURE>=1 evidence floor and unmeasured=null discipline.';
    displayName: 'Record Growth Observation';
    modifiedEntities: {
      GrowthEvidenceObservation: {
        created: true;
        modified: false;
      };
    };
    parameters: recordGrowthObservation.ParamsDefinition;
    rid: 'ri.action.record-growth-observation';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'record-growth-observation';

    signatures: recordGrowthObservation.Signatures;
  };
  apiName: 'recordGrowthObservation';
  type: 'action';
  unsanitizedApiName: 'record-growth-observation';
  osdkMetadata: typeof $osdkMetadata;
}

export const recordGrowthObservation: recordGrowthObservation = {
  apiName: 'recordGrowthObservation',
  type: 'action',
  unsanitizedApiName: 'record-growth-observation',
  osdkMetadata: $osdkMetadata,
};
