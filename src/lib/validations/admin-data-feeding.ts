export function validateFeedingRows(
  _key: string,
  rows: unknown[],
): {
  valid: boolean;
  total: number;
  validCount: number;
  errorCount: number;
  errors: Array<{ index: number; message: string }>;
  validatedRows: Array<Record<string, unknown>>;
  rowCount: number;
} {
  const errors: Array<{ index: number; message: string }> = [];
  const validatedRows: Array<Record<string, unknown>> = [];

  if (!Array.isArray(rows) || rows.length === 0) {
    errors.push({ index: 0, message: "No rows provided" });
  } else {
    rows.forEach((row, idx) => {
      if (!row || typeof row !== "object" || Array.isArray(row)) {
        errors.push({ index: idx, message: `Row ${idx + 1}: invalid object` });
      } else {
        validatedRows.push(row as Record<string, unknown>);
      }
    });
  }

  return {
    valid: errors.length === 0,
    total: Array.isArray(rows) ? rows.length : 0,
    validCount: validatedRows.length,
    errorCount: errors.length,
    errors,
    validatedRows,
    rowCount: Array.isArray(rows) ? rows.length : 0,
  };
}
