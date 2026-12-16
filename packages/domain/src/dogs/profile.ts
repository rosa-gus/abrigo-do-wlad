import {
  DOG_APPEARANCE_LABELS,
  dogAgeEstimateSchema,
  formatDogAge,
  parseDogAge,
  type DogAgeEstimate,
  type DogInput,
} from "@abrigo/contracts/entities";

export const DOG_AGE_MIGRATION_BASELINE = "2026-12-16";

const shelterDate = new Intl.DateTimeFormat("en", {
  timeZone: "America/Fortaleza",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function dateParts(now: Date) {
  const parts = Object.fromEntries(shelterDate.formatToParts(now).map(({ type, value }) => [type, value]));
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) };
}

function dateAtShelter(now: Date): string {
  const { year, month, day } = dateParts(now);
  return [year, month, day].map((part) => String(part).padStart(2, "0")).join("-");
}

export function estimateDogAge(
  text: string,
  estimatedOn: string,
  referenceSource: DogAgeEstimate["referenceSource"],
): DogAgeEstimate | null {
  const age = parseDogAge(text);
  if (!age) return null;
  const [minimum, maximum = minimum] = age.range.split("-").map(Number);
  const multiplier = age.unit === "anos" ? 12 : 1;
  return { minMonths: minimum * multiplier, maxMonths: maximum * multiplier, estimatedOn, referenceSource };
}

export function displayDogAge(estimate: DogAgeEstimate, now: Date): string {
  const [referenceYear, referenceMonth, referenceDay] = estimate.estimatedOn.split("-").map(Number);
  const { year, month, day } = dateParts(now);
  const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthDifference = (year - referenceYear) * 12 + month - referenceMonth;
  const monthsElapsed = Math.max(0, monthDifference - Number(day < Math.min(referenceDay, lastDayOfMonth)));
  const minimum = estimate.minMonths + monthsElapsed;
  const maximum = estimate.maxMonths + monthsElapsed;
  const minimumYears = Math.floor(minimum / 12);
  const maximumYears = Math.floor(maximum / 12);
  const inYears = minimumYears > 0 && (minimum === maximum || maximumYears > minimumYears);
  const range = inYears ? `${minimumYears}-${maximumYears}` : `${minimum}-${maximum}`;
  return `aproximadamente ${formatDogAge(range, inYears ? "anos" : "meses")}`;
}

const lifeStages = {
  filhote: "puppy",
  adulto: "adult",
  idoso: "senior",
} as const;
const sexes = { Macho: "male", Fêmea: "female" } as const;
const traits = {
  docil: "gentle",
  brincalhao: "playful",
  medroso: "fearful",
  ativo: "active",
  tranquilo: "calm",
  sociavel: "sociable",
  resiliente: "resilient",
  carinhoso: "affectionate",
  amavel: "lovable",
  curioso: "curious",
  timido: "shy",
  independente: "independent",
  protetor: "protective",
  companheiro: "companionable",
  adaptavel: "adaptable",
} as const;
const health = {
  "Vacinado e Castrado": { vaccinationStatus: "vaccinated", sterilizationStatus: "sterilized" },
  "Apenas Castrado": { vaccinationStatus: "unknown", sterilizationStatus: "sterilized" },
  "Em Protocolo Vacinal": { vaccinationStatus: "in_progress", sterilizationStatus: "unknown" },
} as const;

function legacyCode(mapping: Readonly<Record<string, string>>, code: unknown) {
  return Object.keys(mapping).find((key) => mapping[key] === code);
}

function legacyHealth(data: Record<string, unknown>) {
  if (data.vaccinationStatus === null && data.sterilizationStatus === null) return "";
  return Object.entries(health).find(([, health]) =>
    health.vaccinationStatus === data.vaccinationStatus && health.sterilizationStatus === data.sterilizationStatus
  )?.[0];
}

export function dogAppearanceLabelFromLegacy(value: string): string {
  return Object.hasOwn(DOG_APPEARANCE_LABELS, value) ? DOG_APPEARANCE_LABELS[value] : value;
}

function dogPhotos(value: unknown): string[] | undefined {
  return Array.isArray(value) && value.every((item) => typeof item === "string") ? value : undefined;
}

export function visibleDogPhotos(data: Record<string, unknown>) {
  return dogPhotos(usesDogProfileV2(data) ? data.photoUrls : data.fotos);
}

function usablePhotoUrls(value: unknown) {
  return Array.isArray(value) ? value.filter((photo): photo is string => typeof photo === "string") : undefined;
}

export function retainedDogPhotos(data: Record<string, unknown>) {
  return usablePhotoUrls(usesDogProfileV2(data) ? data.retainedPhotoUrls : data.retainedPhotos);
}

export function dogMediaUrls(data: Record<string, unknown>): string[] {
  const visible = usablePhotoUrls(usesDogProfileV2(data) ? data.photoUrls : data.fotos);
  return [...(visible ?? []), ...(retainedDogPhotos(data) ?? [])];
}

export function dogName(data: Record<string, unknown>) {
  return usesDogProfileV2(data) ? data.name : data.nome;
}

function usesDogProfileV2(data: Record<string, unknown>): boolean {
  return typeof data.schemaVersion === "number" && data.schemaVersion >= 2;
}

function externalLinks(data: Record<string, unknown>) {
  const links = data.externalLinks;
  return links && typeof links === "object" && !Array.isArray(links) ? links as Record<string, unknown> : {};
}

/** Project either stored format into the existing API fields. Keep the base age editable. */
export function readDogProfile(data: Record<string, unknown>, now: Date): Record<string, unknown> {
  if (!usesDogProfileV2(data)) {
    return {
      ...data,
      ageDisplay: data.idade,
      ageEstimate: undefined,
      appearanceLabel: typeof data.cor === "string" ? dogAppearanceLabelFromLegacy(data.cor) : undefined,
    };
  }
  const age = dogAgeEstimateSchema.safeParse(data.ageEstimate);
  const unresolvedAge = typeof data.unresolvedAgeText === "string" ? data.unresolvedAgeText : "";
  let baseAge = unresolvedAge;
  if (age.success) {
    const { minMonths, maxMonths } = age.data;
    const inYears = minMonths % 12 === 0 && maxMonths % 12 === 0;
    const divisor = inYears ? 12 : 1;
    baseAge = formatDogAge(`${minMonths / divisor}-${maxMonths / divisor}`, inYears ? "anos" : "meses");
  }
  const labels = Array.isArray(data.temperamentTraits)
    ? data.temperamentTraits.map((trait: unknown) => legacyCode(traits, trait))
    : undefined;
  const label = typeof data.appearanceLabel === "string" ? data.appearanceLabel : "";
  return {
    ...data,
    id: data.legacyId,
    nome: dogName(data),
    idade: baseAge,
    ageEstimate: age.success ? age.data : undefined,
    ageDisplay: age.success ? displayDogAge(age.data, now) : unresolvedAge,
    cateIdade: legacyCode(lifeStages, data.lifeStage) ?? "",
    sexo: legacyCode(sexes, data.sex) ?? "",
    temperamento: data.temperamentSummary,
    tags: labels?.every((tag) => tag !== undefined) ? labels as string[] : undefined,
    status: legacyHealth(data) ?? data.unresolvedHealthText ?? "",
    fotos: visibleDogPhotos(data),
    cor: typeof data.appearanceFilterKey === "string" ? data.appearanceFilterKey : label,
    appearanceLabel: label,
    instaLink: externalLinks(data).instagram,
    descricaoCompleta: data.profileDescription,
    retainedPhotos: retainedDogPhotos(data),
  };
}

export function dogProfileWrites(
  input: DogInput,
  now: Date,
  previous: Record<string, unknown> = {},
  reassessAge = false,
) {
  const oldAge = dogAgeEstimateSchema.safeParse(previous.ageEstimate);
  const reference = oldAge.success ? oldAge.data : typeof previous.idade === "string"
    ? estimateDogAge(previous.idade, DOG_AGE_MIGRATION_BASELINE, "migrationBaseline")
    : null;
  const submittedEstimate = estimateDogAge(input.idade, dateAtShelter(now), "recorded");
  const sameRange = submittedEstimate?.minMonths === reference?.minMonths
    && submittedEstimate?.maxMonths === reference?.maxMonths;
  const ageEstimate = sameRange && !reassessAge ? reference : submittedEstimate;
  const label = input.appearanceLabel ?? dogAppearanceLabelFromLegacy(input.cor);
  const appearanceFilterKey = Object.hasOwn(DOG_APPEARANCE_LABELS, input.cor) ? input.cor : null;
  const healthStatuses = input.status ? health[input.status] : { vaccinationStatus: null, sterilizationStatus: null };
  const legacyId = previous.legacyId ?? previous.id;
  const savedRetainedPhotos = retainedDogPhotos(previous);
  return {
    ...input,
    cor: appearanceFilterKey ?? label,
    name: input.nome,
    ageEstimate,
    unresolvedAgeText: ageEstimate ? null : input.idade || null,
    lifeStage: input.cateIdade ? lifeStages[input.cateIdade] : null,
    sex: input.sexo ? sexes[input.sexo] : null,
    temperamentSummary: input.temperamento,
    temperamentTraits: input.tags.map((tag) => traits[tag]),
    ...healthStatuses,
    unresolvedHealthText: null,
    photoUrls: input.fotos,
    appearanceLabel: label,
    appearanceFilterKey,
    externalLinks: { ...externalLinks(previous), instagram: input.instaLink },
    profileDescription: input.descricaoCompleta,
    ...(typeof legacyId === "number" ? { id: legacyId, legacyId } : {}),
    ...(savedRetainedPhotos ? { retainedPhotos: savedRetainedPhotos, retainedPhotoUrls: savedRetainedPhotos } : {}),
  };
}

