import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const directory = path.join(process.cwd(), "src", "features", "admin");

/** Every exported server action in features/admin must call requireAdmin before anything else. */
test("every admin server action checks for the admin", () => {
  const files = readdirSync(directory).filter((name) => /actions\.ts$/.test(name));
  assert.ok(files.length > 0, "no admin action files found");

  for (const name of files) {
    const source = readFileSync(path.join(directory, name), "utf8");
    if (!/^\s*["']use server["']/.test(source)) continue;
    const actions = source.split(/\bexport async function\s+/).slice(1);
    for (const body of actions) {
      const action = body.match(/^\w+/)?.[0] ?? "?";
      const firstAwait = body.match(/\bawait\s+(\w+)/)?.[1];
      assert.equal(firstAwait, "requireAdmin", `${name}: ${action} must start with await requireAdmin()`);
    }
  }
});
