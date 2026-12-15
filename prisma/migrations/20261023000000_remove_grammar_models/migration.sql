-- Remove GrammarTopicCategory, GrammarTopic, GrammarSubtopic, GrammarExample, and GrammarProgress models
-- These were a standalone topic-based grammar learning feature. Grammar as a score
-- dimension in speaking analysis, userPerformance.grammarScore, and VoicePlanDay.grammarTopics
-- is NOT removed — only the topic/question-bank models.
-- Data is preserved in the tables below; they will be dropped.

-- Drop GrammarProgress first (FK -> GrammarSubtopic, -> User)
DROP TABLE IF EXISTS "grammar_progress" CASCADE;

-- Drop GrammarExample (FK -> GrammarSubtopic)
DROP TABLE IF EXISTS "grammar_examples" CASCADE;

-- Drop GrammarSubtopic (FK -> GrammarTopic)
DROP TABLE IF EXISTS "grammar_subtopics" CASCADE;

-- Drop GrammarTopic (FK -> GrammarTopicCategory)
DROP TABLE IF EXISTS "grammar_topics" CASCADE;

-- Drop GrammarTopicCategory (no FK dependencies after the above are gone)
DROP TABLE IF EXISTS "grammar_topic_categories" CASCADE;

-- Drop associated sequences if they exist
DROP SEQUENCE IF EXISTS "grammar_progress_id_seq" CASCADE;
DROP SEQUENCE IF EXISTS "grammar_examples_id_seq" CASCADE;
DROP SEQUENCE IF EXISTS "grammar_subtopics_id_seq" CASCADE;
DROP SEQUENCE IF EXISTS "grammar_topics_id_seq" CASCADE;
DROP SEQUENCE IF EXISTS "grammar_topic_categories_id_seq" CASCADE;
