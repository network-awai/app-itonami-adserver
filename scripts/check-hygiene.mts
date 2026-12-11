import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptsDir = import.meta.dirname;
const defaultRepoRoot = resolve(scriptsDir, "..");

const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  ".agent-output",
  ".cljk-build",
  "dist",
]);

const SKIP_REL_PREFIXES = ["osdk/sdk/dist/"];

const FORBIDDEN_LEGACY_PM_RE = new RegExp(`\\b(?:${"np"}m|${"np"}x)\\s+`, "i");
const SHA256_HEX_RE = /^[0-9a-f]{64}$/;

export interface DigestAudit {
  readonly file: string;
  readonly sidecar: string;
  readonly expectedSha256: string;
  readonly actualSha256: string;
  readonly matches: boolean;
}

export interface AdserverSurfaceAudit {
  readonly packageManager: string;
  readonly nodeEngine: string;
  readonly cronScripts: string[];
  readonly campaignsDigest: DigestAudit;
  readonly catalogDigest: DigestAudit;
}

export interface HygieneReport {
  readonly ok: boolean;
  readonly repoRoot: string;
  readonly shellScripts: string[];
  readonly mjsFiles: string[];
  readonly rootForbiddenLockfiles: string[];
  readonly legacyPmCommandHits: string[];
  readonly surface: AdserverSurfaceAudit;
  readonly errors: string[];
}

export interface HygieneOptions {
  readonly repoRoot?: string;
}

async function verifyStaticDigest(
  repoRoot: string,
  fileRel: string,
  sidecarRel: string,
): Promise<DigestAudit> {
  const bytes = await readFile(join(repoRoot, fileRel));
  const actualSha256 = createHash("sha256").update(bytes).digest("hex");
  const sidecarRaw = (await readFile(join(repoRoot, sidecarRel), "utf8")).trim();
  const expectedSha256 = sidecarRaw.split(/\s+/)[0] ?? "";
  const matches = SHA256_HEX_RE.test(expectedSha256) && expectedSha256 === actualSha256;
  return {
    file: fileRel,
    sidecar: sidecarRel,
    expectedSha256,
    actualSha256,
    matches,
  };
}

export async function runHygieneCheck(options: HygieneOptions = {}): Promise<HygieneReport> {
  const repoRoot = options.repoRoot ?? defaultRepoRoot;
  const shellScripts: string[] = [];
  const mjsFiles: string[] = [];
  const rootForbiddenLockfiles: string[] = [];
  const legacyPmCommandHits: string[] = [];

  for (const forbidden of ["package-lock.json", "yarn.lock"]) {
    if (existsSync(join(repoRoot, forbidden))) {
      rootForbiddenLockfiles.push(forbidden);
    }
  }

  async function walk(dir: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const full = join(dir, entry.name);
      const rel = full.slice(repoRoot.length + 1).replaceAll("\\", "/");
      if (
        SKIP_REL_PREFIXES.some(
          (prefix) => rel === prefix.slice(0, -1) || rel.startsWith(prefix),
        )
      ) {
        continue;
      }
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile()) {
        if (entry.name.endsWith(".sh")) shellScripts.push(rel);
        if (entry.name.endsWith(`.${"m"}js`)) mjsFiles.push(rel);

        const isCheckedSurface =
          rel === "package.json" ||
          rel === ".github/workflows/osdk-ci.yml" ||
          rel === "scripts/check-hygiene.mts" ||
          (rel.startsWith("osdk/") && rel.endsWith(".mts")) ||
          rel === "hermes/profiles/murakumo-adnetwork/scripts/mithril_growth_tick.mts";
        if (isCheckedSurface) {
          const text = await readFile(full, "utf8");
          if (FORBIDDEN_LEGACY_PM_RE.test(text)) {
            legacyPmCommandHits.push(rel);
          }
        }
      }
    }
  }

  await walk(repoRoot);
  shellScripts.sort();
  mjsFiles.sort();
  rootForbiddenLockfiles.sort();
  legacyPmCommandHits.sort();

  const rootPkg = JSON.parse(await readFile(join(repoRoot, "package.json"), "utf8")) as {
    packageManager?: string;
    engines?: { node?: string };
  };
  const packageManager = String(rootPkg.packageManager ?? "");
  const nodeEngine = String(rootPkg.engines?.node ?? "");

  const cronJson = JSON.parse(
    await readFile(
      join(repoRoot, "hermes/profiles/murakumo-adnetwork/cron/jobs.json"),
      "utf8",
    ),
  ) as { jobs?: Array<{ script?: string }> };
  const cronScripts = (cronJson.jobs ?? [])
    .map((job) => String(job.script ?? ""))
    .filter((s) => s.length > 0);

  const campaignsDigest = await verifyStaticDigest(
    repoRoot,
    "public/campaigns.json",
    "public/campaigns.json.sha256",
  );
  const catalogDigest = await verifyStaticDigest(
    repoRoot,
    "public/catalog.json",
    "public/catalog.json.sha256",
  );

  const errors: string[] = [];
  if (shellScripts.length > 0) {
    errors.push(`Forbidden .sh files found: ${shellScripts.join(", ")}`);
  }
  if (mjsFiles.length > 0) {
    errors.push(`Forbidden .mjs files found: ${mjsFiles.join(", ")}`);
  }
  if (rootForbiddenLockfiles.length > 0) {
    errors.push(
      `Forbidden root lockfiles found: ${rootForbiddenLockfiles.join(", ")}`,
    );
  }
  if (legacyPmCommandHits.length > 0) {
    errors.push(
      `Forbidden legacy-pm command references found in: ${legacyPmCommandHits.join(", ")}`,
    );
  }
  if (packageManager !== "pnpm@10.17.1") {
    errors.push(
      `Root package.json packageManager must be "pnpm@10.17.1" (got "${packageManager}")`,
    );
  }
  if (!nodeEngine.includes(">=24")) {
    errors.push(
      `Root package.json engines.node must enforce >=24.0.0 (got "${nodeEngine}")`,
    );
  }
  if (!cronScripts.includes("mithril_growth_tick.mts")) {
    errors.push(
      `hermes/profiles/murakumo-adnetwork/cron/jobs.json must reference "mithril_growth_tick.mts" (got [${cronScripts.join(", ")}])`,
    );
  }
  if (cronScripts.some((script) => script.endsWith(".sh"))) {
    errors.push(
      `hermes/profiles/murakumo-adnetwork/cron/jobs.json still references a .sh script: [${cronScripts.join(", ")}]`,
    );
  }
  if (!campaignsDigest.matches) {
    errors.push(
      `public/campaigns.json SHA-256 mismatch: sidecar="${campaignsDigest.expectedSha256}", actual="${campaignsDigest.actualSha256}"`,
    );
  }
  if (!catalogDigest.matches) {
    errors.push(
      `public/catalog.json SHA-256 mismatch: sidecar="${catalogDigest.expectedSha256}", actual="${catalogDigest.actualSha256}"`,
    );
  }

  return {
    ok: errors.length === 0,
    repoRoot,
    shellScripts,
    mjsFiles,
    rootForbiddenLockfiles,
    legacyPmCommandHits,
    surface: {
      packageManager,
      nodeEngine,
      cronScripts,
      campaignsDigest,
      catalogDigest,
    },
    errors,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await runHygieneCheck();
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) {
    process.exit(1);
  }
}
