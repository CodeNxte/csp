import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  computeContentHash,
  deriveRecordDedupeKey,
  expandSourceFiles,
  loadRegistry,
  normalizeSourceRecords,
} from "../data-management/scripts/shared";
import { checkRecordFields, runValidation } from "../data-management/scripts/validate-datasets";
import { resolveDatabaseConfig } from "../src/server/db/database-config";

const repoRoot = process.cwd();

test("registry metadata and dataset entries are well formed", () => {
  const registry = loadRegistry(repoRoot);

  assert.ok(registry.version.length > 0, "registry.version must be set");
  assert.ok(!Number.isNaN(Date.parse(registry.updatedAt)), "registry.updatedAt must be a date");
  assert.ok(registry.datasets.length > 0, "registry must contain at least one dataset");

  const ids = new Set<string>();
  for (const dataset of registry.datasets) {
    assert.ok(dataset.id.length > 0, "dataset.id must be set");
    assert.ok(!ids.has(dataset.id), `duplicate dataset id: ${dataset.id}`);
    ids.add(dataset.id);

    assert.ok(dataset.name.length > 0, `${dataset.id}: name must be set`);
    assert.ok(dataset.category.length > 0, `${dataset.id}: category must be set`);
    assert.ok(dataset.targetModel.length > 0, `${dataset.id}: targetModel must be set`);
    assert.ok(dataset.importerKey.length > 0, `${dataset.id}: importerKey must be set`);
    assert.ok(dataset.sources.length > 0, `${dataset.id}: sources must not be empty`);
    assert.ok(Array.isArray(dataset.uniqueKeys), `${dataset.id}: uniqueKeys must be an array`);
    assert.ok(
      ["unique_field", "composite", "normalized", "relational"].includes(dataset.dedupeStrategy),
      `${dataset.id}: invalid dedupeStrategy`,
    );
    assert.ok(
      ["upsert", "insert_skip", "replace"].includes(dataset.importMode),
      `${dataset.id}: invalid importMode`,
    );
  }
});

test("every enabled dataset source resolves to at least one file", () => {
  const registry = loadRegistry(repoRoot);

  for (const dataset of registry.datasets.filter((entry) => entry.enabled)) {
    const expanded = expandSourceFiles(repoRoot, dataset.sources);
    assert.equal(
      expanded.missing.length,
      0,
      `${dataset.id}: missing source(s): ${expanded.missing.join(", ")}`,
    );
    assert.ok(expanded.absolute.length > 0, `${dataset.id}: sources expanded to zero files`);
  }
});

test("all registered datasets pass the validation pipeline", () => {
  const summary = runValidation(repoRoot);
  const failures = summary.results
    .filter((result) => !result.valid)
    .map((result) => `${result.datasetId} (${result.sourceFile}): ${result.errors.join("; ")}`);

  assert.equal(summary.invalidFiles, 0, `invalid dataset files:\n${failures.join("\n")}`);
  assert.equal(summary.totalDatasets, loadRegistry(repoRoot).datasets.length);
  assert.ok(summary.totalFiles > 0, "validation must inspect at least one source file");
  assert.equal(summary.validFiles, summary.totalFiles);
});

test("content hashing is deterministic and content-sensitive", () => {
  assert.equal(computeContentHash("abc"), computeContentHash("abc"));
  assert.notEqual(computeContentHash("abc"), computeContentHash("abd"));
  assert.match(computeContentHash("abc"), /^[a-f0-9]{64}$/);
});

test("normalization explodes grouped interview-bank questions", () => {
  const records = normalizeSourceRecords("interviewBank", [
    { category: "JavaScript", questions: ["What is a closure?", "Explain hoisting."] },
  ]);

  assert.equal(records.length, 2);
  assert.equal(records[0].question, "What is a closure?");
  assert.equal(records[1].question, "Explain hoisting.");
  assert.equal(records[0].category, "JavaScript");
});

test("dedupe keys normalize whitespace and casing", () => {
  assert.equal(
    deriveRecordDedupeKey({ question: "  What   Is  Hoisting? " }, ["questionNorm"]),
    "what is hoisting?",
  );
  assert.equal(
    deriveRecordDedupeKey({ skillName: " React ", level: "Beginner" }, ["skillName", "level"]),
    "react::beginner",
  );
});

test("record field checks reject incomplete required data", () => {
  assert.deepEqual(checkRecordFields("vocabulary", { word: "hello", meaning: "greeting" }, 0), []);
  assert.ok(checkRecordFields("vocabulary", { word: "", meaning: "greeting" }, 3).length > 0);
  assert.ok(
    checkRecordFields("skillQuestions", { question: "Q?", options: ["only-one"] }, 0).length > 0,
  );
});

test(".env.example documents every server-validated variable", () => {
  const envSource = fs.readFileSync(path.join(repoRoot, "src/lib/env.ts"), "utf8");
  const schemaStart = envSource.indexOf("const envSchema = z.object({");
  const schemaEnd = envSource.indexOf("\n});", schemaStart);
  assert.ok(schemaStart >= 0 && schemaEnd > schemaStart, "env schema block not found");

  const schemaKeys = [
    ...envSource
      .slice(schemaStart, schemaEnd)
      .matchAll(/^ {2}([A-Z][A-Z0-9_]*):/gm),
  ].map((match) => match[1]);

  const exampleSource = fs.readFileSync(path.join(repoRoot, ".env.example"), "utf8");
  const documentedKeys = new Set(
    [...exampleSource.matchAll(/^#?\s*([A-Z][A-Z0-9_]*)=/gm)].map((match) => match[1]),
  );

  // NODE_ENV is supplied by the runtime/hosting platform, not .env.example.
  const missing = schemaKeys.filter((key) => key !== "NODE_ENV" && !documentedKeys.has(key));
  assert.deepEqual(missing, [], `variables missing from .env.example: ${missing.join(", ")}`);
});

test("database configuration is resolved in one place", () => {
  const development = resolveDatabaseConfig({ NODE_ENV: "development" });
  assert.equal(development.isTestingDb, false);
  assert.match(development.databaseUrl, /careersphere_db/);

  assert.throws(
    () => resolveDatabaseConfig({ NODE_ENV: "production" }),
    /DATABASE_URL is required/,
  );
  assert.throws(
    () =>
      resolveDatabaseConfig({
        NODE_ENV: "test",
        ENABLE_TESTING: "true",
      }),
    /TEST_DB_URL is required/,
  );

  const testing = resolveDatabaseConfig({
    NODE_ENV: "test",
    ENABLE_TESTING: "true",
    TEST_DB_URL: "postgresql://test:test@localhost:5432/test_db",
    TEST_DIRECT_URL: "postgresql://test:test@localhost:5432/test_db_direct",
  });
  assert.equal(testing.isTestingDb, true);
  assert.match(testing.databaseUrl, /test_db$/);
  assert.match(testing.directUrl, /test_db_direct$/);

  const alias = resolveDatabaseConfig({
    NODE_ENV: "test",
    ENABLE_TESTING: "true",
    TEST_DATABASE_URL: "postgresql://alias:alias@localhost:5432/alias_db",
  });
  assert.match(alias.databaseUrl, /alias_db$/);
});
