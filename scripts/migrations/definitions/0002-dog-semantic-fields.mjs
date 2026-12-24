// Frozen conversion rules for v1 documents. Keep the reference date stable across batches and rescans.
const AGE_BASELINE = "2026-12-16";
const lifeStages = new Map([["filhote", "puppy"], ["adulto", "adult"], ["idoso", "senior"]]);
const sexes = new Map([["Macho", "male"], ["Fêmea", "female"]]);
const traits = new Map(Object.entries({
  docil: "gentle", brincalhao: "playful", medroso: "fearful", ativo: "active",
  tranquilo: "calm", sociavel: "sociable", resiliente: "resilient", carinhoso: "affectionate",
  amavel: "lovable", curioso: "curious", timido: "shy", independente: "independent",
  protetor: "protective", companheiro: "companionable", adaptavel: "adaptable",
}));
const appearanceLabels = new Map(Object.entries({
  caramelo: "Caramelo (Patrimônio Nacional)",
  pretinho: "Pretinho (Nada Básico)",
  fiapoManga: "Fiapo de Manga (Arrepiados)",
  peludinhos: "Peludinhos",
  BrasilEgito: "Mistura do Brasil com Egito",
}));
const health = new Map([
  ["Vacinado e Castrado", ["vaccinated", "sterilized"]],
  ["Apenas Castrado", ["unknown", "sterilized"]],
  ["Em Protocolo Vacinal", ["in_progress", "unknown"]],
  ["", [null, null]],
]);
const text = (stringValue) => ({ stringValue });
const integer = (value) => ({ integerValue: String(value) });
const map = (fields) => ({ mapValue: { fields } });
const code = (value) => value === null ? { nullValue: null } : text(value);

function ageEstimate(value) {
  const match = /^(\d+)(?:-(\d+))? (ano|anos|mês|meses)$/.exec(value?.trim() ?? "");
  if (!match) return;
  const [, min, max = min, unit] = match;
  const multiplier = unit.startsWith("ano") ? 12 : 1;
  const minMonths = Number(min) * multiplier;
  const maxMonths = Number(max) * multiplier;
  const singular = max === min && min === "1";
  const expectedUnit = multiplier === 12 ? (singular ? "ano" : "anos") : (singular ? "mês" : "meses");
  if (min !== String(Number(min)) || max !== String(Number(max)) || match[2] === min
    || unit !== expectedUnit || minMonths < 1 || maxMonths < minMonths || maxMonths > 360) return;

  return map({
    minMonths: integer(minMonths), maxMonths: integer(maxMonths),
    estimatedOn: text(AGE_BASELINE), referenceSource: text("migrationBaseline"),
  });
}

function ordered(value) {
  if (Array.isArray(value)) return value.map(ordered);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, ordered(value[key])]));
}

export default {
  id: "0002-dog-semantic-fields",
  description: "Campos em inglês e idade estimada com referência para os cães, preservando os campos legados.",
  collections: [{ name: "dogs", from: 1, to: 2 }],
  transform({ document }) {
    const fields = document.fields ?? {};
    const set = {};

    function copy(target, value) {
      if (value === undefined) return;
      if (fields[target] === undefined) set[target] = value;
      else if (JSON.stringify(ordered(fields[target])) !== JSON.stringify(ordered(value))) {
        throw new Error(`Conflicting dog fields: ${target}.`);
      }
    }

    for (const [legacy, target] of [
      ["nome", "name"], ["temperamento", "temperamentSummary"], ["descricaoCompleta", "profileDescription"],
    ]) {
      if (typeof fields[legacy]?.stringValue === "string") copy(target, fields[legacy]);
    }
    for (const [legacy, target] of [["fotos", "photoUrls"], ["retainedPhotos", "retainedPhotoUrls"]]) {
      const array = fields[legacy]?.arrayValue;
      if (array) {
        copy(target, { arrayValue: { values: (array.values ?? []).filter((item) => typeof item.stringValue === "string") } });
      }
    }
    if (/^\d+$/.test(String(fields.id?.integerValue))) copy("legacyId", fields.id);
    const originalAge = fields.idade?.stringValue;
    const estimate = ageEstimate(originalAge);
    if (estimate) copy("ageEstimate", estimate);
    else if (originalAge?.trim()) copy("unresolvedAgeText", fields.idade);
    for (const [legacy, target, lookup] of [
      ["cateIdade", "lifeStage", lifeStages], ["sexo", "sex", sexes],
    ]) {
      const original = fields[legacy]?.stringValue;
      if (original === "" || lookup.has(original)) copy(target, code(lookup.get(original) ?? null));
    }

    const originalTraits = fields.tags?.arrayValue;
    if (originalTraits) {
      const converted = (originalTraits.values ?? []).map(({ stringValue }) => traits.get(
        stringValue?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().trim(),
      ));
      if (converted.every(Boolean)) copy("temperamentTraits", { arrayValue: { values: converted.map(text) } });
    }
    const statuses = health.get(fields.status?.stringValue);
    if (statuses) {
      copy("vaccinationStatus", code(statuses[0]));
      copy("sterilizationStatus", code(statuses[1]));
    } else if (fields.status?.stringValue) {
      copy("unresolvedHealthText", fields.status);
    }
    const appearance = fields.cor?.stringValue;
    if (typeof appearance === "string") {
      copy("appearanceLabel", text(appearanceLabels.get(appearance) ?? appearance));
      if (appearanceLabels.has(appearance)) copy("appearanceFilterKey", text(appearance));
    }
    if (typeof fields.instaLink?.stringValue === "string") {
      const links = fields.externalLinks?.mapValue?.fields ?? {};
      if (fields.externalLinks && (!fields.externalLinks.mapValue
        || (links.instagram && links.instagram.stringValue !== fields.instaLink.stringValue))) {
        throw new Error("Conflicting dog fields: externalLinks.instagram.");
      }
      if (!links.instagram) set.externalLinks = map({ ...links, instagram: fields.instaLink });
    }

    return { set };
  },
};
