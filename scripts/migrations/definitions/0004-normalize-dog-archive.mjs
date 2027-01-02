export default {
  id: "0004-normalize-dog-archive",
  description: "Grava archivedAt como nulo explícito nas fichas de cães não arquivadas.",
  collections: [{ name: "dogs", from: 3, to: 4 }],
  transform({ document }) {
    const archivedAt = document.fields?.archivedAt;
    if (archivedAt === undefined || archivedAt.stringValue === "") {
      return { set: { archivedAt: { nullValue: null } } };
    }
    if (archivedAt.nullValue === null ||
      typeof archivedAt.stringValue === "string" || typeof archivedAt.timestampValue === "string") {
      return {};
    }
    const id = encodeURIComponent(document.name.split("/").at(-1));
    throw Object.assign(new Error(`Dog ${id} has an invalid archivedAt field.`), {
      code: "DOG_ARCHIVE_NORMALIZATION_BLOCKED",
    });
  },
};
