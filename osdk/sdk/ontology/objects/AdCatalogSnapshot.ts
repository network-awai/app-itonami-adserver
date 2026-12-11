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

export namespace AdCatalogSnapshot {
  export type PropertyKeys =
    | 'billingRail'
    | 'campaignCount'
    | 'catalogSha256'
    | 'dryRunVerified'
    | 'egressPermitted'
    | 'executionMode'
    | 'generatedAt'
    | 'inputsSha256'
    | 'registryId'
    | 'schemaVersion'
    | 'sidecarSha256'
    | 'slotCount'
    | 'snapshotId'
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
     *   display name: 'BillingRail'
     */
    readonly billingRail: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CampaignCount'
     */
    readonly campaignCount: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CatalogSha256'
     */
    readonly catalogSha256: $PropType['string'] | undefined;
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
    readonly registryId: $PropType['string'] | undefined;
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
     *   display name: 'SlotCount'
     */
    readonly slotCount: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SnapshotId'
     */
    readonly snapshotId: $PropType['string'];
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

  export interface ObjectSet extends $ObjectSet<AdCatalogSnapshot, AdCatalogSnapshot.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AdCatalogSnapshot.Props = keyof AdCatalogSnapshot.Props,
  > = $Osdk.Instance<AdCatalogSnapshot, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AdCatalogSnapshot.Props = keyof AdCatalogSnapshot.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface AdCatalogSnapshot extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'AdCatalogSnapshot';
  primaryKeyApiName: 'snapshotId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: AdCatalogSnapshot.ObjectSet;
    props: AdCatalogSnapshot.Props;
    linksType: AdCatalogSnapshot.Links;
    strictProps: AdCatalogSnapshot.StrictProps;
    requiredProps: 'snapshotId';
    apiName: 'AdCatalogSnapshot';
    description: 'Verified static catalog snapshot derived from public/catalog.json and public/catalog.json.sha256, linked to its parent AdCampaignRegistry.';
    displayName: 'Ad Catalog Snapshot';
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
    primaryKeyApiName: 'snapshotId';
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
       *   display name: 'CampaignCount'
       */
      campaignCount: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CatalogSha256'
       */
      catalogSha256: $PropertyDef<'string', 'nullable', 'single'>;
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
      registryId: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'SlotCount'
       */
      slotCount: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SnapshotId'
       */
      snapshotId: $PropertyDef<'string', 'non-nullable', 'single'>;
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
    rid: 'ri.AdCatalogSnapshot';
    status: 'ACTIVE';
    titleProperty: 'schemaVersion';
    type: 'object';
    visibility: undefined;
  };
}

export const AdCatalogSnapshot = {
  type: 'object',
  apiName: 'AdCatalogSnapshot',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'snapshotId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.AdCatalogSnapshot',
  },
} satisfies AdCatalogSnapshot & { internalDoNotUseMetadata: { rid: string } } as AdCatalogSnapshot;
