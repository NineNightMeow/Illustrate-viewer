import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const main = JSON.parse(read("src-tauri/capabilities/default.json")).permissions;
const reference = JSON.parse(read("src-tauri/capabilities/reference.json")).permissions;

test("every frontend invoke is registered and allowed for its calling window", () => {
  const registration = read("src-tauri/src/lib.rs").split("tauri::generate_handler![")[1].split("])")[0];
  const manifest = read("src-tauri/build.rs");
  const commands = new Set();
  for (const file of readdirSync(new URL("../src", import.meta.url), { recursive: true })) {
    if (!/\.(ts|vue)$/.test(file)) continue;
    const permissions = file.endsWith("ReferenceWindowPage.vue") ? reference : main;
    for (const [, command] of read("src/" + file).matchAll(/\binvoke(?:<[^;()]+>)?\(\s*["']([a-z_]+)["']/g)) {
      commands.add(command);
      assert.ok(registration.includes(command + ","), command + " missing Rust handler");
      assert.ok(manifest.includes('"' + command + '"'), command + " missing manifest");
      assert.ok(permissions.includes("allow-" + command.replaceAll("_", "-")), command + " not allowed for " + file);
    }
  }
  assert.ok(commands.has("list_collection_memberships") && commands.has("get_reference_asset"));
  assert.ok(main.includes("core:window:allow-set-fullscreen"));
  assert.ok(!reference.includes("allow-analyze-library-batch"));
});
