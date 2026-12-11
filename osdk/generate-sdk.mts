import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { generateClientSdkVersionTwoPointZero } from "@osdk/generator";
import { OntologyIrToFullMetadataConverter } from "@osdk/generator-converters.ontologyir";
import {
  ONTOLOGY_API_NAME,
  ONTOLOGY_DISPLAY_NAME,
  ONTOLOGY_RID,
} from "./constants.mts";

type OntologyIr = Parameters<typeof OntologyIrToFullMetadataConverter.getFullMetadataFromIr>[0];

const osdkDir = import.meta.dirname;
const repoRoot = resolve(osdkDir, "..");
const writeMode = process.argv.includes("--write");
const makerBin = join(repoRoot, "node_modules", ".bin", "maker");

async function generateInto(directory: string) {
  const ontologyPath = join(directory, "ontology.json");
  const lockfilePath = join(directory, "schema-lock.json");
  execFileSync(
    makerBin,
    [
      "--input",
      join(osdkDir, "ontology.mts"),
      "--output",
      ontologyPath,
      "--lockfile",
      lockfilePath,
    ],
    { cwd: directory, stdio: "inherit" },
  );

  const rawOntologyJson = await readFile(ontologyPath, "utf8");
  const rawSchemaLockJson = await readFile(lockfilePath, "utf8").catch(() => "");
  const { ontology } = JSON.parse(rawOntologyJson) as { ontology: OntologyIr };
  const metadata = OntologyIrToFullMetadataConverter.getFullMetadataFromIr(
    structuredClone(ontology),
  );
  metadata.ontology = {
    ...metadata.ontology,
    rid: ONTOLOGY_RID,
    apiName: ONTOLOGY_API_NAME,
    displayName: ONTOLOGY_DISPLAY_NAME,
    description:
      "Palantir Foundry OSDK ontology for network-awai/app-itonami-adserver: static campaigns/catalog SHA-256 sidecar parity, first-party placement policies, Murakumo growth evidence floor enforcement, and headless local/Awai-VM verification runs under ADR-2608130100 & ADR-0093.",
  };

  const metadataJson = `${JSON.stringify(metadata, null, 2)}\n`;
  const sdkDir = join(directory, "sdk");

  await generateClientSdkVersionTwoPointZero(
    metadata,
    `${ONTOLOGY_API_NAME}/1`,
    {
      async mkdir(dirPath, options) {
        await mkdir(dirPath, options);
      },
      readdir,
      writeFile,
    },
    sdkDir,
    "module",
  );

  return { ontologyPath, rawOntologyJson, rawSchemaLockJson, metadataJson, sdkDir };
}

async function listFiles(directory: string) {
  const entries = (await readdir(directory, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const relDir = entry.parentPath.slice(directory.length).replace(/^\/+/, "");
      return (relDir ? join(relDir, entry.name) : entry.name).replaceAll("\\", "/");
    })
    .filter((rel) => rel !== "dist" && !rel.startsWith("dist/"))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return Promise.all(
    entries.map(async (rel) => ({ path: rel, bytes: await readFile(join(directory, rel)) })),
  );
}

function digestSdkTree(sdkFiles: Awaited<ReturnType<typeof listFiles>>): string {
  const hash = createHash("sha256");
  const sorted = [...sdkFiles].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  for (const { path, bytes } of sorted) {
    hash.update(`sdk/${path}\0${bytes.length}\0`).update(bytes);
  }
  return hash.digest("hex");
}

function digestArtifacts(
  sdkFiles: Awaited<ReturnType<typeof listFiles>>,
  rawOntologyJson: string,
  metadataJson: string,
): string {
  const hash = createHash("sha256");
  const extraEntries: Array<{ path: string; bytes: Buffer }> = [
    { path: "ontology.json", bytes: Buffer.from(rawOntologyJson, "utf8") },
    { path: "ontology-metadata.json", bytes: Buffer.from(metadataJson, "utf8") },
    ...sdkFiles.map(({ path, bytes }) => ({ path: `sdk/${path}`, bytes })),
  ].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

  for (const { path, bytes } of extraEntries) {
    hash.update(`${path}\0${bytes.length}\0`).update(bytes);
  }
  return hash.digest("hex");
}

const workRoot = await mkdtemp(join(tmpdir(), "adserver-osdk-"));
const firstDir = join(workRoot, "first");
const secondDir = join(workRoot, "second");
await mkdir(firstDir, { recursive: true });
await mkdir(secondDir, { recursive: true });

try {
  const first = await generateInto(firstDir);
  const second = await generateInto(secondDir);
  const firstFiles = await listFiles(first.sdkDir);
  const secondFiles = await listFiles(second.sdkDir);
  const firstTreeDigest = digestSdkTree(firstFiles);
  const secondTreeDigest = digestSdkTree(secondFiles);
  const firstDigest = digestArtifacts(firstFiles, first.rawOntologyJson, first.metadataJson);
  const secondDigest = digestArtifacts(secondFiles, second.rawOntologyJson, second.metadataJson);

  console.log(`SDK tree SHA-256 first  ${firstTreeDigest}`);
  console.log(`SDK tree SHA-256 second ${secondTreeDigest}`);
  console.log(`SDK all  SHA-256 first  ${firstDigest}`);
  console.log(`SDK all  SHA-256 second ${secondDigest}`);

  if (
    first.rawOntologyJson !== second.rawOntologyJson ||
    first.rawSchemaLockJson !== second.rawSchemaLockJson ||
    first.metadataJson !== second.metadataJson ||
    firstTreeDigest !== secondTreeDigest ||
    firstDigest !== secondDigest ||
    firstFiles.length !== secondFiles.length ||
    firstFiles.some(
      ({ path, bytes }, idx) =>
        path !== secondFiles[idx].path || !bytes.equals(secondFiles[idx].bytes),
    )
  ) {
    throw new Error("Isolated SDK outputs differ between runs");
  }

  const sdkManifestJson = `${JSON.stringify(
    {
      ontologyRid: ONTOLOGY_RID,
      ontologyApiName: ONTOLOGY_API_NAME,
      sdkTreeSha256: firstTreeDigest,
      sdkSha256: firstDigest,
      fileCount: firstFiles.length,
      ontologyJsonSha256: createHash("sha256").update(first.rawOntologyJson, "utf8").digest("hex"),
      ontologyMetadataSha256: createHash("sha256").update(first.metadataJson, "utf8").digest("hex"),
      files: firstFiles.map(({ path, bytes }) => ({
        path: `sdk/${path}`,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      })),
    },
    null,
    2,
  )}\n`;

  const targetOntologyJson = join(osdkDir, "ontology.json");
  const targetSchemaLockJson = join(osdkDir, "schema-lock.json");
  const targetMetadataJson = join(osdkDir, "ontology-metadata.json");
  const targetManifestJson = join(osdkDir, "sdk-manifest.json");
  const targetSdkDir = join(osdkDir, "sdk");

  if (writeMode) {
    await writeFile(targetOntologyJson, first.rawOntologyJson, "utf8");
    if (first.rawSchemaLockJson) {
      await writeFile(targetSchemaLockJson, first.rawSchemaLockJson, "utf8");
    }
    await writeFile(targetMetadataJson, first.metadataJson, "utf8");
    await writeFile(targetManifestJson, sdkManifestJson, "utf8");
    await rm(targetSdkDir, { recursive: true, force: true });
    await cp(first.sdkDir, targetSdkDir, { recursive: true });
    console.log(
      `Wrote ontology.json, ontology-metadata.json, sdk-manifest.json, and ${firstFiles.length} SDK files to ${targetSdkDir}`,
    );
  } else {
    const committedOntology = await readFile(targetOntologyJson, "utf8").catch(() => undefined);
    if (committedOntology !== first.rawOntologyJson) {
      throw new Error(
        "Checked-in osdk/ontology.json differs from Maker output; run pnpm run osdk:generate",
      );
    }
    if (first.rawSchemaLockJson) {
      const committedLock = await readFile(targetSchemaLockJson, "utf8").catch(() => undefined);
      if (committedLock !== first.rawSchemaLockJson) {
        throw new Error(
          "Checked-in osdk/schema-lock.json differs from Maker output; run pnpm run osdk:generate",
        );
      }
    }
    const committedMetadata = await readFile(targetMetadataJson, "utf8").catch(() => undefined);
    if (committedMetadata !== first.metadataJson) {
      throw new Error(
        "Checked-in osdk/ontology-metadata.json differs from generated metadata; run pnpm run osdk:generate",
      );
    }
    const committedManifest = await readFile(targetManifestJson, "utf8").catch(() => undefined);
    if (committedManifest !== sdkManifestJson) {
      throw new Error(
        "Checked-in osdk/sdk-manifest.json differs from generated manifest; run pnpm run osdk:generate",
      );
    }
    const committedFiles = await listFiles(targetSdkDir).catch(() => []);
    if (
      committedFiles.length !== firstFiles.length ||
      firstFiles.some(
        ({ path, bytes }, idx) =>
          path !== committedFiles[idx].path || !bytes.equals(committedFiles[idx].bytes),
      )
    ) {
      throw new Error(
        "Checked-in osdk/sdk differs from generated output; run pnpm run osdk:generate",
      );
    }
    console.log(
      `Verified ${committedFiles.length} checked-in SDK files + ontology.json + ontology-metadata.json match byte-for-byte (tree=${firstTreeDigest}, all=${firstDigest})`,
    );
  }
} finally {
  await rm(workRoot, { recursive: true, force: true });
}
