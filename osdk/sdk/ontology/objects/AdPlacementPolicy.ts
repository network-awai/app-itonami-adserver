import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { AdCampaignRegistry } from './AdCampaignRegistry.js';
import type { GrowthEvidenceObservation } from './GrowthEvidenceObservation.js';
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

export namespace AdPlacementPolicy {
  export type PropertyKeys =
    | 'billingRail'
    | 'cronScriptName'
    | 'dryRunVerified'
    | 'egressPermitted'
    | 'executionMode'
    | 'houseFallbackEnabled'
    | 'policyId'
    | 'profileId'
    | 'profileSchemaVersion'
    | 'registryId'
    | 'slotName'
    | 'status'
    | 'tier'
    | 'validationDigest'
    | 'verifiedAt';

  export interface Links {
    readonly campaignRegistry: $SingleLinkAccessor<AdCampaignRegistry>;
    readonly growthObservations: GrowthEvidenceObservation.ObjectSet;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'BillingRail'
     */
    readonly billingRail: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CronScriptName'
     */
    readonly cronScriptName: $PropType['string'] | undefined;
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
     *   display name: 'HouseFallbackEnabled'
     */
    readonly houseFallbackEnabled: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'PolicyId'
     */
    readonly policyId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'ProfileId'
     */
    readonly profileId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ProfileSchemaVersion'
     */
    readonly profileSchemaVersion: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RegistryId'
     */
    readonly registryId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SlotName'
     */
    readonly slotName: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Status'
     */
    readonly status: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Tier'
     */
    readonly tier: $PropType['string'] | undefined;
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

  export interface ObjectSet extends $ObjectSet<AdPlacementPolicy, AdPlacementPolicy.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AdPlacementPolicy.Props = keyof AdPlacementPolicy.Props,
  > = $Osdk.Instance<AdPlacementPolicy, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AdPlacementPolicy.Props = keyof AdPlacementPolicy.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface AdPlacementPolicy extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'AdPlacementPolicy';
  primaryKeyApiName: 'policyId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: AdPlacementPolicy.ObjectSet;
    props: AdPlacementPolicy.Props;
    linksType: AdPlacementPolicy.Links;
    strictProps: AdPlacementPolicy.StrictProps;
    requiredProps: 'policyId';
    apiName: 'AdPlacementPolicy';
    description: 'Governed placement policy for first-party ad slots, tier constraints, billing rail, and Hermes profile runtime binding.';
    displayName: 'Ad Placement Policy';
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
      growthObservations: $ObjectMetadata.Link<GrowthEvidenceObservation, true>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'policyId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'BillingRail'
       */
      billingRail: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CronScriptName'
       */
      cronScriptName: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'HouseFallbackEnabled'
       */
      houseFallbackEnabled: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'PolicyId'
       */
      policyId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ProfileId'
       */
      profileId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ProfileSchemaVersion'
       */
      profileSchemaVersion: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RegistryId'
       */
      registryId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SlotName'
       */
      slotName: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Status'
       */
      status: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Tier'
       */
      tier: $PropertyDef<'string', 'nullable', 'single'>;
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
    rid: 'ri.AdPlacementPolicy';
    status: 'ACTIVE';
    titleProperty: 'slotName';
    type: 'object';
    visibility: undefined;
  };
}

export const AdPlacementPolicy = {
  type: 'object',
  apiName: 'AdPlacementPolicy',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'policyId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.AdPlacementPolicy',
  },
} satisfies AdPlacementPolicy & { internalDoNotUseMetadata: { rid: string } } as AdPlacementPolicy;
