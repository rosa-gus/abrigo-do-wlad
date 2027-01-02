import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import publicationStatus from "./definitions/0001-publication-status.mjs";
import dogSemanticFields from "./definitions/0002-dog-semantic-fields.mjs";
import removeLegacyDogFields from "./definitions/0003-remove-legacy-dog-fields.mjs";
import normalizeDogArchive from "./definitions/0004-normalize-dog-archive.mjs";

export const entries = [
  [publicationStatus, new URL("./definitions/0001-publication-status.mjs", import.meta.url)],
  [dogSemanticFields, new URL("./definitions/0002-dog-semantic-fields.mjs", import.meta.url)],
  [removeLegacyDogFields, new URL("./definitions/0003-remove-legacy-dog-fields.mjs", import.meta.url)],
  [normalizeDogArchive, new URL("./definitions/0004-normalize-dog-archive.mjs", import.meta.url)],
];

export async function loadMigrations() {
  return Promise.all(entries.map(async ([migration, file]) => ({
    ...migration,
    checksum: createHash("sha256").update(await readFile(file)).digest("hex"),
  })));
}
