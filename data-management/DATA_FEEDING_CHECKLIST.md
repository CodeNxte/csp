# CareerSphereAI Central Data Feeding Checklist

> **Automated Single Source of Truth**: Generated on `2026-11-02T04:00:49.692Z`.
> Every registered dataset is audited across 11 verification stages before being qualified for production.

## Summary Dashboard

| Dataset ID | Category | Target Model | DB Records | DB Verified | Status |
|:-----------|:---------|:-------------|:-----------|:------------|:-------|
| `examly-vocabularies` | vocabulary | `VocabularyWord` | 1500 | ✅ Verified | **READY** |
| `skill-test-questions` | skill-test | `SkillQuestion` | 232779 | ✅ Verified | **READY** |
| `skill-topics` | skill-topics | `AptitudeTopic` | 102 | ✅ Verified | **READY** |
| `aptitude-preparation` | aptitude | `AptitudeQuestion` | 55188 | ✅ Verified | **READY** |
| `aptitude-topics-structure` | aptitude-topics | `AptitudeTopicCategory` | 6 | ✅ Verified | **READY** |
| `daily-challenges` | daily-challenge | `DailyChallenge` | 30 | ✅ Verified | **READY** |
| `interview-bank` | interview-questions | `InterviewQuestion` | 25 | ✅ Verified | **READY** |
| `interview-starter-sessions` | interview-questions | `InterviewQuestion` | 25 | ✅ Verified | **READY** |
| `roles-and-skills-catalog` | roles-and-skills | `RoleCatalog` | 74 | ✅ Verified | **READY** |
| `speed-drills` | speech-and-voice | `SpeedDrill` | 1500 | ✅ Verified | **READY** |
| `speaking-scenarios` | speech-and-voice | `SpeakingScenario` | 50 | ✅ Verified | **READY** |
| `system-achievements` | achievements | `Achievement` | 64 | ✅ Verified | **READY** |
| `email-templates` | operations | `EmailTemplate` | 3 | ✅ Verified | **READY** |

---

## Granular Dataset Verification Stages

### Examly Vocabulary Pool (`examly-vocabularies`)

- **Category**: vocabulary
- **Target Model**: `VocabularyWord`
- **Importer Key**: `vocabulary`
- **Deduplication Strategy**: `composite` (Unique Keys: `word, meaning`)
- **Source Content SHA-256**: `08718c2cc161935b0763721694f038c1635f3b88beae308f846851f051d764b2`
- **Minimum Expected Records**: 2 | **Actual Database Records**: 1500

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (0 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [x] 6. Import executed or queued through pipeline
- [x] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 2) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

### Adaptive Skill Test Questions (`skill-test-questions`)

- **Category**: skill-test
- **Target Model**: `SkillQuestion`
- **Importer Key**: `skillQuestions`
- **Deduplication Strategy**: `composite` (Unique Keys: `skillName, question`)
- **Source Content SHA-256**: `8881301fc720a60912068cef56882c8c0ef458db622c364f3187be395233ccca`
- **Minimum Expected Records**: 2 | **Actual Database Records**: 232779

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (0 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [x] 6. Import executed or queued through pipeline
- [x] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 2) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

### Skill Definitions and Topics (`skill-topics`)

- **Category**: skill-topics
- **Target Model**: `AptitudeTopic`
- **Importer Key**: `topics`
- **Deduplication Strategy**: `relational` (Unique Keys: `name`)
- **Source Content SHA-256**: `4c9946ea214906e396ba268b7521d3a03d6157dd0ec675ff643a7a0d48f59a41`
- **Minimum Expected Records**: 3 | **Actual Database Records**: 102

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (0 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [x] 6. Import executed or queued through pipeline
- [x] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 3) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

### Aptitude Questions Question Bank (`aptitude-preparation`)

- **Category**: aptitude
- **Target Model**: `AptitudeQuestion`
- **Importer Key**: `aptitude`
- **Deduplication Strategy**: `composite` (Unique Keys: `question, category`)
- **Source Content SHA-256**: `28e61386a170af69517fdbd4afaebeca7d2c0a9e788320a063520ccfa22c6fb8`
- **Minimum Expected Records**: 2 | **Actual Database Records**: 55188

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (0 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [x] 6. Import executed or queued through pipeline
- [ ] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 2) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

### Aptitude Categorical Hierarchies (`aptitude-topics-structure`)

- **Category**: aptitude-topics
- **Target Model**: `AptitudeTopicCategory`
- **Importer Key**: `aptitudeTopics`
- **Deduplication Strategy**: `relational` (Unique Keys: `name`)
- **Source Content SHA-256**: `e085ff115f691ed11498dfeba44bfdf55ab5f449c5dd539fe070db11783a0877`
- **Minimum Expected Records**: 2 | **Actual Database Records**: 6

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (92 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [x] 6. Import executed or queued through pipeline
- [x] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 2) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

### Daily Career Challenges (`daily-challenges`)

- **Category**: daily-challenge
- **Target Model**: `DailyChallenge`
- **Importer Key**: `challenges`
- **Deduplication Strategy**: `unique_field` (Unique Keys: `day`)
- **Source Content SHA-256**: `447c005b18f4442ac2e641c6e81c1d5d682956222b78434a397b88b5a1c20847`
- **Minimum Expected Records**: 2 | **Actual Database Records**: 30

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (0 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [x] 6. Import executed or queued through pipeline
- [x] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 2) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

### Interview Studio Question Bank (`interview-bank`)

- **Category**: interview-questions
- **Target Model**: `InterviewQuestion`
- **Importer Key**: `interviewBank`
- **Deduplication Strategy**: `normalized` (Unique Keys: `questionNorm`)
- **Source Content SHA-256**: `300f242ad08ecf80d04cdd2ce9b01af3259abfd7be0b4d95ec52dfd2aa7fe484`
- **Minimum Expected Records**: 2 | **Actual Database Records**: 25

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (0 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [x] 6. Import executed or queued through pipeline
- [x] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 2) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

### Interview Starter Session Starters (`interview-starter-sessions`)

- **Category**: interview-questions
- **Target Model**: `InterviewQuestion`
- **Importer Key**: `interviewSession`
- **Deduplication Strategy**: `normalized` (Unique Keys: `questionNorm`)
- **Source Content SHA-256**: `5026c4512c5af291d4627e8f3fec08439182cfdc884833641065e1587dc29bcf`
- **Minimum Expected Records**: 3 | **Actual Database Records**: 25

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (0 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [x] 6. Import executed or queued through pipeline
- [x] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 3) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

### Roles and Skills Competency Catalog (`roles-and-skills-catalog`)

- **Category**: roles-and-skills
- **Target Model**: `RoleCatalog`
- **Importer Key**: `roles`
- **Deduplication Strategy**: `unique_field` (Unique Keys: `title`)
- **Source Content SHA-256**: `c36380f4ed63b409eea5bb77670f865e0b66aba44ad63eb07c77507899b04cc8`
- **Minimum Expected Records**: 3 | **Actual Database Records**: 74

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (0 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [x] 6. Import executed or queued through pipeline
- [x] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 3) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

### Voice Speed Drills Library (`speed-drills`)

- **Category**: speech-and-voice
- **Target Model**: `SpeedDrill`
- **Importer Key**: `speedDrills`
- **Deduplication Strategy**: `composite` (Unique Keys: `phrase`)
- **Source Content SHA-256**: `75f31c63f398f22820a85a28c0ab32e62359789b1dc8d373f8af79020c78951b`
- **Minimum Expected Records**: 3 | **Actual Database Records**: 1500

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (0 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [x] 6. Import executed or queued through pipeline
- [x] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 3) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

### Live Speaking Situational Scenarios (`speaking-scenarios`)

- **Category**: speech-and-voice
- **Target Model**: `SpeakingScenario`
- **Importer Key**: `speakingScenarios`
- **Deduplication Strategy**: `unique_field` (Unique Keys: `scenarioNo`)
- **Source Content SHA-256**: `a5c77a3952db5fbb8f19ec541476ba2625844c20d49db9fe2de0b1f847f1dd9e`
- **Minimum Expected Records**: 2 | **Actual Database Records**: 50

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (0 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [x] 6. Import executed or queued through pipeline
- [x] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 2) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

### Gamification Badges and Achievements (`system-achievements`)

- **Category**: achievements
- **Target Model**: `Achievement`
- **Importer Key**: `achievements`
- **Deduplication Strategy**: `unique_field` (Unique Keys: `badgeId`)
- **Source Content SHA-256**: `89679a1bdd3949522dbe61e79347ba6ba93cce3658cc8055c40cb80519826331`
- **Minimum Expected Records**: 4 | **Actual Database Records**: 64

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (0 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [x] 6. Import executed or queued through pipeline
- [x] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 4) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

### Standard Email Templates (`email-templates`)

- **Category**: operations
- **Target Model**: `EmailTemplate`
- **Importer Key**: `emailTemplates`
- **Deduplication Strategy**: `unique_field` (Unique Keys: `key`)
- **Source Content SHA-256**: `00dbb4e86cd1654c15773c49ef0ce43848d1febb3bf6ed471863bf7f25e24f97`
- **Minimum Expected Records**: 3 | **Actual Database Records**: 3

**Lifecycle Stages:**
- [x] 1. Source JSON exists in `data-management/datasets/`
- [x] 2. JSON syntax is valid and parseable
- [x] 3. Required fields and data shapes conform to model contracts
- [x] 4. Source deduplication check completed (0 duplicate records identified & resolved)
- [x] 5. Importer function & target Prisma model verified
- [ ] 6. Import executed or queued through pipeline
- [x] 7. Import completed without unhandled exceptions
- [x] 8. Actual database read-back verified against target table
- [x] 9. Record counts ($ge$ 3) and source checksums verified
- [x] 10. Post-import domain application query compatibility verified
- [ ] 11. Cloudflare production deployment database sync verified

---

## Verification Rules & Guarantees

1. **No Cold-Start Seeding**: Application request handlers and Cloudflare Worker activations NEVER run bulk imports.
2. **Mandatory Database Read-Back**: A dataset checklist cannot be checked off without a successful live database read confirming record presence.
3. **User Data Isolation**: Reference imports use upserts/composite deduplication and never mutate student assessment logs, XP, or operational records.
