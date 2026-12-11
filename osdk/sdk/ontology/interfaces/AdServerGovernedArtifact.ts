import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

import type {
  InterfaceDefinition as $InterfaceDefinition,
  InterfaceMetadata as $InterfaceMetadata,
  ObjectSet as $ObjectSet,
  Osdk as $Osdk,
  PropertyValueWireToClient as $PropType,
  SingleLinkAccessor as $SingleLinkAccessor,
} from '@osdk/client';

export type OsdkObjectLinks$AdServerGovernedArtifact = {};

export namespace AdServerGovernedArtifact {
  export type PropertyKeys = 'egressPermitted' | 'executionMode' | 'status' | 'validationDigest';

  export interface Props {
    /**
     *   display name: 'Egress Permitted',
     *
     *   description: Green-Cross ADR-2608130100 egress flag; defaults to false (fail-closed).
     */
    readonly egressPermitted: $PropType['boolean'] | undefined;
    /**
     *   display name: 'Execution Mode',
     *
     *   description: Palantir OSDK governed execution mode (VALIDATE_ONLY or VALIDATE_AND_EXECUTE).
     */
    readonly executionMode: $PropType['string'] | undefined;
    /**
     *   display name: 'Governance Status',
     *
     *   description: Fail-closed OSDK governance status.
     */
    readonly status: $PropType['string'] | undefined;
    /**
     *   display name: 'Validation Digest',
     *
     *   description: Canonical SHA-256 digest binding VALIDATE_ONLY admission to VALIDATE_AND_EXECUTE.
     */
    readonly validationDigest: $PropType['string'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<AdServerGovernedArtifact, AdServerGovernedArtifact.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AdServerGovernedArtifact.Props = keyof AdServerGovernedArtifact.Props,
  > = $Osdk.Instance<AdServerGovernedArtifact, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AdServerGovernedArtifact.Props = keyof AdServerGovernedArtifact.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface AdServerGovernedArtifact extends $InterfaceDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'interface';
  apiName: 'AdServerGovernedArtifact';
  __DefinitionMetadata?: {
    objectSet: AdServerGovernedArtifact.ObjectSet;
    props: AdServerGovernedArtifact.Props;
    linksType: OsdkObjectLinks$AdServerGovernedArtifact;
    strictProps: AdServerGovernedArtifact.StrictProps;
    apiName: 'AdServerGovernedArtifact';
    description: 'Common interface for app-itonami-adserver entities governed under Green-Cross (ADR-2608130100), Credential Cards (ADR-0093), static SHA-256 digest parity, and evidence-floor enforcement.';
    displayName: 'AdServer Governed Artifact';
    implementedBy: [];
    implements: [];
    links: {};
    properties: {
      /**
       *   display name: 'Egress Permitted',
       *
       *   description: Green-Cross ADR-2608130100 egress flag; defaults to false (fail-closed).
       */
      egressPermitted: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   display name: 'Execution Mode',
       *
       *   description: Palantir OSDK governed execution mode (VALIDATE_ONLY or VALIDATE_AND_EXECUTE).
       */
      executionMode: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   display name: 'Governance Status',
       *
       *   description: Fail-closed OSDK governance status.
       */
      status: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   display name: 'Validation Digest',
       *
       *   description: Canonical SHA-256 digest binding VALIDATE_ONLY admission to VALIDATE_AND_EXECUTE.
       */
      validationDigest: $PropertyDef<'string', 'nullable', 'single'>;
    };
    rid: 'ri.interface.AdServerGovernedArtifact';
    type: 'interface';
  };
}

export const AdServerGovernedArtifact = {
  type: 'interface',
  apiName: 'AdServerGovernedArtifact',
  osdkMetadata: $osdkMetadata,
  internalDoNotUseMetadata: {
    rid: 'ri.interface.AdServerGovernedArtifact',
  },
} satisfies AdServerGovernedArtifact & { internalDoNotUseMetadata: { rid: string } } as AdServerGovernedArtifact;
