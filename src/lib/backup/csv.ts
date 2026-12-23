const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function serializeValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function escapeCsvCell(value: unknown): string {
  let text = serializeValue(value);
  if (typeof value === "string" && FORMULA_PREFIX.test(text)) {
    text = `'${text}`;
  }
  if (/[;"\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildCsvDocument(
  columns: string[],
  rows: Array<Record<string, unknown>>
): string {
  const header = columns.map(escapeCsvCell).join(";");
  const body = rows.map((row) =>
    columns.map((col) => escapeCsvCell(row[col])).join(";")
  );
  return [header, ...body].join("\n") + "\n";
}

export function formatBackupTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}-` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`
  );
}
