import "server-only";
import { mkdir, access, constants } from "node:fs/promises";
import path from "node:path";
import { getEnv } from "./env";

export function resolveUploadsDir(): string {
  const configured = getEnv().uploadsDir;
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(process.cwd(), configured);
}

export function resolvePrescriptionsDir(): string {
  return path.join(resolveUploadsDir(), "prescriptions");
}

export async function ensureLocalStorage(): Promise<{
  uploadsDir: string;
  prescriptionsDir: string;
}> {
  const uploadsDir = resolveUploadsDir();
  const prescriptionsDir = resolvePrescriptionsDir();
  await mkdir(prescriptionsDir, { recursive: true });
  await access(uploadsDir, constants.R_OK | constants.W_OK);
  await access(prescriptionsDir, constants.R_OK | constants.W_OK);
  return { uploadsDir, prescriptionsDir };
}
