const obsolete = [
  "id", "legacyId", "nome", "idade", "cateIdade", "sexo", "temperamento",
  "tags", "status", "fotos", "cor", "instaLink", "descricaoCompleta", "retainedPhotos",
  "unresolvedAgeText", "unresolvedHealthText",
];
const traits = new Set([
  "gentle", "playful", "fearful", "active", "calm", "sociable", "resilient",
  "affectionate", "lovable", "curious", "shy", "independent", "protective",
  "companionable", "adaptable",
]);
const appearanceKeys = ["caramelo", "pretinho", "fiapoManga", "peludinhos", "BrasilEgito"];
const nonBlank = (field) => typeof field?.stringValue === "string" && field.stringValue.trim() !== "";
const values = (field) => field?.arrayValue ? field.arrayValue.values ?? [] : undefined;
const choice = (field, options) => options.includes(field?.stringValue);

function validAge(field) {
  const age = field?.mapValue?.fields;
  const months = [age?.minMonths, age?.maxMonths].map((value) => {
    const integer = value?.integerValue;
    return typeof integer === "string" && /^[1-9]\d*$/.test(integer) ? Number(integer) : NaN;
  });
  const date = age?.estimatedOn?.stringValue;
  return months[0] <= months[1] && months[1] <= 360
    && typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date
    && choice(age?.referenceSource, ["migrationBaseline", "recorded"]);
}

export default {
  id: "0003-remove-legacy-dog-fields",
  description: "Remove os campos legados dos cães após validar os campos canônicos.",
  collections: [{ name: "dogs", from: 2, to: 3 }],
  transform({ document }) {
    const fields = document.fields ?? {};
    const published = fields.publicationStatus?.stringValue === "published";
    const missing = [];
    function requireField(field, valid, needed = true) {
      if (needed && !valid) missing.push(field);
    }

    requireField("publicationStatus", choice(fields.publicationStatus, ["draft", "published"]));
    requireField("name", nonBlank(fields.name));
    requireField("ageEstimate", validAge(fields.ageEstimate),
      published || nonBlank(fields.idade) || nonBlank(fields.unresolvedAgeText));
    requireField("lifeStage", choice(fields.lifeStage, ["puppy", "adult", "senior"]),
      published || nonBlank(fields.cateIdade));
    requireField("sex", choice(fields.sex, ["male", "female"]), published || nonBlank(fields.sexo));
    requireField("temperamentSummary", nonBlank(fields.temperamentSummary), published || nonBlank(fields.temperamento));
    requireField("appearanceLabel", nonBlank(fields.appearanceLabel), nonBlank(fields.cor));
    requireField("appearanceFilterKey", choice(fields.appearanceFilterKey, appearanceKeys)
      || fields.appearanceFilterKey?.nullValue === null, choice(fields.cor, appearanceKeys));
    requireField("profileDescription", nonBlank(fields.profileDescription), nonBlank(fields.descricaoCompleta));
    requireField("externalLinks.instagram", nonBlank(fields.externalLinks?.mapValue?.fields?.instagram), nonBlank(fields.instaLink));
    const healthRequired = published || nonBlank(fields.status) || nonBlank(fields.unresolvedHealthText);
    requireField("vaccinationStatus", choice(fields.vaccinationStatus, ["vaccinated", "unknown", "in_progress"]), healthRequired);
    requireField("sterilizationStatus", choice(fields.sterilizationStatus, ["sterilized", "unknown"]), healthRequired);

    const tags = values(fields.temperamentTraits);
    requireField("temperamentTraits", Array.isArray(tags) && tags.every((tag) => traits.has(tag?.stringValue))
      && (!values(fields.tags)?.length || tags.length > 0), published || fields.tags !== undefined);
    const photos = values(fields.photoUrls);
    const retained = values(fields.retainedPhotoUrls);
    requireField("photoUrls", Array.isArray(photos) && photos.every(nonBlank), published || fields.fotos !== undefined);
    requireField("retainedPhotoUrls", Array.isArray(retained) && retained.every(nonBlank), fields.retainedPhotos !== undefined);
    const savedUrls = new Set([...(photos ?? []), ...(retained ?? [])].map((url) => url?.stringValue));
    requireField("photo references", [fields.fotos, fields.retainedPhotos].every((field) =>
      field === undefined || values(field)?.every((url) => nonBlank(url) && savedUrls.has(url.stringValue))));
    if (fields.id !== undefined) {
      requireField("legacyId", typeof fields.id.integerValue === "string"
        && fields.id.integerValue === fields.legacyId?.integerValue);
    }

    if (missing.length) {
      const id = encodeURIComponent(document.name.split("/").at(-1));
      throw Object.assign(new Error(`Dog ${id} is missing canonical data: ${missing.join(", ")}.`), {
        code: "DOG_LEGACY_CLEANUP_BLOCKED",
      });
    }
    return { unset: obsolete.filter((field) => Object.hasOwn(fields, field)) };
  },
};
