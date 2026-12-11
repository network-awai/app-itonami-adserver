#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface MithrilObservationDocument {
  id: string;
  "measured-at": string;
  summary: string;
  values: Record<string, string | number>;
}

export interface ParsedEvidence {
  hasMeasureRows: boolean;
  values: Record<string, string | number>;
}

export function resolveExecutable(
  envOverride: string | undefined,
  homebrewDefault: string,
  fallbackName: string,
): string {
  const trimmed = envOverride?.trim();
  if (trimmed) return trimmed;
  return existsSync(homebrewDefault) ? homebrewDefault : fallbackName;
}

export function parseEvidenceOutput(rawOutput: string): ParsedEvidence {
  const lines = rawOutput.split(/\r?\n/);
  const values: Record<string, string | number> = {};
  let hasMeasureRows = false;

  for (const line of lines) {
    if (line.startsWith("MEASURE")) {
      hasMeasureRows = true;
    }
    if (line.startsWith("MEASURE\t")) {
      const firstTab = line.indexOf("\t");
      const secondTab = line.indexOf("\t", firstTab + 1);
      if (secondTab !== -1) {
        const key = line.slice(firstTab + 1, secondTab);
        const value = line.slice(secondTab + 1);
        values[key] = value;
      }
    } else if (line.startsWith("LEADS rows=")) {
      const match = /^LEADS rows=(\d+)/.exec(line);
      if (match) {
        values.advertiser_leads = Number(match[1]);
      }
      values.lead_networks = line.slice(-12000);
    }
  }

  return { hasMeasureRows, values };
}

export function buildObservationDocument(
  values: Record<string, string | number>,
  nowIso: string = new Date().toISOString(),
): MithrilObservationDocument {
  return {
    id: `murakumo-advertiser-${nowIso}`,
    "measured-at": nowIso,
    summary: "The live Murakumo ad-network evidence probe completed with MEASURE rows.",
    values,
  };
}

export function runMithrilGrowthTick(env: NodeJS.ProcessEnv = process.env): number {
  const kotobaHyDeps = env.KOTOBA_HY_DEPS?.trim();
  if (!kotobaHyDeps) {
    process.stderr.write("ERROR: KOTOBA_HY_DEPS is required (Kotoba Hy runtime is required)\n");
    return 1;
  }

  const hermesHome = env.HERMES_HOME?.trim() || join(homedir(), ".hermes");
  const runtimeDir = env.MITHRIL_RUNTIME?.trim() || join(hermesHome, "runtime", "mithril");
  const profileDir = join(hermesHome, "profiles", "murakumo-adnetwork");
  const stateDir = join(profileDir, "workspace", "mithril-growth");
  mkdirSync(stateDir, { recursive: true });

  const pythonBin = resolveExecutable(env.PYTHON_BIN, "/opt/homebrew/bin/python3", "python3");
  const kbbBin = resolveExecutable(env.KBB_BIN, "/opt/homebrew/bin/kbb", "kbb");
  const evidenceScript = join(profileDir, "scripts", "adnetwork_surface_evidence.hy");

  const existingPythonPath = env.PYTHONPATH?.trim();
  const pythonPath = existingPythonPath
    ? `${kotobaHyDeps}${delimiter}${existingPythonPath}`
    : kotobaHyDeps;

  const probe = spawnSync(pythonBin, ["-m", "hy", evidenceScript], {
    env: {
      ...env,
      PYTHONPATH: pythonPath,
    },
    encoding: "utf8",
  });

  const combinedOutput = `${probe.stdout ?? ""}${probe.stderr ?? ""}${
    probe.error ? `${probe.error.message}\n` : ""
  }`;

  if (probe.error || probe.status !== 0) {
    process.stdout.write("REFUSE\tobserver-failed\tadnetwork evidence probe did not complete\n");
    const lines = combinedOutput.split(/\r?\n/);
    if (lines.length > 0 && lines[lines.length - 1] === "") {
      lines.pop();
    }
    const firstTwenty = lines.slice(0, 20);
    if (firstTwenty.length > 0) {
      process.stdout.write(`${firstTwenty.join("\n")}\n`);
    }
    return 1;
  }

  const parsed = parseEvidenceOutput(combinedOutput);
  if (!parsed.hasMeasureRows) {
    process.stdout.write("REFUSE\tevidence-floor\tadnetwork probe returned zero MEASURE rows\n");
    return 1;
  }

  const tempDir = mkdtempSync(join(tmpdir(), "mithril-growth-tick-"));
  const obsPath = join(tempDir, "observation.json");
  try {
    const doc = buildObservationDocument(parsed.values);
    writeFileSync(obsPath, JSON.stringify(doc), "utf8");

    const proposalsPath = join(stateDir, "proposals.jsonl");
    const decide = spawnSync(
      kbbBin,
      [
        "--backend",
        "sci",
        "bin/mithril-growth.cljk",
        "decide",
        "examples/murakumo-advertiser-acquisition.mith",
        obsPath,
        proposalsPath,
      ],
      {
        cwd: runtimeDir,
        env,
        stdio: "inherit",
      },
    );

    if (decide.error) {
      process.stderr.write(`ERROR: failed to execute kbb (${kbbBin}): ${decide.error.message}\n`);
      return 1;
    }
    return decide.status ?? 1;
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

function isDirectInvocation(): boolean {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

if (isDirectInvocation()) {
  process.exit(runMithrilGrowthTick(process.env));
}
