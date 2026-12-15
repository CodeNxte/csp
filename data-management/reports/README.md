# Data Management Reports

This directory stores timestamped JSON audit reports produced by:
- `validate-datasets.ts`
- `import-datasets.ts`
- `verify-datasets.ts`
- `deployment-data-check.ts`

### Retention & Security
- Individual run logs and verification snapshots are saved here for audit trails.
- This directory is configured in `.gitignore` so temporary run reports and system paths are not committed to source control.
- Secrets, passwords, and sensitive user data are never logged or stored in report outputs.
