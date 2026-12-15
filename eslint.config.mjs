import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated / non-source:
    "node_modules/**",
    "prisma/**",
    "*.tsbuildinfo",
    // Standalone root-level DB-inspection debug scripts (CommonJS `require`),
    // excluded from the app typecheck as well — not part of Next.js build.
    "check-*.ts",
    // Plain-node document-parsing workers (CommonJS `require`, spawned by
    // worker_threads at runtime — never bundled by Next.js or typechecked).
    "src/lib/workers/**/*.cjs",
  ]),
  {
    // Same glob that eslint-config-next uses to register the react-hooks plugin,
    // so these rule overrides resolve against an in-scope plugin.
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"],
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          // `_`-prefixed names are intentionally-unused. This covers the common
          // "omit a field" destructure, e.g. `({ correctAnswer: _answer, ...q }) => q`.
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          // Catch params that are genuinely unused (`catch (e) { return fail(...) }`).
          // Setting this to "all" is the common config; we only ignore `_`-prefixed
          // ones so a truly-forgotten `e` is still surfaced.
          caughtErrors: "all",
        },
      ],
      // eslint-plugin-react-hooks v6 (React Compiler era) rules. These were
      // temporarily downgraded while the migrated UI was brought up to date; the
      // effects have since been restructured to avoid synchronous setState, so
      // both are enforced again.
      "react-hooks/set-state-in-effect": "error",
      "react-hooks/purity": "error",
    },
  },
]);

export default eslintConfig;
