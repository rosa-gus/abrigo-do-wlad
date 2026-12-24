import { expect, test, vi } from "vitest";
import { resolveAdminDog } from "./dog-identity";

test("canonical routes keep numeric document IDs distinct from retired business IDs", async () => {
  const dog = { id: "123", name: "dogs/123", data: {} };
  const getDocument = vi.fn().mockResolvedValue(dog);
  expect(await resolveAdminDog({ getDocument }, "doc:123")).toBe(dog);
  expect(getDocument).toHaveBeenCalledExactlyOnceWith("dogs/123");
});

test.each(["123", "doc:", "doc:a/b", "dog-1"])("rejects unsupported dog routes (%s)", (id) => {
  const getDocument = vi.fn();
  expect(() => resolveAdminDog({ getDocument }, id)).toThrow(expect.objectContaining({ status: 400 }));
  expect(getDocument).not.toHaveBeenCalled();
});
