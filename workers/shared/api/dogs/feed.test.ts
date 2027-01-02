import assert from "node:assert/strict";
import { afterEach, test, vi } from "vitest";

import type { CloudflareEnv } from "../_lib/env";
import type { FirestoreDocument } from "../_lib/firestore";
import { FirestoreRestClient, FirestoreRestError } from "../_lib/firestore";
import {
  getDogFeedResponse,
  getCurrentDogFeed,
  paginateDogFeed,
  seededShuffle,
  toPublicDog,
  updateDogFeed,
  type DogFeed,
  type PublicDog,
} from "./feed";

afterEach(() => vi.restoreAllMocks());

const visibilityFilters = [
  { fieldPath: "publicationStatus", op: "EQUAL", value: "published" },
  { fieldPath: "archivedAt", op: "EQUAL", value: null },
];

function dog(id: string, overrides: Partial<PublicDog> = {}): PublicDog {
  return {
    id,
    publicSlug: `cao-${id}`,
    nome: `Cão ${id}`,
    idade: "2 anos",
    cateIdade: "adulto",
    sexo: "Macho",
    temperamento: "Dócil",
    tags: ["docil"],
    status: "Disponível para Adoção",
    fotos: [`https://res.cloudinary.com/example/image/upload/${id}.jpg`],
    cor: "caramelo",
    appearanceLabel: "Caramelo (Patrimônio Nacional)",
    ...overrides,
  };
}

test("development rebuilds the feed from Firestore instead of reusing an old unscoped catalog", async () => {
  const oldFeed: DogFeed = {
    schemaVersion: 3,
    version: "2026-08-28",
    generatedAt: "2026-08-29T00:51:56.926Z",
    dogs: [dog("production")],
  };
  const { env, values } = kvEnv({ "dogs-feed:current": oldFeed });
  env.APP_ENV = "local";
  env.FIREBASE_PROJECT_ID = "abrigo-do-wlad-dev";
  const read = vi.spyOn(FirestoreRestClient.prototype, "listDocuments")
    .mockResolvedValue([document(dog("development"))]);
  try {
    const feed = await getCurrentDogFeed(env);
    assert.equal(read.mock.calls.length, 1);
    assert.deepEqual(feed.dogs.map(item => item.id), ["development"]);
    assert.equal(values.get("dogs-feed:current"), JSON.stringify(oldFeed));
    assert.equal(
      values.get("local:abrigo-do-wlad-dev:dogs-feed:current"),
      JSON.stringify(feed),
    );
  } finally {
    read.mockRestore();
  }
});

function document(item: PublicDog): FirestoreDocument<Record<string, unknown>> {
  const { id } = item;
  const lifeStages = { filhote: "puppy", adulto: "adult", idoso: "senior" };
  const traits: Record<string, string> = { docil: "gentle", sociavel: "sociable", ativo: "active" };
  return {
    id,
    name: `projects/test/databases/(default)/documents/dogs/${id}`,
    data: {
      schemaVersion: 4, publicationStatus: "published", archivedAt: null, name: item.nome,
      ageEstimate: { minMonths: 24, maxMonths: 24, estimatedOn: "2026-12-16", referenceSource: "migrationBaseline" },
      lifeStage: lifeStages[item.cateIdade], sex: "male", temperamentSummary: item.temperamento,
      temperamentTraits: item.tags.map(tag => traits[tag]), vaccinationStatus: "vaccinated", sterilizationStatus: "sterilized",
      photoUrls: item.fotos, appearanceLabel: item.appearanceLabel, appearanceFilterKey: item.cor,
    },
  };
}

function kvEnv(initial: Record<string, unknown> = {}): {
  env: CloudflareEnv;
  values: Map<string, string>;
  writes: Array<{ key: string; expirationTtl?: number }>;
} {
  let state: FirestoreDocument<Record<string, unknown>> | null = null;
  let revision = 0;
  vi.spyOn(FirestoreRestClient.prototype, "getDocument").mockImplementation(async () => state);
  vi.spyOn(FirestoreRestClient.prototype, "createDocument").mockImplementation(async (_collection, data) => {
    state = { id: "dog-feed-publication", name: "projects/test/databases/(default)/documents/system/dog-feed-publication", data, updateTime: `2026-01-01T00:00:00.${String(++revision).padStart(3, "0")}Z` };
    return { id: state.id, updateTime: state.updateTime };
  });
  vi.spyOn(FirestoreRestClient.prototype, "updateDocument").mockImplementation(async (_name, data) => {
    state = { ...state!, data: { ...state!.data, ...data }, updateTime: `2026-01-01T00:00:00.${String(++revision).padStart(3, "0")}Z` };
    return { updateTime: state.updateTime };
  });
  const snapshots = Object.values(initial).filter((value): value is DogFeed =>
    Boolean(value && typeof value === "object" && "dogs" in value));
  vi.spyOn(FirestoreRestClient.prototype, "listDocuments").mockResolvedValue(
    snapshots.flatMap(feed => feed.dogs.map(document)),
  );
  const values = new Map(
    Object.entries(initial).map(([key, value]) => [key, JSON.stringify(value)]),
  );
  const writes: Array<{ key: string; expirationTtl?: number }> = [];
  return {
    env: {
      FIREBASE_PROJECT_ID: "test",
      APP_ENV: "production",
      KV: {
        async get(key) {
          return values.get(key) ?? null;
        },
        async put(key, value, options) {
          values.set(key, String(value));
          writes.push({ key, expirationTtl: options?.expirationTtl });
        },
      },
    },
    values,
    writes,
  };
}

test("seededShuffle is deterministic without mutating the source", () => {
  const source = ["a", "b", "c", "d", "e"];
  const first = seededShuffle(source, "2026-08-24");
  const second = seededShuffle(source, "2026-08-24");

  assert.deepEqual(first, second);
  assert.deepEqual(source, ["a", "b", "c", "d", "e"]);
  assert.notDeepEqual(first, seededShuffle(source, "2026-08-25"));
});

test("updateDogFeed stores a versioned daily feed before its current pointer", async () => {
  const { env, values, writes } = kvEnv();
  const sourceDogs = [dog("dog-1"), dog("dog-2", { cateIdade: "filhote" })];

  const feed = await updateDogFeed(env, {
    now: new Date("2026-08-24T12:00:00.000Z"),
    source: {
      async listDocuments(collectionId, options) {
        assert.equal(collectionId, "dogs");
        assert.deepEqual(options, {
          filters: visibilityFilters,
        });
        return sourceDogs.map(document);
      },
    },
  });

  assert.match(feed.version, /^2026-08-24_[0-9a-f-]{36}$/);
  assert.equal(feed.dogs.length, 2);
  assert.deepEqual(writes.map((write) => write.key), [
    "dogs-public-slug:slug:cao-dog-1",
    "dogs-public-slug:id:dog-1",
    "dogs-public-slug:slug:cao-dog-2",
    "dogs-public-slug:id:dog-2",
    `dogs-feed:${feed.version}`,
    "dogs-feed:current",
  ]);
  assert.ok(writes[4]?.expirationTtl);
  assert.deepEqual(
    JSON.parse(values.get("dogs-feed:current") ?? "null"),
    feed,
  );
});

test("updateDogFeed rebuilds from Firestore's visible dogs", async () => {
  const { env } = kvEnv();
  const active = document(dog("active"));
  const feed = await updateDogFeed(env, {
    source: { async listDocuments() { return [active]; } },
  });
  assert.deepEqual(feed.dogs.map((item) => item.id), ["active"]);
});

test("updateDogFeed preserves a stored temperament longer than the authoring limit", async () => {
  const { env } = kvEnv();
  const storedTemperament = "Temperamento legado ".repeat(5);

  const feed = await updateDogFeed(env, {
    now: new Date("2026-08-24T12:00:00.000Z"),
    source: {
      async listDocuments() {
        return [document(dog("legacy", { temperamento: storedTemperament }))];
      },
    },
  });

  assert.ok(storedTemperament.length > 80);
  assert.equal(feed.dogs[0]?.temperamento, storedTemperament);
});

test("updateDogFeed skips a published dog with only free-form age or v1 fields", async () => {
  const { env } = kvEnv();
  const missingEstimate = document(dog("no-estimate"));
  delete missingEstimate.data.ageEstimate;
  missingEstimate.data.idade = "2 anos";
  missingEstimate.data.unresolvedAgeText = "dois anos";
  const oldRecord = { ...document(dog("v1")), data: { ...dog("v1"), schemaVersion: 1, publicationStatus: "published" } };
  const feed = await updateDogFeed(env, {
    source: { async listDocuments() { return [missingEstimate, oldRecord]; } },
  });
  assert.deepEqual(feed.dogs, []);
});

test("paginateDogFeed filters before slicing the requested page", () => {
  const feed: DogFeed = {
    schemaVersion: 3,
    version: "2026-08-24",
    generatedAt: "2026-08-24T03:00:00.000Z",
    dogs: [
      dog("1", { cateIdade: "adulto", tags: ["docil"] }),
      dog("2", { cateIdade: "filhote", tags: ["ativo"] }),
      dog("3", { cateIdade: "adulto", tags: ["docil"] }),
    ],
  };
  const page = paginateDogFeed(
    feed,
    new URL("https://abrigo.test/api/dogs?cateIdade=adulto&tag=docil&limit=1&page=2"),
  );

  assert.deepEqual(page, {
    dogs: [feed.dogs[2]],
    totalItems: 2,
    currentPage: 2,
    totalPages: 2,
    itemsPerPage: 1,
    version: "2026-08-24",
    tagCounts: { docil: 2, ativo: 1 },
  });
});

test("paginateDogFeed combines repeated tag filters", () => {
  const feed: DogFeed = {
    schemaVersion: 3,
    version: "2026-08-24",
    generatedAt: "2026-08-24T03:00:00.000Z",
    dogs: [
      dog("1", { tags: ["docil", "sociavel"] }),
      dog("2", { tags: ["docil"] }),
      dog("3", { tags: ["sociavel", "ativo"] }),
    ],
  };
  const page = paginateDogFeed(
    feed,
    new URL("https://abrigo.test/api/dogs?tag=docil&tag=sociavel"),
  );

  assert.deepEqual(page?.dogs, [feed.dogs[0]]);
  assert.equal(page?.totalItems, 1);
});

test("paginateDogFeed rejects tags outside the public contract", () => {
  const feed: DogFeed = {
    schemaVersion: 3,
    version: "2026-08-24",
    generatedAt: "2026-08-24T03:00:00.000Z",
    dogs: [dog("1")],
  };

  assert.equal(
    paginateDogFeed(feed, new URL("https://abrigo.test/api/dogs?tag=Dócil")),
    null,
  );
});

test("GET dog feed reads the requested KV version and returns only one page", async () => {
  const feed: DogFeed = {
    schemaVersion: 3,
    version: "2026-08-24",
    generatedAt: "2026-08-24T03:00:00.000Z",
    dogs: [dog("1"), dog("2"), dog("3")],
  };
  const { env } = kvEnv({
    "dogs-feed:current": feed,
    "dogs-feed:2026-08-24": feed,
  });
  const response = await getDogFeedResponse(
    new Request("https://abrigo.test/api/dogs?page=2&limit=2&version=2026-08-24"),
    env,
  );

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await response.json(), {
    dogs: [feed.dogs[2]],
    totalItems: 3,
    currentPage: 2,
    totalPages: 2,
    itemsPerPage: 2,
    version: "2026-08-24",
    tagCounts: { docil: 3 },
  });
});

test("GET dog feed rejects v2 snapshots and rebuilds with canonical fields", async () => {
  const previous = {
    schemaVersion: 2, version: "2026-08-24", generatedAt: "2026-08-24T03:00:00.000Z",
    dogs: [dog("current", { idade: "99 anos", tags: ["Dócil"] })],
  };
  const { env } = kvEnv({ "dogs-feed:current": previous, "dogs-feed:2026-08-24": previous });
  vi.spyOn(FirestoreRestClient.prototype, "listDocuments")
    .mockResolvedValue([document(dog("current"))]);
  const outdated = await getDogFeedResponse(new Request("https://abrigo.test/api/dogs?version=2026-08-24"), env);
  assert.equal(outdated.status, 409);
  const response = await getDogFeedResponse(new Request("https://abrigo.test/api/dogs?tag=docil"), env);
  assert.equal(response.status, 200);
  const page = await response.json() as { dogs: PublicDog[]; version: string };
  assert.notEqual(page.version, previous.version);
  assert.match(page.dogs[0]?.idade ?? "", /^aproximadamente /);
  assert.deepEqual(page.dogs[0]?.tags, ["docil"]);
});

test("GET dog feed falls back to the matching current copy when its versioned key is missing", async () => {
  const feed: DogFeed = {
    schemaVersion: 3,
    version: "2026-08-24",
    generatedAt: "2026-08-24T03:00:00.000Z",
    dogs: [dog("1"), dog("2"), dog("3")],
  };
  const { env } = kvEnv({
    "dogs-feed:current": feed,
  });
  const response = await getDogFeedResponse(
    new Request("https://abrigo.test/api/dogs?page=2&limit=2&version=2026-08-24"),
    env,
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    dogs: [feed.dogs[2]],
    totalItems: 3,
    currentPage: 2,
    totalPages: 2,
    itemsPerPage: 2,
    version: "2026-08-24",
    tagCounts: { docil: 3 },
  });
});

test.each([2, 3])("public v%s projection advances the estimated age on the calendar in Fortaleza", (schemaVersion) => {
  const record = document(dog("nina", { idade: "6 anos", cor: "caramelo" }));
  Object.assign(record.data, {
    schemaVersion, nome: "Obsoleto", idade: "6 anos", cor: "caramelo", name: "Nina", lifeStage: "puppy", sex: "female", temperamentSummary: "Dócil",
    temperamentTraits: ["gentle"], vaccinationStatus: "in_progress", sterilizationStatus: "unknown",
    photoUrls: [], appearanceLabel: "Pretinha de gala", appearanceFilterKey: "pretinho",
    ageEstimate: { minMonths: 4, maxMonths: 6, estimatedOn: "2027-01-31", referenceSource: "recorded" },
  });

  const before = toPublicDog(record, new Date("2027-02-28T02:59:00Z"));
  const after = toPublicDog(record, new Date("2027-02-28T03:00:00Z"));
  assert.equal(before?.idade, "aproximadamente 4-6 meses");
  assert.equal(after?.idade, "aproximadamente 5-7 meses");
  assert.equal(after?.cor, "pretinho");
  assert.equal(after?.appearanceLabel, "Pretinha de gala");
  assert.equal(after?.cateIdade, "filhote");
});

test("GET dog feed reports an expired requested version without rebuilding it", async () => {
  const { env } = kvEnv();
  const response = await getDogFeedResponse(
    new Request("https://abrigo.test/api/dogs?version=2026-08-20"),
    env,
  );

  assert.equal(response.status, 409);
});

test("GET dog feed returns a structured unavailable response when KV fails", async () => {
  const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
  try {
    const response = await getDogFeedResponse(
      new Request("https://abrigo.test/api/dogs"),
      {
        APP_ENV: "production",
        KV: {
          async get() {
            throw new Error("KV unavailable");
          },
          async put() {},
        },
      },
    );

    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      message: "Dog feed is temporarily unavailable.",
    });
  } finally {
    errorLog.mockRestore();
  }
});


test("old pagination snapshots use only the document IDs returned by the current visibility query", async () => {
  const snapshot: DogFeed = {
    schemaVersion: 3, version: "2026-08-24", generatedAt: "2026-08-24T12:00:00.000Z",
    dogs: [dog("published"), dog("draft"), dog("legacy"), dog("deleted"), dog("archived")],
  };
  const { env } = kvEnv({ "dogs-feed:2026-08-24": snapshot });
  const read = vi.mocked(FirestoreRestClient.prototype.listDocuments).mockResolvedValue([
    { ...document(dog("published")), data: {} },
  ]);
  const response = await getDogFeedResponse(new Request("https://abrigo.test/api/dogs?version=2026-08-24"), env);
  const payload = await response.json() as { dogs: PublicDog[]; totalItems: number; tagCounts: unknown };
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(read.mock.calls, [["dogs", {
    filters: visibilityFilters,
    select: ["__name__"],
  }]]);
  assert.deepEqual(payload.dogs.map(dog => dog.id), ["published"]);
  assert.equal(payload.totalItems, 1);
  assert.deepEqual(payload.tagCounts, { docil: 1 });
});

test("an empty visibility query does not allocate public slugs", async () => {
  const { env, writes } = kvEnv();
  const feed = await updateDogFeed(env, { source: { async listDocuments() { return []; } } });
  assert.deepEqual(feed.dogs, []);
  assert.equal(writes.some(write => write.key.startsWith("dogs-public-slug:")), false);
});

test("a failed visibility check never serves a stale public catalog", async () => {
  const { env } = kvEnv({ "dogs-feed:current": {
    schemaVersion: 3, version: "2026-08-24", generatedAt: "2026-08-24T12:00:00.000Z", dogs: [dog("secret")],
  } });
  vi.mocked(FirestoreRestClient.prototype.listDocuments).mockRejectedValue(new Error("source unavailable"));
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const response = await getDogFeedResponse(new Request("https://abrigo.test/api/dogs"), env);
  assert.equal(response.status, 503);
  assert.equal((await response.text()).includes("secret"), false);
  log.mockRestore();
});

test("same-day rebuilds retain immutable snapshots and ignore a stale compatibility current value", async () => {
  const { env, values } = kvEnv();
  const options = { now: new Date("2026-11-17T12:00:00Z"), source: { async listDocuments() { return [document(dog("one"))]; } } };
  const first = await updateDogFeed(env, options);
  const firstBytes = values.get(`dogs-feed:${first.version}`);
  const second = await updateDogFeed(env, options);
  assert.notEqual(first.version, second.version);
  assert.equal(values.get(`dogs-feed:${first.version}`), firstBytes);
  values.set("dogs-feed:current", JSON.stringify(first));
  assert.equal((await getCurrentDogFeed(env)).version, second.version);
});

test("a structured HTTP 400 publication conflict reports retryable contention without publishing an empty feed", async () => {
  const { env, writes } = kvEnv();
  vi.mocked(FirestoreRestClient.prototype.createDocument).mockRejectedValueOnce(
    new FirestoreRestError("stored version does not match required base version", 400,
      { error: { status: "FAILED_PRECONDITION" } }),
  );
  const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
  const infoLog = vi.spyOn(console, "info").mockImplementation(() => {});

  const response = await getDogFeedResponse(new Request("https://abrigo.test/api/dogs"), env);

  assert.equal(response.status, 503);
  assert.equal(response.headers.get("Retry-After"), "1");
  assert.deepEqual(await response.json(), { message: "Dog feed is temporarily unavailable." });
  assert.equal(errorLog.mock.calls.length, 0);
  assert.deepEqual(infoLog.mock.calls, [[JSON.stringify({ event: "dogs.feed.publication.busy" })]]);
  assert.equal(writes.length, 0);
  assert.equal(vi.mocked(FirestoreRestClient.prototype.listDocuments).mock.calls.length, 0);
});

test("an unrelated HTTP 400 keeps its failure classification even if its message mentions versions", async () => {
  const { env, writes } = kvEnv();
  vi.mocked(FirestoreRestClient.prototype.createDocument).mockRejectedValueOnce(
    new FirestoreRestError("stored version does not match required base version", 400,
      { error: { status: "INVALID_ARGUMENT" } }),
  );
  const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});

  const response = await getDogFeedResponse(new Request("https://abrigo.test/api/dogs"), env);

  assert.equal(response.status, 503);
  assert.equal(response.headers.get("Retry-After"), null);
  assert.equal(JSON.parse(String(errorLog.mock.calls[0][0])).event, "dogs.feed.request.failed");
  assert.equal(writes.length, 0);
});
