import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import vue from "@vitejs/plugin-vue";
import { build } from "vite";

const chrome = process.env.CHROME_PATH || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium",
].find(existsSync);

test("six result pages share Quick Preview, Viewer actions, and navigation boundaries", {
  skip: !chrome && "Set CHROME_PATH to run the Chromium layout test",
}, async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "iv-interactions-"));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  await build({
    configFile: false,
    publicDir: false,
    plugins: [vue()],
    logLevel: "error",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      outDir: dir,
      emptyOutDir: false,
      minify: false,
      lib: {
        entry: fileURLToPath(new URL("./fixtures/interactions.js", import.meta.url)),
        name: "Interactions",
        formats: ["iife"],
        fileName: () => "layout.js",
        cssFileName: "layout",
      },
    },
  });
  const page = join(dir, "layout.html");
  await writeFile(page, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="layout.css">
    <div id="app" class="app-root"></div><script>window.__TAURI_INTERNALS__ = {};</script><pre id="result"></pre><script src="layout.js"></script>`);
  const { stdout } = await promisify(execFile)(chrome, [
    "--headless", "--no-first-run", "--disable-extensions", "--disable-background-networking",
    "--user-data-dir=" + join(dir, "profile"), "--window-size=1500,1000",
    "--dump-dom", "--virtual-time-budget=12000", pathToFileURL(page).href,
  ], { windowsHide: true, timeout: 30000, maxBuffer: 4_000_000 });
  const output = stdout.match(/<pre id="result">(.+?)<\/pre>/)?.[1];
  assert.ok(output, "The browser fixture did not finish");
  const result = JSON.parse(output);
  assert.ifError(result.error);
  assert.deepEqual(result.pages, ["gallery", "search", "favorites", "collection-detail", "tag-detail", "smart-collection-detail"]);
});
