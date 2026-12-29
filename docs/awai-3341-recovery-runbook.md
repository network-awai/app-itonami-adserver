# AWAI-3341 Recovery Runbook (`adnetwork-scout` Export & Yataverse B2 Contract)

- **Linear**: `AWAI-4803` (related: `AWAI-3341`, `AWAI-3335`, `AWAI-3260`)
- **Handan scope**: `codex:AWAI-4803`
- **Status (2026-12-29)**: **`AWAI-3341` is NOT resolved (`blocked-403-requires-owner`).**

Do not publish partial or synthetic rows into `public/adnetwork-scout/advertisers.v1.json`. Leave PR #23 (`KOTOBA-159`) untouched.

## Verified State (2026-12-29)

- **Public scout export URL**: `https://raw.githubusercontent.com/network-awai/app-itonami-adserver/main/public/adnetwork-scout/advertisers.v1.json` returns **HTTP 404** (`public/adnetwork-scout/` contains only `README.md`).
- **R2 Data Catalog access**: `AWAI-3341` remains blocked on the Cloudflare API token returning **HTTP 403**. Under ADR-0093 and the scout stop-rule, stop immediately on 403 or absent token; never probe alternative credentials or fall back to wrangler OAuth.
- **2026-09-27 encrypted snapshot baseline**: `com-junkawasaki/root` `90-docs/storage/itonami-protected-cloud_itonami-adnetwork_advertiser-20260927.json` records:
  - `table`: `cloud_itonami.adnetwork_advertiser`
  - `snapshot_id`: `590850739748882904`
  - `manifest_cid`: `bafkreifwld45f6gtsifzokcq7xuuuzhxiadcrxb7fdx5cwv6f5han5ltvy`
  - `manifest_sha256`: `b658f9d2f8d3920b972850fde94a64f7400628dc3f28efd15abe2f4e06f573ae`
  - `file_count`: `15`, `total_bytes`: `100269`, `total_records`: `247`
  - `format`: `itonami-ipfs-table-snapshot-v1`, `encrypted`: `true`, `cutover`: `false`

### Campaign Surface Drift (2026-12-29)

| Surface | Observed State | Notes |
| --- | --- | --- |
| `https://ads.x402.nexus/campaigns` | Stale 2026-11-22 bundle (`count: 0`) | Deployed Worker bundle predates `public/campaigns.json`. |
| `public/campaigns.json` | `count: 1` (`yataverse-house-placeholder`, `status: "paused"`) | Matches `public/campaigns.json.sha256` and `public/catalog.json` (`campaigns: 1`). |
| `https://murakumo.cloud/api/v1/ads/inventory` | `campaigns: 1, active: 0, fundingSource: "house"` | Aligns with paused house placeholder. |

To reconcile `ads.x402.nexus/campaigns`, run `pnpm run build` (which executes `scripts/embed_static_json.py`) and perform a separate Worker deploy per [`docs/worker-inventory.md`](worker-inventory.md).

## 1-Command Offline Readiness Check

No credentials are read, printed, or probed:

```sh
pnpm run check:adnetwork-readiness
```

To gate automation so `blocked-403-requires-owner` exits `2`:

```sh
node scripts/adnetwork-export-readiness.mts --require-ready
```

This validates `public/campaigns.json` (+ `.sha256`), `public/catalog.json` (+ `.sha256`), `sponsors/placements.json`, `public/adnetwork-scout/` publication state (`unpublished-404` vs `published-valid` vs `invalid`), and the Yataverse B2 / `yataverse.b2.snapshot.v2` metadata contract (`b2BackedOnly: true`, `r2Used: false`, `fullTextBytesHeld: 0`, `piiExcluded: true`, zero secrets or raw rows).

## Owner-Only `HumanStep` (`AWAI-3341`)

- **Action**: Renew `CF_CATALOG_TOKEN` with `R2 Data Catalog: Read` + `Workers R2 Storage: Read` into the canonical keystore (macOS Keychain, 1Password vault `gftdcojp`, or single-command runtime env injection; never print, commit, or use wrangler OAuth).
- **Precondition**: Owner authority on Cloudflare account `4da88288dc30d9ee257f319d3c33ecf0` (`cloud-itonami-datalake`) is confirmed and `public/adnetwork-scout/` contains no partial or synthetic export.
- **Completion signal**: `scripts/adnetwork-export-readiness.mts` reports `tokenReady: true` after consuming sanitized `scripts/adnetwork_public_export.py --check` output with exit code `0`.
- **Ordering constraint**: Do not publish a partial or synthetic export into `public/adnetwork-scout/advertisers.v1.json` before `tokenReady` is confirmed and a real authorized catalog read succeeds.
- **Permission note**: `scripts/adnetwork_public_export.py --check` currently asserts `R2 Data Catalog: Edit` + `Workers R2 Storage: Edit` (shared writer contract); align `--check` to Read-only for export or supply a write-capable token when running that script directly.

## Path A: R2 Data Catalog → Static Export (After Token Renewal)

1. Run the sanitized readiness probe and pipe its status (never the token value) into the `.mts` gate:

   ```sh
   python3 scripts/adnetwork_public_export.py --check | \
     node scripts/adnetwork-export-readiness.mts --check-report - --check-exit-code 0 --require-ready
   ```

   Stop immediately if `--check` exits non-zero or reports 403 / missing permissions.

2. Export from the catalog (pyiceberg venv + `datalake_catalog.py` required):

   ```sh
   python3 scripts/adnetwork_public_export.py --out public/adnetwork-scout
   ```

3. Verify offline integrity and review rows (no email-like values or private columns):

   ```sh
   pnpm run check:adnetwork-readiness
   pnpm run check:osdk
   git diff --stat public/adnetwork-scout
   ```

4. Open a reviewed PR to `main`. Merging publishes `public/adnetwork-scout/advertisers.v1.json` and `.sha256`.

## Path B: Yataverse B2 / `snapshot/v2` Alternative (No R2 Read Required)

`cutover` is currently `false`, and the 2026-09-27 snapshot is a historical 247-record baseline — not a live catalog replacement. When recovering from it without R2 access:

1. Fetch the encrypted manifest from `https://yataverse.com/ipfs/bafkreifwld45f6gtsifzokcq7xuuuzhxiadcrxb7fdx5cwv6f5han5ltvy` and verify SHA-256 equals `b658f9d2f8d3920b972850fde94a64f7400628dc3f28efd15abe2f4e06f573ae`.
2. On an authorized operator host only, decrypt the manifest and Parquet shards using the Kagi master key into an ephemeral private temporary directory (never copy keys to Git, chat, or remote gateways).
3. Project strictly the 6 public columns offline:

   ```sh
   python3 scripts/adnetwork_public_export.py --rows "$EPHEMERAL_DIR/rows.json" --out public/adnetwork-scout
   ```

4. Delete `$EPHEMERAL_DIR` immediately after projection.
5. Run `pnpm run check:adnetwork-readiness` and `pnpm run check:osdk`, review the diff manually, and publish via a reviewed PR to `main` (clearly noting the 2026-09-27 snapshot date).
