import "server-only";
import { BACKUP_ENTITIES, type BackupEntityDescriptor } from "./registry";

export const APP_VERSION = "0.1.0";

export interface JsonBackupPayload {
  schemaVersion: number;
  appVersion: string;
  exportedAt: string;
  counts: Record<string, number>;
  entities: Record<string, Array<Record<string, unknown>>>;
}

export async function buildJsonBackup(
  entities: BackupEntityDescriptor[] = BACKUP_ENTITIES,
  now: Date = new Date()
): Promise<JsonBackupPayload> {
  const counts: Record<string, number> = {};
  const data: Record<string, Array<Record<string, unknown>>> = {};

  for (const descriptor of entities) {
    const rows = await descriptor.fetchAll();
    counts[descriptor.key] = rows.length;
    data[descriptor.key] = rows;
  }

  return {
    schemaVersion: 1,
    appVersion: APP_VERSION,
    exportedAt: now.toISOString(),
    counts,
    entities: data,
  };
}
