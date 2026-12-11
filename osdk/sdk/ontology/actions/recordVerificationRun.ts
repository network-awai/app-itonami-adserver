import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace recordVerificationRun {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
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
    executionPlane: {
      displayName: 'ExecutionPlane';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    hygieneClean: {
      displayName: 'HygieneClean';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    mjsFileCount: {
      displayName: 'MjsFileCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    registryId: {
      displayName: 'RegistryId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    runId: {
      displayName: 'RunId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    sdkSha256: {
      displayName: 'SdkSha256';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    sdkTreeSha256: {
      displayName: 'SdkTreeSha256';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    shellScriptCount: {
      displayName: 'ShellScriptCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    staticDigestsMatch: {
      displayName: 'StaticDigestsMatch';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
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
   * Record a headless local-node24 or awai-vm-linux verification run with deterministic SDK SHA-256 and zero-.sh/.mjs hygiene.
   */
  export interface Params {
    readonly dryRunVerified: ActionParam.PrimitiveType<'boolean'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly executionPlane: ActionParam.PrimitiveType<'string'>;

    readonly hygieneClean: ActionParam.PrimitiveType<'boolean'>;

    readonly mjsFileCount: ActionParam.PrimitiveType<'integer'>;

    readonly registryId: ActionParam.PrimitiveType<'string'>;

    readonly runId: ActionParam.PrimitiveType<'string'>;

    readonly sdkSha256: ActionParam.PrimitiveType<'string'>;

    readonly sdkTreeSha256: ActionParam.PrimitiveType<'string'>;

    readonly shellScriptCount: ActionParam.PrimitiveType<'integer'>;

    readonly staticDigestsMatch: ActionParam.PrimitiveType<'boolean'>;

    readonly status: ActionParam.PrimitiveType<'string'>;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;

    readonly verifiedAt: ActionParam.PrimitiveType<'timestamp'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Record a headless local-node24 or awai-vm-linux verification run with deterministic SDK SHA-256 and zero-.sh/.mjs hygiene.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: recordVerificationRun.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<recordVerificationRun.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Record a headless local-node24 or awai-vm-linux verification run with deterministic SDK SHA-256 and zero-.sh/.mjs hygiene.
 * @param {ActionParam.PrimitiveType<"boolean">} dryRunVerified
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} executionPlane
 * @param {ActionParam.PrimitiveType<"boolean">} hygieneClean
 * @param {ActionParam.PrimitiveType<"integer">} mjsFileCount
 * @param {ActionParam.PrimitiveType<"string">} registryId
 * @param {ActionParam.PrimitiveType<"string">} runId
 * @param {ActionParam.PrimitiveType<"string">} sdkSha256
 * @param {ActionParam.PrimitiveType<"string">} sdkTreeSha256
 * @param {ActionParam.PrimitiveType<"integer">} shellScriptCount
 * @param {ActionParam.PrimitiveType<"boolean">} staticDigestsMatch
 * @param {ActionParam.PrimitiveType<"string">} status
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 * @param {ActionParam.PrimitiveType<"timestamp">} verifiedAt
 */
export interface recordVerificationRun extends ActionDefinition<recordVerificationRun.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'recordVerificationRun';
    description: 'Record a headless local-node24 or awai-vm-linux verification run with deterministic SDK SHA-256 and zero-.sh/.mjs hygiene.';
    displayName: 'Record Verification Run';
    modifiedEntities: {
      VerificationRun: {
        created: true;
        modified: false;
      };
    };
    parameters: recordVerificationRun.ParamsDefinition;
    rid: 'ri.action.record-verification-run';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'record-verification-run';

    signatures: recordVerificationRun.Signatures;
  };
  apiName: 'recordVerificationRun';
  type: 'action';
  unsanitizedApiName: 'record-verification-run';
  osdkMetadata: typeof $osdkMetadata;
}

export const recordVerificationRun: recordVerificationRun = {
  apiName: 'recordVerificationRun',
  type: 'action',
  unsanitizedApiName: 'record-verification-run',
  osdkMetadata: $osdkMetadata,
};
