<!-- Auto-generated from osdk/ontology.mts + osdk/ontology.oac.kotoba. Do not hand-edit. -->
# network-awai/app-itonami-adserver — Palantir OSDK & Kotoba OaC

- **Ontology RID**: `ri.ontology.main.ontology.network-awai-app-itonami-adserver-v1`
- **Display Name**: Itonami Ad Server Ontology
- **Verification State**: `hypothesis`
- **Canonical Interface**: `gov.DomainGovernedArtifact` (zero local interface duplication)
- **Canonical Parent Target**: `oac.SekaiShushuDomain`
- **Cross-Ontology Links (2)**: `itonamiAdserverToRepositoryAnchor` -> `gov.RepositoryAnchor`, `itonamiAdserverToCanonicalParent` -> `oac.SekaiShushuDomain`
- **Indexed Markdown Artifacts**: 61 (`osdk/docs-manifest.oac.kotoba`)

## Local ObjectTypes (6)
- `Campaign` (PK: `entityId`) — A paid advertising campaign managed by cloud-itonami's governor loop, funded via x402 USDC deposits.
- `Creative` (PK: `entityId`) — An ad creative asset served during auction wins, bound to a campaign.
- `PlacementSlot` (PK: `entityId`) — A publisher placement slot on a page or app surface that requests ads via /serve.
- `BillingEvent` (PK: `entityId`) — An impression or click event POSTed to /event, accruing against the advertiser's prepaid balance.
- `TopUpTransaction` (PK: `entityId`) — An x402 USDC on-chain deposit verified via treasury over a keyless Base RPC.
- `HouseAd` (PK: `entityId`) — A first-party promotional ad served when no paid campaign wins the auction.
