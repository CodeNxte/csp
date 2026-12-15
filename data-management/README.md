# CareerSphereAI Central Data Management

A centralized, production-grade data feeding, verification, and audit pipeline for CareerSphereAI reference datasets.

---

## 1. System Overview

CareerSphereAI features data-driven reference content across multiple domain areas:
- **Examly Vocabulary**: Verbal reasoning, word meanings, contextual examples, pronunciations.
- **Skill Test Questions**: Topic-categorized multiple-choice questions across engineering domains.
- **Skill Topics & Hierarchies**: Core skill taxonomies and topic categories.
- **Aptitude Preparation**: Quantitative, Logical, and Verbal reasoning question bank.
- **Daily Challenges**: 30-day sequence coding and reasoning challenges.
- **Interview Studio**: Question bank and starter mock sessions.
- **Roles & Competencies**: Standardized industry engineering roles and skill catalogs.
- **Speech & Voice Practice**: Speed drills, speaking scenarios, and vocal training plans.
- **Achievements**: Platform gamification badges and tier allocations.

All reference datasets are managed in `data-management/` with deterministic checksum tracking, live database read-back verification, and Cloudflare deployment verification.

---

## 2. Architecture & Design Principles

1. **Explicit Operational Execution**:
   - Reference data is **NEVER** imported or seeded on application request handlers, server cold starts, or Cloudflare Worker activations.
   - All migrations and imports are run out-of-band via CLI or controlled deployment jobs.
2. **Mandatory Live Database Read-Back**:
   - A dataset is never marked "Verified" simply because an import exited with code 0.
   - Verification requires an explicit query against the target database (`prisma[model].count()`), checking record counts and data integrity.
3. **User Operational Data Preservation**:
   - Reference imports utilize idempotent upsert and composite deduplication strategies.
   - Student assessments, interview attempts, XP history, and user submissions are strictly protected from mutation or deletion.
4. **Environment Isolation & Secrets Safety**:
   - No database credentials, connection strings, or secrets are stored in Git.
   - Test runs and CI PR gates mock database calls and validate syntax/schema without production database credentials.

---

## 3. Directory Layout

```text
data-management/
├── README.md                          # This architecture guide & runbook
├── DATA_INVENTORY.md                  # Detailed inventory of all registered datasets
├── DATA_FEEDING_CHECKLIST.md          # 11-stage verification checklist for every dataset
├── DATA_UPDATE_LOG.md                 # Chronological log of dataset versions & updates
├── DEPLOYMENT_VERIFICATION.md         # Cloudflare deployment verification guide
├── registry/
│   ├── datasets.json                  # Single source of truth: registered datasets
│   └── schema.json                    # JSON Schema definition for dataset registry
├── datasets/                          # Categorized source datasets
│   ├── examly-vocabularies/source/
│   ├── skill-test/source/
│   ├── skill-topics/source/
│   ├── aptitude-topics/source/
│   ├── daily-challenges/
│   ├── interview-questions/source/
│   ├── roles-and-skills/source/
│   ├── speech-and-voice/source/
│   └── achievements/source/
├── scripts/
│   ├── shared.ts                      # Common types, hashing, normalization
│   ├── db.ts                          # CLI-compatible Prisma Client instance
│   ├── validate-datasets.ts           # Validate JSON syntax, schema, duplicates
│   ├── import-datasets.ts             # Idempotent bulk import engine with history
│   ├── verify-datasets.ts             # Database read-back verification
│   ├── generate-checklist.ts          # Regenerate checklist & inventory markdown
│   └── deployment-data-check.ts       # Cloudflare pre/post-deployment verification
└── reports/                           # Output audit logs & verification runs (.gitignored)
    └── README.md
```

---

## 4. Operational Commands

Add the following commands to your development and deployment workflows:

```bash
# 1. Validate all source JSON files, schema integrity, and duplicate detection
npm run data:validate

# 2. Import a specific dataset (idempotent upsert)
npm run data:import -- --dataset examly-vocabularies

# 3. Import all enabled datasets
npm run data:import -- --all

# 4. Perform database read-back verification
npm run data:verify

# 5. Regenerate the markdown checklist and inventory
npm run data:checklist

# 6. Run Cloudflare deployment readiness check
npm run data:verify:production
```

---

## 5. Standard Operating Procedures

### Procedure A: Adding a New JSON Dataset

1. **Place Source JSON**:
   Save your structured JSON file under `data-management/datasets/<category>/source/<filename>.json`.
2. **Register in `data-management/registry/datasets.json`**:
   Add a new entry with:
   - `id`: unique lowercase slug (e.g. `system-certifications`).
   - `name`: human-readable title.
   - `category`: feature category.
   - `sources`: array of file paths.
   - `targetModel`: Prisma model name (e.g. `CertificationCatalog`).
   - `uniqueKeys`: deduplication fields (e.g. `["code", "provider"]`).
   - `dedupeStrategy`: `unique_field`, `composite`, `normalized`, or `relational`.
   - `importMode`: `upsert`.
   - `importerKey`: matching handler key.
   - `enabled`: `true`.
   - `requiredForProduction`: `true` or `false`.
   - `expectedMinRecords`: minimum threshold.
3. **Validate**:
   Run `npm run data:validate`. Verify 0 errors.
4. **Import & Verify**:
   Run `npm run data:import -- --dataset <id>`.
   Run `npm run data:verify -- --dataset <id>`.
5. **Update Checklist & Log**:
   Run `npm run data:checklist`.
   Log the addition in `data-management/DATA_UPDATE_LOG.md`.
6. **Commit**:
   Commit the new dataset, registry update, and regenerated checklist.

### Procedure B: Updating an Existing Dataset

1. **Modify JSON**:
   Edit records in `data-management/datasets/<category>/source/<filename>.json`.
2. **Validate**:
   Run `npm run data:validate`. The system detects the new SHA-256 hash.
3. **Execute Safe Upsert**:
   Run `npm run data:import -- --dataset <id>`.
   Existing records are updated, new records are inserted; user data is untouched.
4. **Database Verification**:
   Run `npm run data:verify -- --dataset <id>`.
5. **Regenerate Checklist**:
   Run `npm run data:checklist`.
   Update `data-management/DATA_UPDATE_LOG.md` with version increment and notes.
