import assert from "node:assert/strict";
import { afterEach, beforeEach, test, vi } from "vitest";

import { FirestoreRestClient } from "../_lib/firestore";
import type { CloudflareEnv } from "../_lib/env";
import type { DogFeed, PublicDog } from "./feed";
import { getDogProfileBySlugResponse } from "./profile";
import type { DogTombstone } from "./tombstone";

beforeEach(() => {
  vi.spyOn(FirestoreRestClient.prototype, "getDocument").mockResolvedValue({
    id: "dog-1", name: "dogs/dog-1", data: { publicationStatus: "published" },
  });
});
afterEach(() => vi.restoreAllMocks());

function dog(id = "dog-1"): PublicDog {
  return {
    id,
    publicSlug: "pacoca",
    nome: "Paçoca",
    idade: "2 anos",
    cateIdade: "adulto",
    sexo: "Macho",
    temperamento: "Dócil",
    tags: ["docil"],
    status: "Vacinado e Castrado",
    fotos: [],
    cor: "caramelo",
    appearanceLabel: "Caramelo (Patrimônio Nacional)",
  };
}

function feed(dogs: PublicDog[], generatedAt = "2026-08-28T14:00:00.000Z"): DogFeed {
  return {
    schemaVersion: 3,
    version: "2026-08-28",
    generatedAt,
    dogs,
  };
}

function tombstone(
  removedAt = "2026-08-28T15:00:00.000Z",
): DogTombstone {
  return {
    schemaVersion: 1,
    id: "dog-1",
    publicSlug: "pacoca",
    nome: "Paçoca",
    status: "adopted",
    removedAt,
  };
}

function envWith(values: Record<string, unknown>): CloudflareEnv {
  const allValues = {
    "dogs-public-slug:slug:pacoca": {
      schemaVersion: 1,
      id: "dog-1",
      slug: "pacoca",
    },
    ...values,
  };
  return {
    FIREBASE_PROJECT_ID: "test",
    APP_ENV: "production",
    KV: {
      async get(key) {
        const value = allValues[key];
        return value === undefined ? null : JSON.stringify(value);
      },
      async put() {},
    },
  };
}

test("returns an available dog from the current feed", async () => {
  const currentDog = dog();
  const response = await getDogProfileBySlugResponse(
    new Request("https://abrigo.test/api/dogs/by-slug/pacoca"),
    envWith({ "dogs-feed:current": feed([currentDog]) }),
    "pacoca",
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { state: "available", dog: currentDog });
});

test("returns an available dog through its public slug registry", async () => {
  const currentDog = dog();
  const response = await getDogProfileBySlugResponse(
    new Request("https://abrigo.test/api/dogs/by-slug/pacoca"),
    envWith({
      "dogs-public-slug:slug:pacoca": {
        schemaVersion: 1,
        id: "dog-1",
        slug: "pacoca",
      },
      "dogs-feed:current": feed([currentDog]),
    }),
    "pacoca",
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    state: "available",
    dog: currentDog,
  });
});

test("a tombstone newer than the feed wins over a stale available dog", async () => {
  const removedDog = tombstone();
  const response = await getDogProfileBySlugResponse(
    new Request("https://abrigo.test/api/dogs/by-slug/pacoca"),
    envWith({
      "dogs-feed:current": feed([dog()]),
      "dogs-tombstone:dog-1": removedDog,
    }),
    "pacoca",
  );

  assert.equal(response.status, 410);
  assert.deepEqual(await response.json(), {
    state: "unavailable",
    tombstone: removedDog,
  });
});

test("a newer feed can supersede an orphan tombstone", async () => {
  const currentDog = dog();
  const response = await getDogProfileBySlugResponse(
    new Request("https://abrigo.test/api/dogs/by-slug/pacoca"),
    envWith({
      "dogs-feed:current": feed([currentDog], "2026-08-28T16:00:00.000Z"),
      "dogs-tombstone:dog-1": tombstone(),
    }),
    "pacoca",
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { state: "available", dog: currentDog });
});

test("returns a tombstone even when the current feed cannot be read", async () => {
  const removedDog = tombstone();
  const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const env: CloudflareEnv = {
    FIREBASE_PROJECT_ID: "test",
    APP_ENV: "production",
    KV: {
      async get(key) {
        if (key === "dogs-public-slug:slug:pacoca") {
          return JSON.stringify({ schemaVersion: 1, id: "dog-1", slug: "pacoca" });
        }
        if (key === "dogs-tombstone:dog-1") return JSON.stringify(removedDog);
        throw new Error("feed unavailable");
      },
      async put() {},
    },
  };

  const response = await getDogProfileBySlugResponse(
    new Request("https://abrigo.test/api/dogs/by-slug/pacoca"),
    env,
    "pacoca",
  );

  assert.equal(response.status, 410);
  assert.deepEqual(await response.json(), {
    state: "unavailable",
    tombstone: removedDog,
  });
  errorLog.mockRestore();
});

test("distinguishes unknown and invalid public slugs", async () => {
  const env = envWith({ "dogs-feed:current": feed([]) });
  const missingResponse = await getDogProfileBySlugResponse(
    new Request("https://abrigo.test/api/dogs/by-slug/missing"),
    env,
    "missing",
  );
  const invalidResponse = await getDogProfileBySlugResponse(
    new Request("https://abrigo.test/api/dogs/by-slug/invalid%2Fslug"),
    env,
    "invalid%2Fslug",
  );

  assert.equal(missingResponse.status, 404);
  assert.equal(invalidResponse.status, 400);
});


test.each(["draft", undefined])("stale profiles and tombstones cannot expose a non-published dog (%s)", async publicationStatus => {
  vi.mocked(FirestoreRestClient.prototype.getDocument).mockResolvedValue({
    id: "dog-1", name: "dogs/dog-1", data: { publicationStatus },
  });
  const response = await getDogProfileBySlugResponse(new Request("https://abrigo.test/api/dogs/by-slug/pacoca"),
    envWith({ "dogs-feed:current": feed([dog()]), "dogs-tombstone:dog-1": tombstone() }), "pacoca");
  assert.equal(response.status, 404);
  assert.equal((await response.text()).includes("Paçoca"), false);
});

test("archived never-published drafts remain private even if a stale tombstone exists", async () => {
  vi.mocked(FirestoreRestClient.prototype.getDocument).mockResolvedValue({
    id: "dog-1", name: "dogs/dog-1", data: { publicationStatus: "draft", archivedAt: "2026-11-01T12:00:00.000Z" },
  });
  const response = await getDogProfileBySlugResponse(new Request("https://abrigo.test/api/dogs/by-slug/pacoca"),
    envWith({ "dogs-feed:current": feed([dog()]), "dogs-tombstone:dog-1": tombstone() }), "pacoca");
  assert.equal(response.status, 404);
});
