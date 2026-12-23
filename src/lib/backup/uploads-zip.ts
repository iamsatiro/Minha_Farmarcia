import { PassThrough, Readable } from "node:stream";
import { readdir, lstat, realpath } from "node:fs/promises";
import path from "node:path";
import { ZipArchive } from "archiver";

export interface SafeUploadEntry {
  absPath: string;
  relPath: string;
}

export async function collectSafeUploadFiles(
  uploadsDir: string
): Promise<SafeUploadEntry[]> {
  const rootReal = await realpath(uploadsDir);
  const results: SafeUploadEntry[] = [];

  async function walk(currentDir: string): Promise<void> {
    const entries = await readdir(currentDir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      const st = await lstat(fullPath);

      if (st.isSymbolicLink()) {
        // Resolve and block symlinks pointing outside uploads root
        try {
          const targetReal = await realpath(fullPath);
          const insideRoot =
            targetReal === rootReal ||
            targetReal.startsWith(rootReal + path.sep);
          if (!insideRoot) continue;
          const targetStat = await lstat(targetReal);
          if (targetStat.isFile()) {
            results.push({
              absPath: targetReal,
              relPath: path.relative(rootReal, fullPath).split(path.sep).join("/"),
            });
          }
        } catch {
          // Broken symlink: skip safely
        }
        continue;
      }

      if (st.isDirectory()) {
        await walk(fullPath);
      } else if (st.isFile()) {
        results.push({
          absPath: fullPath,
          relPath: path.relative(rootReal, fullPath).split(path.sep).join("/"),
        });
      }
    }
  }

  await walk(rootReal);
  return results;
}

export async function createUploadsZipStream(uploadsDir: string): Promise<{
  stream: ReadableStream<Uint8Array>;
  filesCount: number;
}> {
  const files = await collectSafeUploadFiles(uploadsDir);
  const passThrough = new PassThrough();
  const archive = new ZipArchive({ zlib: { level: 6 } });

  archive.on("error", (err: Error) => {
    passThrough.destroy(err);
  });

  archive.pipe(passThrough);

  for (const file of files) {
    archive.file(file.absPath, { name: file.relPath });
  }

  void archive.finalize();

  const webStream = Readable.toWeb(passThrough) as ReadableStream<Uint8Array>;
  return {
    stream: webStream,
    filesCount: files.length,
  };
}
