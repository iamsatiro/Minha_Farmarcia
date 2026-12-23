declare module "archiver" {
  import type { Readable, Writable } from "node:stream";

  export interface ArchiverOptions {
    zlib?: { level?: number };
    [key: string]: unknown;
  }

  export class ZipArchive {
    constructor(options?: ArchiverOptions);
    on(event: "error" | "warning", listener: (err: Error) => void): this;
    on(event: "end" | "finish" | "close", listener: () => void): this;
    pipe<T extends Writable>(destination: T): T;
    file(filePath: string, data: { name: string }): this;
    append(source: string | Buffer | Readable, data: { name: string }): this;
    finalize(): Promise<void>;
    pointer(): number;
  }
}
