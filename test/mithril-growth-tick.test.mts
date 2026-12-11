import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { parseEvidenceOutput } from "../hermes/profiles/murakumo-adnetwork/scripts/mithril_growth_tick.mts";

const repoRoot = resolve(import.meta.dirname, "..");
const scriptPath = join(
  repoRoot,
  "hermes/profiles/murakumo-adnetwork/scripts/mithril_growth_tick.mts",
);

function createStubExecutable(dir: string, name: string, source: string): string {
  const filePath = join(dir, name);
  writeFileSync(filePath, `#!${process.execPath}\n${source}\n`, "utf8");
  chmodSync(filePath, 0o755);
  return filePath;
}

function setupSandbox() {
  const root = mkdtempSync(join(tmpdir(), "mithril-tick-test-"));
  const hermesHome = join(root, "hermes");
  const runtimeDir = join(root, "runtime");
  const binDir = join(root, "bin");
  const hyDepsDir = join(root, "hy-deps");
  const profileScriptsDir = join(hermesHome, "profiles", "murakumo-adnetwork", "scripts");
  mkdirSync(profileScriptsDir, { recursive: true });
  mkdirSync(runtimeDir, { recursive: true });
  mkdirSync(binDir, { recursive: true });
  mkdirSync(hyDepsDir, { recursive: true });
  writeFileSync(join(profileScriptsDir, "adnetwork_surface_evidence.hy"), "(print \"stub\")\n", "utf8");
  return { root, hermesHome, runtimeDir, binDir, hyDepsDir };
}

test("mithril_growth_tick fails closed when KOTOBA_HY_DEPS is missing or empty", () => {
  const sb = setupSandbox();
  try {
    const res = spawnSync(process.execPath, [scriptPath], {
      env: {
        PATH: process.env.PATH ?? "",
        HERMES_HOME: sb.hermesHome,
        MITHRIL_RUNTIME: sb.runtimeDir,
        KOTOBA_HY_DEPS: "",
      },
      encoding: "utf8",
    });
    assert.notEqual(res.status, 0);
    assert.match(res.stderr, /KOTOBA_HY_DEPS/);
  } finally {
    rmSync(sb.root, { recursive: true, force: true });
  }
});

test("mithril_growth_tick prints REFUSE observer-failed and first 20 lines on probe error", () => {
  const sb = setupSandbox();
  try {
    const stubPython = createStubExecutable(
      sb.binDir,
      "stub-python",
      `
for (let i = 1; i <= 25; i++) {
  process.stdout.write("probe-error-line-" + i + "\\n");
}
process.exit(2);
`,
    );
    const stubKbb = createStubExecutable(sb.binDir, "stub-kbb", "process.exit(0);");

    const res = spawnSync(process.execPath, [scriptPath], {
      env: {
        PATH: process.env.PATH ?? "",
        HERMES_HOME: sb.hermesHome,
        MITHRIL_RUNTIME: sb.runtimeDir,
        KOTOBA_HY_DEPS: sb.hyDepsDir,
        PYTHON_BIN: stubPython,
        KBB_BIN: stubKbb,
      },
      encoding: "utf8",
    });
    assert.equal(res.status, 1);
    const lines = res.stdout.trimEnd().split("\n");
    assert.equal(lines[0], "REFUSE\tobserver-failed\tadnetwork evidence probe did not complete");
    assert.equal(lines.length, 21);
    assert.equal(lines[1], "probe-error-line-1");
    assert.equal(lines[20], "probe-error-line-20");
    assert.ok(!res.stdout.includes("probe-error-line-21"));
  } finally {
    rmSync(sb.root, { recursive: true, force: true });
  }
});

test("mithril_growth_tick prints REFUSE evidence-floor when probe emits zero MEASURE rows", () => {
  const sb = setupSandbox();
  try {
    const stubPython = createStubExecutable(
      sb.binDir,
      "stub-python",
      `
process.stdout.write("INFO\\tprobe-ran\\tok\\n");
process.stdout.write("LEADS rows=3 networks=a,b,c\\n");
process.exit(0);
`,
    );
    const stubKbb = createStubExecutable(sb.binDir, "stub-kbb", "process.exit(0);");

    const res = spawnSync(process.execPath, [scriptPath], {
      env: {
        PATH: process.env.PATH ?? "",
        HERMES_HOME: sb.hermesHome,
        MITHRIL_RUNTIME: sb.runtimeDir,
        KOTOBA_HY_DEPS: sb.hyDepsDir,
        PYTHON_BIN: stubPython,
        KBB_BIN: stubKbb,
      },
      encoding: "utf8",
    });
    assert.equal(res.status, 1);
    assert.equal(
      res.stdout,
      "REFUSE\tevidence-floor\tadnetwork probe returned zero MEASURE rows\n",
    );
  } finally {
    rmSync(sb.root, { recursive: true, force: true });
  }
});

test("mithril_growth_tick parses MEASURE + LEADS, invokes kbb with JSON observation, and cleans up temp dir", () => {
  const sb = setupSandbox();
  try {
    const capturePath = join(sb.root, "kbb-capture.json");
    const longLeadsTail = "x".repeat(13000);
    const stubPython = createStubExecutable(
      sb.binDir,
      "stub-python",
      `
const assert = require("node:assert/strict");
assert.ok((process.env.PYTHONPATH || "").startsWith(${JSON.stringify(sb.hyDepsDir)}));
process.stdout.write("MEASURE\\tplacement_kind\\tbanner\\n");
process.stdout.write("MEASURE\\tfree_advertiser_funded\\t0\\n");
process.stdout.write("MEASURE\\ttabbed_value\\ta\\tb\\n");
process.stdout.write("LEADS rows=17 networks=" + "x".repeat(13000) + "\\n");
process.exit(0);
`,
    );

    const stubKbb = createStubExecutable(
      sb.binDir,
      "stub-kbb",
      `
const fs = require("node:fs");
const args = process.argv.slice(2);
const obsPath = args[5];
const obs = JSON.parse(fs.readFileSync(obsPath, "utf8"));
fs.writeFileSync(
  ${JSON.stringify(capturePath)},
  JSON.stringify({ cwd: process.cwd(), args, obsPath, obs }),
  "utf8",
);
process.exit(0);
`,
    );

    const res = spawnSync(process.execPath, [scriptPath], {
      env: {
        PATH: process.env.PATH ?? "",
        HERMES_HOME: sb.hermesHome,
        MITHRIL_RUNTIME: sb.runtimeDir,
        KOTOBA_HY_DEPS: sb.hyDepsDir,
        PYTHONPATH: "/existing/python/path",
        PYTHON_BIN: stubPython,
        KBB_BIN: stubKbb,
      },
      encoding: "utf8",
    });

    assert.equal(res.status, 0, `unexpected stderr: ${res.stderr} stdout: ${res.stdout}`);
    const captured = JSON.parse(readFileSync(capturePath, "utf8")) as {
      cwd: string;
      args: string[];
      obsPath: string;
      obs: {
        id: string;
        "measured-at": string;
        summary: string;
        values: Record<string, string | number>;
      };
    };

    assert.equal(captured.args[0], "--backend");
    assert.equal(captured.args[1], "sci");
    assert.equal(captured.args[2], "bin/mithril-growth.cljk");
    assert.equal(captured.args[3], "decide");
    assert.equal(captured.args[4], "examples/murakumo-advertiser-acquisition.mith");
    assert.equal(
      captured.args[6],
      join(sb.hermesHome, "profiles", "murakumo-adnetwork", "workspace", "mithril-growth", "proposals.jsonl"),
    );

    assert.ok(captured.obs["measured-at"].endsWith("Z"));
    assert.equal(captured.obs.id, `murakumo-advertiser-${captured.obs["measured-at"]}`);
    assert.equal(
      captured.obs.summary,
      "The live Murakumo ad-network evidence probe completed with MEASURE rows.",
    );
    assert.equal(captured.obs.values.placement_kind, "banner");
    assert.equal(captured.obs.values.free_advertiser_funded, "0");
    assert.equal(captured.obs.values.tabbed_value, "a\tb");
    assert.equal(captured.obs.values.advertiser_leads, 17);
    assert.equal(String(captured.obs.values.lead_networks).length, 12000);
    assert.equal(captured.obs.values.lead_networks, `LEADS rows=17 networks=${longLeadsTail}`.slice(-12000));

    // Confirm temp observation file and parent dir were cleaned up in finally
    assert.equal(existsSync(captured.obsPath), false);
    assert.ok(
      existsSync(
        join(sb.hermesHome, "profiles", "murakumo-adnetwork", "workspace", "mithril-growth"),
      ),
    );
  } finally {
    rmSync(sb.root, { recursive: true, force: true });
  }
});

test("parseEvidenceOutput handles edge cases cleanly", () => {
  const parsed = parseEvidenceOutput("MEASURE\talpha\t1\t2\nLEADS rows=42 list=foo\n");
  assert.equal(parsed.hasMeasureRows, true);
  assert.equal(parsed.values.alpha, "1\t2");
  assert.equal(parsed.values.advertiser_leads, 42);
  assert.equal(parsed.values.lead_networks, "LEADS rows=42 list=foo");
});
