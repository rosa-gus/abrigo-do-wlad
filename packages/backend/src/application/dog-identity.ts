import type { VersionedDocument } from "../ports/documents";
import { ApplicationError, documentId } from "./errors";

export function resolveAdminDog(
  repository: { getDocument(path: string): Promise<VersionedDocument | null> },
  routeId: string,
): Promise<VersionedDocument | null> {
  if (!routeId.startsWith("doc:")) {
    throw new ApplicationError(400, "Use o ID do documento para acessar a ficha.");
  }
  return repository.getDocument(`dogs/${documentId(routeId.slice(4))}`);
}
