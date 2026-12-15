-- GitHub tracking had no frontend consumer anywhere in src/ (the Account tab
-- only reads `users.github_url`, written by the profile API). Remove the
-- orphaned table together with the retired feature's routes and service.
DROP TABLE IF EXISTS "github_tracking";
