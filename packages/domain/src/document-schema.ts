// Persisted document versions. Independent from API/KV payload schema versions.
// Advance a collection only when its writers and migration definition agree.
export const DOG_DOCUMENT_SCHEMA_VERSION = 4;
export const RECYCLE_POINT_DOCUMENT_SCHEMA_VERSION = 1;

export function supportsDogDocumentVersion(data: { schemaVersion?: unknown }): boolean {
  const version = data.schemaVersion;
  return typeof version === "number" && Number.isInteger(version)
    && version >= 2 && version <= DOG_DOCUMENT_SCHEMA_VERSION;
}

export function supportsDocumentVersion(data: { schemaVersion?: unknown }, currentVersion: number): boolean {
  return data.schemaVersion === undefined || (
    typeof data.schemaVersion === "number" && Number.isSafeInteger(data.schemaVersion)
    && data.schemaVersion >= 0 && data.schemaVersion <= currentVersion
  );
}
