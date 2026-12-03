# AWAI-331 T16 synthetic media ledger

The standalone Node CLI gives `own-test` an authoritative SQLite ledger for the draft `own-test-sidebar` slot. It uses standard input and output and requires a pre-created directory below the worktree’s `.agent-output`. Each invocation opens and closes the database. Reads open the database read-only. The only placement state is `draft`, with `catalogListed: false` and `delivery: disabled`. Publication is a separate fixture state.

## Nexus #85 adapter

[AWAI-331 v0.1](https://linear.app/kotobalabs/issue/AWAI-331#comment-f1fd66fa-cfb9-4e07-8ca2-1efc41a557f9) pins [Nexus #85 at `266e8988925094df75ef0da5041cf320eb0d1a79`](https://github.com/network-awai/nexus-x402/pull/85). Its synchronous `reserve(request)` callback can invoke the CLI with `spawnSync` using an argv array and a JSON envelope on stdin. A successful command emits one JSON value on stdout. A rejected command exits 1 and gives the reason on stderr.

Use `node scripts/awai-331-media-ledger.mts` as the command prefix.

| CLI arguments after the script path | Input | Result |
| --- | --- | --- |
| `reserve <output-dir>` | `{ requestJson, approval, receipt }` | Nexus `nexus.go-sidebar-reservation.fixture.v1` acknowledgment with `schema`, `delivery`, `reservationId`, `requestDigest` |
| `read <output-dir> <reservation-id>` | No stdin | `adserver.awai331-media-readback.fixture.v1` record with reservation, digest, quote, receipt, both transaction references, period, placement and publication state |
| `observe <output-dir>` | `adserver.awai331-publication.fixture.v1` observation | Synthetic observation recorded with the reservation, media, evidence ID and observation time |
| `confirm <output-dir>` | Same schema with reservation, media and evidence ID | Updated media readback after matching a recorded observation |

`requestJson` is the exact `JSON.stringify(request)` from the Nexus callback. Preserve that string when wrapping it in the envelope. The digest hashes its UTF-8 bytes. Populate `approval` with `{ id, approved, issuedAt, expiresAt }` from the corresponding Nexus quote and send the complete synthetic `receipt` from Nexus. The adapter checks the receipt digest and matches its quote, media, both references, recipient and quote-specific leg nonce to the approved request. The fixture caller supplies these records in the same trust boundary.

Use `read` by reservation ID after a lost response. A retry with identical request bytes returns the original acknowledgment even after expiry and can omit the approval and receipt. A changed request for the same ID, a new request outside its approval window, and overlapping intervals on the slot fail. Intervals include the start and exclude the end. Nexus should check all four acknowledgment fields before committing its booking.

`observe` takes `schema`, `mode: "local-fixture-test-only"`, `reservationId`, `mediaId: "fixture-publisher"`, a UUIDv4 `evidenceId` and `observedAt` as a UTC Unix millisecond within the reserved interval. It records the simulated observation while the reservation stays `unpublished`. A separate `confirm` matches the reservation, media and evidence ID and advances to `confirmed`. Nexus can pass the confirmed triple to its existing `confirmFixturePublication`. Both ledgers can then be opened independently. The simulated state carries `delivery: disabled` throughout.

## Isolated integration run on macOS

From the adserver worktree, use Node 24 and a local Nexus checkout with the pinned object. The profile denies every socket and confines writes to the designated output directory. The test checks socket denial before opening either ledger. It invokes the actual pinned Nexus callback in-process and crosses to the media ledger over stdio, including when the first response is discarded. The output directory retains both SQLite files and `evidence.json` with exact subprocess arguments, inputs, responses and process IDs.

```sh
node24=/opt/homebrew/opt/node@24/bin/node
nexus="$HOME/github/network-awai/nexus-x402"
fixture=266e8988925094df75ef0da5041cf320eb0d1a79
mkdir -p .agent-output
output=$(mktemp -d "$PWD/.agent-output/t16.XXXXXXXX")
git -C "$nexus" show "${fixture}:host/ad-slot-demo.mts" > "$output/nexus-ad-slot-demo.mts"
/usr/bin/sandbox-exec -D "LEDGER_OUTPUT=$output" -f test/awai-331-media-ledger.sb \
  "$node24" --disable-warning=ExperimentalWarning test/awai-331-media-ledger.integration.mts \
  "$output" "$output/nexus-ad-slot-demo.mts"
```
