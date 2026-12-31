import type { FirestoreDocument, FirestoreRestClient } from "../firestore";
import { createFirestoreClient } from "../firestore";
import type { CloudflareEnv } from "../env";
import { jsonResponse } from "../env";
import { getKvStore } from "../kv";
import { acquireFeedPublicationLease, promoteFeedSnapshot, currentFeedSnapshotVersion, PublicationBusyError } from "./publication-state";
import { readDogProfile } from "@abrigo/domain/dogs/profile";
import { supportsDogDocumentVersion } from "@abrigo/domain/document-schema";
import {
  ensureDogPublicSlug,
  isValidDogPublicSlug,
} from "./public-slug";

const DOGS_COLLECTION = "dogs";
const VISIBLE_DOG_FILTERS = [
  { fieldPath: "publicationStatus", op: "EQUAL", value: "published" },
  { fieldPath: "archivedAt", op: "EQUAL", value: null },
] as const;
const CURRENT_FEED_KEY = "dogs-feed:current";
const FEED_KEY_PREFIX = "dogs-feed:";
const FEED_SCHEMA_VERSION = 3;
const FEED_RETENTION_SECONDS = 3 * 24 * 60 * 60;
const DEFAULT_ITEMS_PER_PAGE = 6;
const MAX_ITEMS_PER_PAGE = 24;
const MAX_TAG_FILTERS = 15;
const ROTATION_TIME_ZONE = "America/Sao_Paulo";
const DOG_TAG_VALUES = new Set([
  "docil",
  "brincalhao",
  "medroso",
  "ativo",
  "tranquilo",
  "sociavel",
  "resiliente",
  "carinhoso",
  "amavel",
  "curioso",
  "timido",
  "independente",
  "protetor",
  "companheiro",
  "adaptavel",
]);

import type { PublicDog, DogFeed, DogFeedPage } from "@abrigo/contracts/public";
export type { PublicDog, DogFeed, DogFeedPage } from "@abrigo/contracts/public";

type DogFeedSource = Pick<FirestoreRestClient, "listDocuments">;

export interface DogFeedUpdateOptions {
  now?: Date;
  source?: DogFeedSource;
  publicationRepository?: Pick<FirestoreRestClient, "getDocument" | "createDocument" | "updateDocument">;
}

function rotationVersion(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ROTATION_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function seededRandom(seed: string): () => number {
  let state = 2_166_136_261;
  for (let index = 0; index < seed.length; index += 1) {
    state ^= seed.charCodeAt(index);
    state = Math.imul(state, 16_777_619);
  }

  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  const shuffled = [...items];
  const random = seededRandom(seed);

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const selectedIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[selectedIndex]] = [
      shuffled[selectedIndex],
      shuffled[index],
    ];
  }

  return shuffled;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isDogTags(value: unknown): value is string[] {
  return isStringArray(value) && value.every((tag) => DOG_TAG_VALUES.has(tag));
}

export function toPublicDog(
  document: FirestoreDocument<Record<string, unknown>>,
  now: Date = new Date(),
): Omit<PublicDog, "publicSlug"> | null {
  const data = readDogProfile(document.data, now);
  if (
    !supportsDogDocumentVersion(document.data) ||
    typeof data.nome !== "string" || !data.nome.trim() ||
    typeof data.ageDisplay !== "string" || !data.ageDisplay ||
    !["filhote", "adulto", "idoso"].includes(String(data.cateIdade)) ||
    typeof data.sexo !== "string" || !data.sexo ||
    typeof data.temperamento !== "string" || !data.temperamento.trim() ||
    !isDogTags(data.tags) ||
    typeof data.status !== "string" || !data.status ||
    !isStringArray(data.fotos) ||
    typeof data.cor !== "string"
  ) {
    console.warn(JSON.stringify({
      event: "dogs.feed.document.skipped",
      documentId: document.id,
    }));
    return null;
  }

  return {
    id: document.id,
    nome: data.nome,
    idade: data.ageDisplay,
    cateIdade: data.cateIdade as PublicDog["cateIdade"],
    sexo: data.sexo,
    temperamento: data.temperamento,
    tags: data.tags,
    status: data.status,
    fotos: data.fotos,
    cor: data.cor,
    ...(typeof data.appearanceLabel === "string" ? { appearanceLabel: data.appearanceLabel } : {}),
    ...(typeof data.instaLink === "string" && data.instaLink
      ? { instaLink: data.instaLink }
      : {}),
    ...(typeof data.descricaoCompleta === "string"
      ? { descricaoCompleta: data.descricaoCompleta }
      : {}),
  };
}

function isPublicDog(value: unknown): value is PublicDog {
  if (!value || typeof value !== "object") return false;
  const dog = value as Record<string, unknown>;
  return (
    typeof dog.id === "string" &&
    typeof dog.publicSlug === "string" &&
    isValidDogPublicSlug(dog.publicSlug) &&
    typeof dog.nome === "string" &&
    typeof dog.idade === "string" &&
    ["filhote", "adulto", "idoso"].includes(String(dog.cateIdade)) &&
    typeof dog.sexo === "string" &&
    typeof dog.temperamento === "string" &&
    isDogTags(dog.tags) &&
    typeof dog.status === "string" &&
    isStringArray(dog.fotos) &&
    typeof dog.cor === "string"
  );
}

function isDogFeed(value: unknown): value is DogFeed {
  if (!value || typeof value !== "object") return false;
  const feed = value as Record<string, unknown>;
  return (
    feed.schemaVersion === FEED_SCHEMA_VERSION &&
    typeof feed.version === "string" &&
    typeof feed.generatedAt === "string" &&
    Array.isArray(feed.dogs) &&
    feed.dogs.every(isPublicDog)
  );
}

export async function updateDogFeed(
  env: CloudflareEnv,
  options: DogFeedUpdateOptions = {},
): Promise<DogFeed> {
  const now = options.now ?? new Date();
  const seed = rotationVersion(now);
  const version = `${seed}_${crypto.randomUUID()}`;
  const publicationRepository = options.publicationRepository ?? createFirestoreClient(env);
  const lease = await acquireFeedPublicationLease(publicationRepository);
  const source = options.source ?? createFirestoreClient(env);
  const documents = await source.listDocuments<Record<string, unknown>>(
    DOGS_COLLECTION,
    { filters: VISIBLE_DOG_FILTERS },
  );
  const sourceDogs = documents.flatMap((document) => {
    const dog = toPublicDog(document, now);
    return dog ? [dog] : [];
  });
  const dogs: PublicDog[] = [];
  // Allocation is deliberately sequential so same-name collisions are stable.
  for (const dog of sourceDogs) {
    const slugRecord = await ensureDogPublicSlug(env, dog);
    dogs.push({ ...dog, publicSlug: slugRecord.slug });
  }
  const feed: DogFeed = {
    schemaVersion: FEED_SCHEMA_VERSION,
    version,
    generatedAt: now.toISOString(),
    dogs: seededShuffle(dogs, seed),
  };
  const kv = getKvStore(env);

  // Keep a versioned copy for stable pagination and a self-contained current copy.
  // Using the full feed as the current value avoids cross-key replication ordering.
  await kv.set(`${FEED_KEY_PREFIX}${version}`, feed, {
    expirationTtl: FEED_RETENTION_SECONDS,
  });
  await promoteFeedSnapshot(publicationRepository, lease, version);
  // Compatibility cache only. Readers use the Firestore pointer once initialized.
  await kv.set(CURRENT_FEED_KEY, feed);

  console.log(JSON.stringify({
    event: "dogs.feed.updated",
    version,
    total: feed.dogs.length,
  }));
  return feed;
}

async function readDogFeed(
  env: CloudflareEnv,
  requestedVersion?: string,
): Promise<DogFeed | null> {
  const kv = getKvStore(env);
  const authoritativeVersion = requestedVersion ? undefined : await currentFeedSnapshotVersion(createFirestoreClient(env));
  const selectedVersion = requestedVersion ?? authoritativeVersion;
  const feed = await kv.get<unknown>(
    selectedVersion
      ? `${FEED_KEY_PREFIX}${selectedVersion}`
      : CURRENT_FEED_KEY,
  );
  if (
    isDogFeed(feed) &&
    (!selectedVersion || feed.version === selectedVersion)
  ) {
    return feed;
  }

  if (!requestedVersion) return null;

  // The current feed is a complete copy, not only a pointer. It remains a safe
  // fallback when its matching versioned key has expired or has not replicated
  // yet, so pagination does not reset to page one between requests.
  const currentFeed = await kv.get<unknown>(CURRENT_FEED_KEY);
  return isDogFeed(currentFeed) && currentFeed.version === requestedVersion
    ? currentFeed
    : null;
}

export async function getCurrentDogFeed(env: CloudflareEnv): Promise<DogFeed> {
  return (await readDogFeed(env)) ?? updateDogFeed(env);
}

// Check the source on every public read, including old pagination snapshots.
// A failed check must never fall back to a formerly public copy.
export async function filterVisibleDogFeed(env: CloudflareEnv, feed: DogFeed): Promise<DogFeed> {
  const documents = await createFirestoreClient(env).listDocuments(DOGS_COLLECTION, {
    filters: VISIBLE_DOG_FILTERS,
    select: ["__name__"],
  });
  const visibleIds = new Set(documents.map(({ id }) => id));
  return { ...feed, dogs: feed.dogs.filter(dog => visibleIds.has(dog.id)) };
}

function positiveInteger(
  value: string | null,
  fallback: number,
  maximum?: number,
): number | null {
  if (value === null) return fallback;
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || (maximum && parsed > maximum)) {
    return null;
  }
  return parsed;
}

function optionalFilter(value: string | null): string | undefined {
  const normalized = value?.trim();
  return !normalized || normalized === "all" ? undefined : normalized;
}

function countDogTags(dogs: readonly PublicDog[]): Record<string, number> {
  const counts: Record<string, number> = {};

  dogs.forEach((dog) => {
    const uniqueTags = new Set(dog.tags);
    uniqueTags.forEach((tag) => {
      counts[tag] = (counts[tag] ?? 0) + 1;
    });
  });

  return counts;
}

export function paginateDogFeed(feed: DogFeed, url: URL): DogFeedPage | null {
  const page = positiveInteger(url.searchParams.get("page"), 1);
  const itemsPerPage = positiveInteger(
    url.searchParams.get("limit"),
    DEFAULT_ITEMS_PER_PAGE,
    MAX_ITEMS_PER_PAGE,
  );
  if (!page || !itemsPerPage) return null;

  const cateIdade = optionalFilter(url.searchParams.get("cateIdade"));
  const cor = optionalFilter(url.searchParams.get("cor"));
  const tags = Array.from(new Set(
    url.searchParams
      .getAll("tag")
      .map(optionalFilter)
      .filter((tag): tag is string => Boolean(tag)),
  ));
  if (
    (cateIdade && !["filhote", "adulto", "idoso"].includes(cateIdade)) ||
    (cor && cor.length > 80) ||
    tags.length > MAX_TAG_FILTERS ||
    tags.some((tag) => !DOG_TAG_VALUES.has(tag))
  ) {
    return null;
  }

  const filtered = feed.dogs.filter((dog) =>
    (!cateIdade || dog.cateIdade === cateIdade) &&
    (!cor || dog.cor === cor) &&
    tags.every((tag) => dog.tags.includes(tag))
  );
  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const start = (page - 1) * itemsPerPage;

  return {
    dogs: filtered.slice(start, start + itemsPerPage),
    totalItems,
    currentPage: page,
    totalPages,
    itemsPerPage,
    version: feed.version,
    tagCounts: countDogTags(feed.dogs),
  };
}

export async function getDogFeedResponse(
  request: Request,
  env: CloudflareEnv,
): Promise<Response> {
  if (request.method !== "GET") {
    return new Response(null, {
      status: 405,
      headers: { Allow: "GET", "Cache-Control": "no-store" },
    });
  }

  const url = new URL(request.url);
  const requestedVersion = optionalFilter(url.searchParams.get("version"));
  if (requestedVersion && !/^\d{4}-\d{2}-\d{2}(?:_[0-9a-f-]{36})?$/.test(requestedVersion)) {
    return jsonResponse(400, { message: "Invalid feed version." });
  }

  try {
    const feed = requestedVersion
      ? await readDogFeed(env, requestedVersion)
      : await getCurrentDogFeed(env);
    if (!feed) {
      return jsonResponse(409, {
        message: "Requested feed version is no longer available.",
      });
    }
    const page = paginateDogFeed(await filterVisibleDogFeed(env, feed), url);
    if (!page) {
      return jsonResponse(400, { message: "Invalid dog feed parameters." });
    }

    return jsonResponse(200, page, {
      "Cache-Control": "no-store",
    });
  } catch (error) {
    if (error instanceof PublicationBusyError) {
      console.info(JSON.stringify({ event: "dogs.feed.publication.busy" }));
      return jsonResponse(503, {
        message: "Dog feed is temporarily unavailable.",
      }, { "Retry-After": "1" });
    }
    console.error(JSON.stringify({
      event: "dogs.feed.request.failed",
      message: error instanceof Error ? error.message : "Unknown failure",
    }));
    return jsonResponse(503, {
      message: "Dog feed is temporarily unavailable.",
    });
  }
}
