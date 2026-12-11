import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { AdCatalogSnapshot } from './AdCatalogSnapshot.js';
import type { AdPlacementPolicy } from './AdPlacementPolicy.js';
import type { VerificationRun } from './VerificationRun.js';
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

export namespace AdCampaignRegistry {
  export type PropertyKeys =
    | 'campaignCount'
    | 'campaignsSha256'
    | 'dryRunVerified'
    | 'egressPermitted'
    | 'executionMode'
    | 'generatedAt'
    | 'inputsSha256'
    | 'registryId'
    | 'schemaVersion'
    | 'sidecarSha256'
    | 'sourceFile'
    | 'sourceVar'
    | 'status'
    | 'validationDigest'
    | 'verifiedAt'
    | 'withheldCount';

  export interface Links {
    readonly catalogSnapshots: AdCatalogSnapshot.ObjectSet;
    readonly placementPolicies: AdPlacementPolicy.ObjectSet;
    readonly verificationRuns: VerificationRun.ObjectSet;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'CampaignCount'
     */
    readonly campaignCount: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CampaignsSha256'
     */
    readonly campaignsSha256: $PropType['string'] | undefined;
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
     *   display name: 'GeneratedAt'
     */
    readonly generatedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'InputsSha256'
     */
    readonly inputsSha256: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RegistryId'
     */
    readonly registryId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'SchemaVersion'
     */
    readonly schemaVersion: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SidecarSha256'
     */
    readonly sidecarSha256: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SourceFile'
     */
    readonly sourceFile: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SourceVar'
     */
    readonly sourceVar: $PropType['string'] | undefined;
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
    /**
     *   property status: active
     *
     *   display name: 'WithheldCount'
     */
    readonly withheldCount: $PropType['integer'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<AdCampaignRegistry, AdCampaignRegistry.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AdCampaignRegistry.Props = keyof AdCampaignRegistry.Props,
  > = $Osdk.Instance<AdCampaignRegistry, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AdCampaignRegistry.Props = keyof AdCampaignRegistry.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface AdCampaignRegistry extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'AdCampaignRegistry';
  primaryKeyApiName: 'registryId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: AdCampaignRegistry.ObjectSet;
    props: AdCampaignRegistry.Props;
    linksType: AdCampaignRegistry.Links;
    strictProps: AdCampaignRegistry.StrictProps;
    requiredProps: 'registryId';
    apiName: 'AdCampaignRegistry';
    description: 'Verified static campaign registry derived from wrangler.jsonc CAMPAIGNS_JSON and public/campaigns.json with SHA-256 sidecar parity.';
    displayName: 'Ad Campaign Registry';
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
      catalogSnapshots: $ObjectMetadata.Link<AdCatalogSnapshot, true>;
      placementPolicies: $ObjectMetadata.Link<AdPlacementPolicy, true>;
      verificationRuns: $ObjectMetadata.Link<VerificationRun, true>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'registryId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'CampaignCount'
       */
      campaignCount: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CampaignsSha256'
       */
      campaignsSha256: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'GeneratedAt'
       */
      generatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'InputsSha256'
       */
      inputsSha256: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RegistryId'
       */
      registryId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SchemaVersion'
       */
      schemaVersion: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SidecarSha256'
       */
      sidecarSha256: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SourceFile'
       */
      sourceFile: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SourceVar'
       */
      sourceVar: $PropertyDef<'string', 'nullable', 'single'>;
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
      /**
       *   property status: active
       *
       *   display name: 'WithheldCount'
       */
      withheldCount: $PropertyDef<'integer', 'nullable', 'single'>;
    };
    rid: 'ri.AdCampaignRegistry';
    status: 'ACTIVE';
    titleProperty: 'schemaVersion';
    type: 'object';
    visibility: undefined;
  };
}

export const AdCampaignRegistry = {
  type: 'object',
  apiName: 'AdCampaignRegistry',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'registryId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.AdCampaignRegistry',
  },
} satisfies AdCampaignRegistry & { internalDoNotUseMetadata: { rid: string } } as AdCampaignRegistry;
