-- DatasetImportHistory belonged to a retired dataset-import pipeline that no
-- longer exists in src/. The table is relationless and unreferenced by any
-- backend code; drop it so the database mirrors the current schema.
DROP TABLE IF EXISTS "dataset_import_histories";
