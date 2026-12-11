import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { AdCampaignRegistry } from './AdCampaignRegistry.js';
import type {
  PropertyKeys as $PropertyKeys,
  ObjectTypeDefinition as $ObjectTypeDefinition,
  ObjectMetadata as $ObjectMetadata,
} from '@osdk/client';
import type {
  ObjectSet as $ObjectSet,
  Osdk as $Osdk,
  OsdkObject as $OsdkObject,
  PropertyValueWireToClient as $PropType,
  SingleLinkAccessor as $SingleLinkAccessor,
} from '@osdk/client';

export namespace VerificationRun {
  export type PropertyKeys =
    | 'dryRunVerified'
    | 'egressPermitted'
    | 'executionMode'
    | 'executionPlane'
    | 'hygieneClean'
    | 'mjsFileCount'
    | 'registryId'
    | 'runId'
    | 'sdkSha256'
    | 'sdkTreeSha256'
    | 'shellScriptCount'
    | 'staticDigestsMatch'
    | 'status'
    | 'validationDigest'
    | 'verifiedAt';

  export interface Links {
    readonly campaignRegistry: $SingleLinkAccessor<AdCampaignRegistry>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'DryRunVerified'
     */
    readonly dryRunVerified: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EgressPermitted'
     */
    readonly egressPermitted: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExecutionMode'
     */
    readonly executionMode: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExecutionPlane'
     */
    readonly executionPlane: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'HygieneClean'
     */
    readonly hygieneClean: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'MjsFileCount'
     */
    readonly mjsFileCount: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RegistryId'
     */
    readonly registryId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RunId'
     */
    readonly runId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'SdkSha256'
     */
    readonly sdkSha256: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SdkTreeSha256'
     */
    readonly sdkTreeSha256: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ShellScriptCount'
     */
    readonly shellScriptCount: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'StaticDigestsMatch'
     */
    readonly staticDigestsMatch: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Status'
     */
    readonly status: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ValidationDigest'
     */
    readonly validationDigest: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'VerifiedAt'
     */
    readonly verifiedAt: $PropType['timestamp'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<VerificationRun, VerificationRun.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof VerificationRun.Props = keyof VerificationRun.Props,
  > = $Osdk.Instance<VerificationRun, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof VerificationRun.Props = keyof VerificationRun.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface VerificationRun extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'VerificationRun';
  primaryKeyApiName: 'runId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: VerificationRun.ObjectSet;
    props: VerificationRun.Props;
    linksType: VerificationRun.Links;
    strictProps: VerificationRun.StrictProps;
    requiredProps: 'runId';
    apiName: 'VerificationRun';
    description: 'Headless verification receipt across 21mbp (local-node24) and Awai VM (awai-vm-linux) recording SDK tree SHA-256 determinism, digest parity, and zero .sh/.mjs hygiene.';
    displayName: 'Verification Run';
    icon: {
      type: 'blueprint';
      color: '#2D72D2';
      name: 'cube';
    };
    implements: [];
    interfaceMap: {
      AdServerGovernedArtifact: {};
    };
    inverseInterfaceMap: {
      AdServerGovernedArtifact: {};
    };
    links: {
      campaignRegistry: $ObjectMetadata.Link<AdCampaignRegistry, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'runId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'DryRunVerified'
       */
      dryRunVerified: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EgressPermitted'
       */
      egressPermitted: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExecutionMode'
       */
      executionMode: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExecutionPlane'
       */
      executionPlane: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'HygieneClean'
       */
      hygieneClean: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'MjsFileCount'
       */
      mjsFileCount: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RegistryId'
       */
      registryId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RunId'
       */
      runId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SdkSha256'
       */
      sdkSha256: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SdkTreeSha256'
       */
      sdkTreeSha256: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ShellScriptCount'
       */
      shellScriptCount: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'StaticDigestsMatch'
       */
      staticDigestsMatch: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Status'
       */
      status: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ValidationDigest'
       */
      validationDigest: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'VerifiedAt'
       */
      verifiedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
    };
    rid: 'ri.VerificationRun';
    status: 'ACTIVE';
    titleProperty: 'executionPlane';
    type: 'object';
    visibility: undefined;
  };
}

export const VerificationRun = {
  type: 'object',
  apiName: 'VerificationRun',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'runId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.VerificationRun',
  },
} satisfies VerificationRun & { internalDoNotUseMetadata: { rid: string } } as VerificationRun;
