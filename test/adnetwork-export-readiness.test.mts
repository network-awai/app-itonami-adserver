import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import {
  SCOUT_EXPORT_FIELDS,
  SCOUT_EXPORT_SCHEMA,
  YATAVERSE_20260927_SNAPSHOT_METADATA,
  parsePythonCheckOutput,
  runAdnetworkExportReadiness,
  validateYataverseSnapshotContract,
} from "../scripts/adnetwork-export-readiness.mts";

const repoRoot = resolve(import.meta.dirname, "..");
const scriptPath = join(repoRoot, "scripts/adnetwork-export-readiness.mts");

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function writeWithSidecar(dir: string, filename: string, content: string): string {
  writeFileSync(join(dir, filename), content, "utf8");
  const digest = sha256(content);
  writeFileSync(join(dir, `${filename}.sha256`), `${digest}  ${filename}\n`, "utf8");
  return digest;
}

function makeTempRepo(options: {
  campaigns?: unknown[];
  catalogCampaignCount?: number;
  placements?: unknown[];
  withScoutReadme?: boolean;
} = {}): string {
  const root = mkdtempSync(join(tmpdir(), "adnetwork-readiness-test-"));
  mkdirSync(join(root, "public", "adnetwork-scout"), { recursive: true });
  mkdirSync(join(root, "sponsors"), { recursive: true });

  const campaigns = options.campaigns ?? [
    {
      id: "yataverse-house-placeholder",
      advertiser: "yataverse house placeholder (no paid campaign yet)",
      creative: {
        type: "text",
        copy: "Placeholder inventory.",
        "click-url": "https://yataverse.com/",
      },
      bid: { model: "cpm", usd: "0.00" },
      targeting: { tier: "general", formats: ["rectangle"], placements: ["go-wait"] },
      budget: { "total-usd": "0.00", "spent-micros": 0 },
      status: "paused",
    },
  ];
  writeWithSidecar(
    join(root, "public"),
    "campaigns.json",
    `${JSON.stringify(
      {
        schema: "awai.adserver.campaigns.v1",
        source: { file: "wrangler.jsonc", var: "CAMPAIGNS_JSON" },
        generatedAt: "2026-12-29T00:00:00Z",
        count: campaigns.length,
        withheld: 0,
        campaigns,
      },
      null,
      1,
    )}\n`,
  );

  writeWithSidecar(
    join(root, "public"),
    "catalog.json",
    `${JSON.stringify(
      {
        schema: "awai.adserver.catalog.v1",
        generatedAt: "2026-12-29T00:00:00Z",
        campaigns: options.catalogCampaignCount ?? campaigns.length,
        slots: ["go-wait"],
        campaignsUrl:
          "https://raw.githubusercontent.com/network-awai/app-itonami-adserver/main/public/campaigns.json",
        catalogUrl:
          "https://raw.githubusercontent.com/network-awai/app-itonami-adserver/main/public/catalog.json",
      },
      null,
      1,
    )}\n`,
  );

  writeFileSync(
    join(root, "sponsors", "placements.json"),
    `${JSON.stringify(
      {
        schema: "awai.adserver.sponsor-placements.v1",
        placements: options.placements ?? [],
      },
      null,
      2,
    )}\n`,
    "utf8",
  );

  if (options.withScoutReadme !== false) {
    writeFileSync(join(root, "public", "adnetwork-scout", "README.md"), "# scout\n", "utf8");
  }

  return root;
}

function makeValidScoutExport(advertisers?: unknown[]) {
  const rows = advertisers ?? [
    {
      network: "example-net",
      advertiserKey: "brand.example.com",
      advertiserName: "Example Brand",
      evidenceUrl: "https://example.com/advertisers",
      observedAt: "2026-12-29T00:00:00Z",
      kind: "advertiser-page",
    },
  ];
  return `${JSON.stringify(
    {
      schema: SCOUT_EXPORT_SCHEMA,
      source: {
        profile: "adnetwork-scout",
        catalog: "cloud_itonami.adnetwork_advertiser",
        snapshotId: "590850739748882904",
      },
      generatedAt: "2026-12-29T00:00:00Z",
      fields: [...SCOUT_EXPORT_FIELDS],
      count: rows.length,
      withheld: 0,
      advertisers: rows,
    },
    null,
    1,
  )}\n`;
}

const VALID_CHECK_OUTPUT = [
  "READINESS module=found token=present source=env:CF_CATALOG_TOKEN",
  "READINESS verify_status=active verify_success=true",
  "READINESS permissions_ok=true catalog_read=NOT_ATTEMPTED",
].join("\n");

test("real repo readiness report is honest, blocked-403-requires-owner, and byte-identical", () => {
  const first = runAdnetworkExportReadiness({ repoRoot });
  const second = runAdnetworkExportReadiness({ repoRoot });

  assert.equal(JSON.stringify(first), JSON.stringify(second));
  assert.equal(first.reportDigest, second.reportDigest);
  assert.match(first.reportDigest, /^[0-9a-f]{64}$/);

  assert.equal(first.ok, true);
  assert.equal(first.readinessStatus, "blocked-403-requires-owner");
  assert.equal(first.tokenReady, false);
  assert.equal(first.requiresOwner, true);

  assert.equal(first.campaigns.ok, true);
  assert.equal(first.campaigns.count, 1);
  assert.equal(first.campaigns.pausedCount, 1);
  assert.equal(first.campaigns.activeCount, 0);

  assert.equal(first.catalog.ok, true);
  assert.equal(first.catalog.campaigns, 1);

  assert.equal(first.sponsorPlacements.ok, true);
  assert.deepEqual(first.sponsorPlacements.uncoveredProblems, []);

  assert.equal(first.scoutExport.status, "unpublished-404");
  assert.equal(first.scoutExport.published, false);
  assert.equal(first.scoutExport.readmeExists, true);
  assert.equal(first.scoutExport.fileExists, false);
  assert.equal(first.scoutExport.sidecarExists, false);

  assert.equal(first.yataverseSnapshot.ok, true);
  assert.equal(
    first.yataverseSnapshot.metadata?.manifestCid,
    "bafkreifwld45f6gtsifzokcq7xuuuzhxiadcrxb7fdx5cwv6f5han5ltvy",
  );
  assert.equal(first.yataverseSnapshot.metadata?.totalRecords, 247);
  assert.equal(first.yataverseSnapshot.metadata?.b2BackedOnly, true);
  assert.equal(first.yataverseSnapshot.metadata?.r2Used, false);
  assert.equal(first.yataverseSnapshot.metadata?.fullTextBytesHeld, 0);
  assert.equal(first.yataverseSnapshot.metadata?.piiExcluded, true);

  assert.equal(first.humanStep.issue, "AWAI-3341");
  assert.equal(first.humanStep.requiresOwner, true);
  assert.equal(first.humanStep.status, "pending-owner");
  assert.match(first.humanStep.doNotDoUntilSignal, /partial\/synthetic export/i);
  assert.match(first.humanStep.completionSignal, /tokenReady/);
});

test("valid published scout export with matching digest reports published-valid", () => {
  const root = makeTempRepo();
  try {
    writeWithSidecar(join(root, "public", "adnetwork-scout"), "advertisers.v1.json", makeValidScoutExport());
    const report = runAdnetworkExportReadiness({ repoRoot: root });
    assert.equal(report.ok, true);
    assert.equal(report.scoutExport.status, "published-valid");
    assert.equal(report.scoutExport.published, true);
    assert.equal(report.readinessStatus, "published-valid");
    assert.equal(report.requiresOwner, false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("scout export fails closed on partial, tampered, email-like, non-https, or empty exports", () => {
  const cases: Array<{ name: string; setup: (scoutDir: string) => void }> = [
    {
      name: "json without sidecar",
      setup: (dir) => writeFileSync(join(dir, "advertisers.v1.json"), makeValidScoutExport(), "utf8"),
    },
    {
      name: "sidecar without json",
      setup: (dir) =>
        writeFileSync(
          join(dir, "advertisers.v1.json.sha256"),
          `${"a".repeat(64)}  advertisers.v1.json\n`,
          "utf8",
        ),
    },
    {
      name: "tampered sidecar digest",
      setup: (dir) => {
        writeFileSync(join(dir, "advertisers.v1.json"), makeValidScoutExport(), "utf8");
        writeFileSync(
          join(dir, "advertisers.v1.json.sha256"),
          `${"0".repeat(64)}  advertisers.v1.json\n`,
          "utf8",
        );
      },
    },
    {
      name: "row containing email @",
      setup: (dir) =>
        writeWithSidecar(
          dir,
          "advertisers.v1.json",
          makeValidScoutExport([
            {
              network: "example-net",
              advertiserKey: "brand.example.com",
              advertiserName: "sales@brand.example.com",
              evidenceUrl: "https://example.com/advertisers",
              observedAt: "2026-12-29T00:00:00Z",
              kind: "advertiser-page",
            },
          ]),
        ),
    },
    {
      name: "row with non-https evidenceUrl",
      setup: (dir) =>
        writeWithSidecar(
          dir,
          "advertisers.v1.json",
          makeValidScoutExport([
            {
              network: "example-net",
              advertiserKey: "brand.example.com",
              advertiserName: "Example Brand",
              evidenceUrl: "http://example.com/advertisers",
              observedAt: "2026-12-29T00:00:00Z",
              kind: "advertiser-page",
            },
          ]),
        ),
    },
    {
      name: "empty advertisers array (count 0)",
      setup: (dir) => writeWithSidecar(dir, "advertisers.v1.json", makeValidScoutExport([])),
    },
  ];

  for (const tc of cases) {
    const root = makeTempRepo();
    try {
      tc.setup(join(root, "public", "adnetwork-scout"));
      const report = runAdnetworkExportReadiness({ repoRoot: root });
      assert.equal(report.ok, false, tc.name);
      assert.equal(report.scoutExport.status, "invalid", tc.name);
      assert.equal(report.scoutExport.published, false, tc.name);
      assert.equal(report.readinessStatus, "invalid-surface", tc.name);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }
});

test("campaigns, catalog, and sponsor placements fail closed on drift or uncovered active campaign", () => {
  const tamperedRoot = makeTempRepo();
  try {
    writeFileSync(
      join(tamperedRoot, "public", "campaigns.json.sha256"),
      `${"f".repeat(64)}  campaigns.json\n`,
      "utf8",
    );
    const report = runAdnetworkExportReadiness({ repoRoot: tamperedRoot });
    assert.equal(report.ok, false);
    assert.equal(report.campaigns.ok, false);
    assert.equal(report.readinessStatus, "invalid-surface");
  } finally {
    rmSync(tamperedRoot, { recursive: true, force: true });
  }

  const mismatchRoot = makeTempRepo({ catalogCampaignCount: 9 });
  try {
    const report = runAdnetworkExportReadiness({ repoRoot: mismatchRoot });
    assert.equal(report.ok, false);
    assert.equal(report.catalog.ok, false);
  } finally {
    rmSync(mismatchRoot, { recursive: true, force: true });
  }

  const uncoveredRoot = makeTempRepo({
    campaigns: [
      {
        id: "active-without-record",
        advertiser: "Example Org",
        creative: { type: "text", copy: "Hello", "click-url": "https://example.com/" },
        targeting: { placements: ["go-sidebar"] },
        status: "active",
      },
    ],
  });
  try {
    const report = runAdnetworkExportReadiness({ repoRoot: uncoveredRoot });
    assert.equal(report.ok, false);
    assert.equal(report.sponsorPlacements.ok, false);
    assert.equal(report.sponsorPlacements.uncoveredProblems.length, 1);
  } finally {
    rmSync(uncoveredRoot, { recursive: true, force: true });
  }
});

test("Yataverse B2 snapshot/v2 contract rejects policy violations, bad hashes, and forbidden keys", () => {
  const valid = validateYataverseSnapshotContract(YATAVERSE_20260927_SNAPSHOT_METADATA);
  assert.equal(valid.ok, true);
  assert.match(valid.contractSha256 ?? "", /^[0-9a-f]{64}$/);

  const invalidCases: Array<{ name: string; input: Record<string, unknown> }> = [
    { name: "r2Used true", input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, r2Used: true } },
    {
      name: "b2BackedOnly false",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, b2BackedOnly: false },
    },
    {
      name: "fullTextBytesHeld nonzero",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, fullTextBytesHeld: 1 },
    },
    {
      name: "piiExcluded false",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, piiExcluded: false },
    },
    {
      name: "encrypted false",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, encrypted: false },
    },
    {
      name: "wrong schema",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, schema: "wrong.v1" },
    },
    {
      name: "invalid manifestCid",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, manifestCid: "not-a-cid" },
    },
    {
      name: "invalid manifestSha256",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, manifestSha256: "xyz" },
    },
    {
      name: "totalRecords zero",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, totalRecords: 0 },
    },
    {
      name: "forbidden secret key token",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, token: "redacted" },
    },
    {
      name: "forbidden secret key secret",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, secret: "redacted" },
    },
    {
      name: "forbidden secret key apiKey",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, apiKey: "redacted" },
    },
    {
      name: "forbidden raw-row key rows",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, rows: [] },
    },
    {
      name: "forbidden raw-row key advertisers",
      input: { ...YATAVERSE_20260927_SNAPSHOT_METADATA, advertisers: [] },
    },
  ];

  for (const tc of invalidCases) {
    const result = validateYataverseSnapshotContract(tc.input);
    assert.equal(result.ok, false, tc.name);
    assert.equal(result.metadata, null, tc.name);
    assert.ok(result.errors.length > 0, tc.name);
  }
});

test("parsePythonCheckOutput and CLI handle blocked vs tokenReady gates cleanly", () => {
  const blocked = parsePythonCheckOutput(
    "READINESS module=found token=absent source=none catalog_read=BLOCKED",
    2,
  );
  assert.equal(blocked.tokenReady, false);
  assert.equal(blocked.status, "blocked-403-requires-owner");
  assert.ok(blocked.reasons.includes("token-absent"));

  const leaked = parsePythonCheckOutput(`${VALID_CHECK_OUTPUT}\nBearer synthetic-value`, 0);
  assert.equal(leaked.tokenReady, false);
  assert.ok(leaked.reasons.includes("secret-pattern-detected"));

  const okCheck = parsePythonCheckOutput(VALID_CHECK_OUTPUT, 0);
  assert.equal(okCheck.tokenReady, true);
  assert.equal(okCheck.status, "tokenReady");

  const cliDefault = spawnSync(process.execPath, [scriptPath], { encoding: "utf8" });
  assert.equal(cliDefault.status, 0);
  const defaultReport = JSON.parse(cliDefault.stdout) as {
    readinessStatus: string;
    tokenReady: boolean;
  };
  assert.equal(defaultReport.readinessStatus, "blocked-403-requires-owner");
  assert.equal(defaultReport.tokenReady, false);

  const cliRequireBlocked = spawnSync(process.execPath, [scriptPath, "--require-ready"], {
    encoding: "utf8",
  });
  assert.equal(cliRequireBlocked.status, 2);

  const cliTokenReady = spawnSync(
    process.execPath,
    [scriptPath, "--check-report", "-", "--check-exit-code", "0", "--require-ready"],
    { input: VALID_CHECK_OUTPUT, encoding: "utf8" },
  );
  assert.equal(cliTokenReady.status, 0, cliTokenReady.stderr);
  const readyReport = JSON.parse(cliTokenReady.stdout) as {
    readinessStatus: string;
    tokenReady: boolean;
    humanStep: { status: string };
  };
  assert.equal(readyReport.tokenReady, true);
  assert.equal(readyReport.readinessStatus, "token-ready-awaiting-export");
  assert.equal(readyReport.humanStep.status, "satisfied");
});
