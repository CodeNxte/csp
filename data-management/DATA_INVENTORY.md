# CareerSphereAI Central Data Inventory

> **Audit Trail**: Cataloging all structured reference datasets imported into CareerSphereAI database.
> Generated on `2026-11-02T04:00:49.695Z` | Central Registry Version `1.0.0`

## Datasets Catalog

| Dataset ID | Feature / Category | Source Files | Target Prisma Model | Dedupe Keys | Import Mode | Status |
|:-----------|:-------------------|:-------------|:--------------------|:------------|:------------|:-------|
| `examly-vocabularies` | vocabulary | `vocabulary.json` | `VocabularyWord` | `word, meaning` | `upsert` | ✅ Verified |
| `skill-test-questions` | skill-test | `*.json` | `SkillQuestion` | `skillName, question` | `upsert` | ✅ Verified |
| `skill-topics` | skill-topics | `skills.json`, `topics.json` | `AptitudeTopic` | `name` | `upsert` | ✅ Verified |
| `aptitude-preparation` | aptitude | `*.json` | `AptitudeQuestion` | `question, category` | `upsert` | ✅ Verified |
| `aptitude-topics-structure` | aptitude-topics | `Aptitude_topics.json` | `AptitudeTopicCategory` | `name` | `upsert` | ✅ Verified |
| `daily-challenges` | daily-challenge | `daily-challenges.json` | `DailyChallenge` | `day` | `upsert` | ✅ Verified |
| `interview-bank` | interview-questions | `interviewBank.json` | `InterviewQuestion` | `questionNorm` | `upsert` | ✅ Verified |
| `interview-starter-sessions` | interview-questions | `interviewSession.json` | `InterviewQuestion` | `questionNorm` | `upsert` | ✅ Verified |
| `roles-and-skills-catalog` | roles-and-skills | `IT_Roles.json` | `RoleCatalog` | `title` | `upsert` | ✅ Verified |
| `speed-drills` | speech-and-voice | `Speed_drill.json` | `SpeedDrill` | `phrase` | `upsert` | ✅ Verified |
| `speaking-scenarios` | speech-and-voice | `Speaking_Mock.json` | `SpeakingScenario` | `scenarioNo` | `upsert` | ✅ Verified |
| `system-achievements` | achievements | `achievements.json` | `Achievement` | `badgeId` | `upsert` | ✅ Verified |
| `email-templates` | operations | `email-templates.json` | `EmailTemplate` | `key` | `upsert` | ✅ Verified |

---

## Detailed Dataset Profiles

### Examly Vocabulary Pool (`examly-vocabularies`)

- **Category**: `vocabulary`
- **Description**: Comprehensive vocabulary definitions, pronunciations, Tamil meanings, synonyms, antonyms, and contextual examples for verbal prep.
- **Target Model**: `prisma.vocabularyWord`
- **Importer Key**: `vocabulary`
- **Unique Keys**: `word, meaning`
- **Deduplication Strategy**: `composite`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 2
- **Actual DB Records**: 1500
- **Current SHA-256**: `08718c2cc161935b0763721694f038c1635f3b88beae308f846851f051d764b2`
- **Source Locations**:
  - `data-management/datasets/examly-vocabularies/source/vocabulary.json`

### Adaptive Skill Test Questions (`skill-test-questions`)

- **Category**: `skill-test`
- **Description**: Topic-categorized technical multiple-choice questions with options, explanations, and difficulty ratings.
- **Target Model**: `prisma.skillQuestion`
- **Importer Key**: `skillQuestions`
- **Unique Keys**: `skillName, question`
- **Deduplication Strategy**: `composite`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 2
- **Actual DB Records**: 232779
- **Current SHA-256**: `8881301fc720a60912068cef56882c8c0ef458db622c364f3187be395233ccca`
- **Source Locations**:
  - `data-management/datasets/skill-test/source/*.json`

### Skill Definitions and Topics (`skill-topics`)

- **Category**: `skill-topics`
- **Description**: Core technical skill categories, canonical names, and evaluation topics.
- **Target Model**: `prisma.aptitudeTopic`
- **Importer Key**: `topics`
- **Unique Keys**: `name`
- **Deduplication Strategy**: `relational`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 3
- **Actual DB Records**: 102
- **Current SHA-256**: `4c9946ea214906e396ba268b7521d3a03d6157dd0ec675ff643a7a0d48f59a41`
- **Source Locations**:
  - `data-management/datasets/skill-topics/source/skills.json`
  - `data-management/datasets/skill-topics/source/topics.json`

### Aptitude Questions Question Bank (`aptitude-preparation`)

- **Category**: `aptitude`
- **Description**: Quantitative, Logical, and Verbal reasoning practice questions with answer keys and mathematical derivations.
- **Target Model**: `prisma.aptitudeQuestion`
- **Importer Key**: `aptitude`
- **Unique Keys**: `question, category`
- **Deduplication Strategy**: `composite`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 2
- **Actual DB Records**: 55188
- **Current SHA-256**: `28e61386a170af69517fdbd4afaebeca7d2c0a9e788320a063520ccfa22c6fb8`
- **Source Locations**:
  - `data-management/datasets/aptitude-topics/source/AptitudeMCQ/*.json`

### Aptitude Categorical Hierarchies (`aptitude-topics-structure`)

- **Category**: `aptitude-topics`
- **Description**: Multi-tier topic levels, categories, and subtopic taxonomies for aptitude curriculum progression.
- **Target Model**: `prisma.aptitudeTopicCategory`
- **Importer Key**: `aptitudeTopics`
- **Unique Keys**: `name`
- **Deduplication Strategy**: `relational`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 2
- **Actual DB Records**: 6
- **Current SHA-256**: `e085ff115f691ed11498dfeba44bfdf55ab5f449c5dd539fe070db11783a0877`
- **Source Locations**:
  - `data-management/datasets/aptitude-topics/source/Aptitude_topics.json`

### Daily Career Challenges (`daily-challenges`)

- **Category**: `daily-challenge`
- **Description**: Daily 30-day coding, verbal, and reasoning prompts mapped to calendar sequence with XP incentives.
- **Target Model**: `prisma.dailyChallenge`
- **Importer Key**: `challenges`
- **Unique Keys**: `day`
- **Deduplication Strategy**: `unique_field`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 2
- **Actual DB Records**: 30
- **Current SHA-256**: `447c005b18f4442ac2e641c6e81c1d5d682956222b78434a397b88b5a1c20847`
- **Source Locations**:
  - `data-management/datasets/daily-challenges/daily-challenges.json`

### Interview Studio Question Bank (`interview-bank`)

- **Category**: `interview-questions`
- **Description**: Technical and behavioral questions across domains with structured tips, sample responses, and evaluation rubric.
- **Target Model**: `prisma.interviewQuestion`
- **Importer Key**: `interviewBank`
- **Unique Keys**: `questionNorm`
- **Deduplication Strategy**: `normalized`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 2
- **Actual DB Records**: 25
- **Current SHA-256**: `300f242ad08ecf80d04cdd2ce9b01af3259abfd7be0b4d95ec52dfd2aa7fe484`
- **Source Locations**:
  - `data-management/datasets/interview-questions/source/interviewBank.json`

### Interview Starter Session Starters (`interview-starter-sessions`)

- **Category**: `interview-questions`
- **Description**: Icebreakers and initial behavioral staging prompts for simulated mock and resume interviews.
- **Target Model**: `prisma.interviewQuestion`
- **Importer Key**: `interviewSession`
- **Unique Keys**: `questionNorm`
- **Deduplication Strategy**: `normalized`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 3
- **Actual DB Records**: 25
- **Current SHA-256**: `5026c4512c5af291d4627e8f3fec08439182cfdc884833641065e1587dc29bcf`
- **Source Locations**:
  - `data-management/datasets/interview-questions/source/interviewSession.json`

### Roles and Skills Competency Catalog (`roles-and-skills-catalog`)

- **Category**: `roles-and-skills`
- **Description**: Standardized industry engineering job roles, essential/advanced skill mappings, and recommended tool stacks.
- **Target Model**: `prisma.roleCatalog`
- **Importer Key**: `roles`
- **Unique Keys**: `title`
- **Deduplication Strategy**: `unique_field`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 3
- **Actual DB Records**: 74
- **Current SHA-256**: `c36380f4ed63b409eea5bb77670f865e0b66aba44ad63eb07c77507899b04cc8`
- **Source Locations**:
  - `data-management/datasets/roles-and-skills/source/IT_Roles.json`

### Voice Speed Drills Library (`speed-drills`)

- **Category**: `speech-and-voice`
- **Description**: Timed articulation phrases, focus phonetic clusters, and pronunciation target thresholds.
- **Target Model**: `prisma.speedDrill`
- **Importer Key**: `speedDrills`
- **Unique Keys**: `phrase`
- **Deduplication Strategy**: `composite`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 3
- **Actual DB Records**: 1500
- **Current SHA-256**: `75f31c63f398f22820a85a28c0ab32e62359789b1dc8d373f8af79020c78951b`
- **Source Locations**:
  - `data-management/datasets/speech-and-voice/source/SpeedDrill/Speed_drill.json`

### Live Speaking Situational Scenarios (`speaking-scenarios`)

- **Category**: `speech-and-voice`
- **Description**: Interactive conversation roleplay scenarios with objectives, situational guidelines, and duration targets.
- **Target Model**: `prisma.speakingScenario`
- **Importer Key**: `speakingScenarios`
- **Unique Keys**: `scenarioNo`
- **Deduplication Strategy**: `unique_field`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 2
- **Actual DB Records**: 50
- **Current SHA-256**: `a5c77a3952db5fbb8f19ec541476ba2625844c20d49db9fe2de0b1f847f1dd9e`
- **Source Locations**:
  - `data-management/datasets/speech-and-voice/source/SpeakingScenarios/Speaking_Mock.json`

### Gamification Badges and Achievements (`system-achievements`)

- **Category**: `achievements`
- **Description**: Core platform milestone badges, tier definitions, unlock conditions, and XP reward allocations.
- **Target Model**: `prisma.achievement`
- **Importer Key**: `achievements`
- **Unique Keys**: `badgeId`
- **Deduplication Strategy**: `unique_field`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 4
- **Actual DB Records**: 64
- **Current SHA-256**: `89679a1bdd3949522dbe61e79347ba6ba93cce3658cc8055c40cb80519826331`
- **Source Locations**:
  - `data-management/datasets/achievements/source/achievements.json`

### Standard Email Templates (`email-templates`)

- **Category**: `operations`
- **Description**: Standard transactional and security email templates for OTP verification, password reset, and access restrictions.
- **Target Model**: `prisma.emailTemplate`
- **Importer Key**: `emailTemplates`
- **Unique Keys**: `key`
- **Deduplication Strategy**: `unique_field`
- **Import Mode**: `upsert` (Deletion Allowed: No)
- **Production Required**: Yes
- **Min Expected Records**: 3
- **Actual DB Records**: 3
- **Current SHA-256**: `00dbb4e86cd1654c15773c49ef0ce43848d1febb3bf6ed471863bf7f25e24f97`
- **Source Locations**:
  - `data-management/datasets/email-templates/source/email-templates.json`

