import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { PAGES } from "@/lib/offline";

it("keeps every screen for offline use", () => {
  const files = (readdirSync("app", { recursive: true }) as string[]).map((f) => f.replaceAll("\\", "/")).filter((f) => f.endsWith("page.tsx"));
  const paths = files.map((f) => "/" + f.replace(/\/?page\.tsx$/, "").replace(/\(\w+\)\/?/, ""));
  expect([...PAGES].sort()).toEqual(paths.sort());
});

it("uses the same names as the service worker", () => {
  const sw = readFileSync("public/sw.js", "utf8"), lib = readFileSync("lib/offline.ts", "utf8");
  expect(sw).toContain('PREFIX = "app-", DONE = "/offline-done"');
  expect(lib).toContain("`app-${VERSION}`");
  expect(lib).toContain('"/offline-done"');
});
