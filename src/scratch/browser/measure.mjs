// Builds the meter with esbuild, serves it locally, and runs it in a real Chrome via CDP.
// No npm install: esbuild is already there from before, and Chrome is on the machine.
//
//   node src/scratch/browser/measure.mjs [--dev] [--throttle=4]
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const src = join(here, "..");
const buildDir = join(here, "..", "build");
const args = process.argv.slice(2);
const dev = args.includes("--dev");
const throttle = Number(args.find((a) => a.startsWith("--throttle="))?.split("=")[1] ?? 1);
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

// The modules that are counted, and what the counter should be called.
const TARGETS = [
  [/components[\\/]StatusBadge\.tsx$/, "cardRenders", null],
  [/components[\\/]Things\.tsx$/, "Things", null],
  [/components[\\/]Layout\.tsx$/, "Layout", null],
  [/components[\\/]Header\.tsx$/, "Header", null],
  [/components[\\/]Footer\.tsx$/, "Footer", null],
  [/components[\\/]Filter\.tsx$/, "Filter", null],
  [/components[\\/]Card\.tsx$/, "Card", null],
  [/components[\\/]LoanList\.tsx$/, "LoanList", null],
  [/components[\\/]Button\.tsx$/, "Button", null],
  [/setVariant[\\/]ThingsArrays\.tsx$/, "Things", null],
  [/setDeep[\\/]ThingsDeep\.tsx$/, "Things", "ThingsDeepMemo"],
  [/setNative[\\/]ThingsNat\.tsx$/, "Things", null],
  [/listMemo[\\/]ThingsMinne\.tsx$/, "Things", null],
];

const counterFile = join(src, "counter.ts");

const rewrite = {
  name: "rewritten",
  setup(build) {
    build.onResolve({ filter: /\.tsx$/ }, (a) => {
      if (a.namespace === "redirected") return null;
      // Match on the resolved path, not on the import text: "./StatusBadge.tsx" from inside
      // components/ is the same file as "../components/StatusBadge.tsx" from outside scratch/.
      const full = a.path.startsWith(".") ? join(a.resolveDir, a.path).replace(/\\/g, "/") : a.path;
      const target = TARGETS.find(([reg]) => reg.test(full));
      if (!target) return null;
      return { path: a.path, namespace: "redirected", pluginData: { name: target[1], export: target[2], dir: a.resolveDir } };
    });
    build.onLoad({ filter: /.*/, namespace: "redirected" }, (a) => {
      // The virtual module lives in the importer's directory, so the original's relative path still applies.
      const helperPath = "./" + relative(a.pluginData.dir, counterFile).replace(/\\/g, "/");
      const { name, export: exportName } = a.pluginData;
      const counted = `countComponent(real, ${JSON.stringify(name)}${exportName ? `, ${JSON.stringify(exportName)}` : ""})`;
      return {
        loader: "js",
        resolveDir: a.pluginData.dir,
        // export * keeps the module as it was; our own export shadows the counted one.
        contents:
          `import * as real from ${JSON.stringify(a.path)};\n` +
          `import { countComponent } from ${JSON.stringify(helperPath)};\n` +
          `export * from ${JSON.stringify(a.path)};\n` +
          (exportName
            ? `export const ${exportName} = ${counted}.default;\n`
            : `export default ${counted}.default;\n`),
      };
    });
  },
};

mkdirSync(buildDir, { recursive: true });
await esbuild.build({
  entryPoints: [join(here, "entry.tsx")],
  outfile: join(buildDir, "app.js"),
  bundle: true,
  format: "iife",
  jsx: "automatic",
  sourcemap: true,
  minify: false,
  target: "chrome120",
  define: { "process.env.NODE_ENV": dev ? '"development"' : '"production"' },
  loader: { ".png": "dataurl", ".svg": "dataurl" },
  plugins: [rewrite],
  logLevel: "warning",
});
console.log(`built ${dev ? "development" : "production"} React, throttling ${throttle}x`);

const css = join(src, "..", "index.css");
const HTML = `<!doctype html><meta charset="utf-8"><title>measure</title>
<link rel="stylesheet" href="/index.css"><div id="root"></div><script src="/app.js"></script>`;
const server = createServer((req, res) => {
  const path = req.url.split("?")[0];
  const file =
    path === "/" ? null : path === "/index.css" ? css : join(buildDir, path.slice(1));
  if (!file || !existsSync(file)) {
    res.writeHead(file ? 404 : 200, { "content-type": "text/html; charset=utf-8" });
    res.end(HTML);
    return;
  }
  const type = file.endsWith(".css") ? "text/css" : file.endsWith(".js") ? "text/javascript" : "text/plain";
  res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

const profileDir = join(tmpdir(), "thing-measure-" + Date.now());
const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--disable-extensions",
  "--remote-debugging-port=0",
  `--user-data-dir=${profileDir}`,
  "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });

let url = null;
await new Promise((r, n) => {
  const t = setTimeout(() => n(new Error("chrome did not answer")), 25000);
  chrome.stderr.on("data", (d) => {
    const m = String(d).match(/ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[0-9a-f-]+/);
    if (m) {
      url = m[0];
      clearTimeout(t);
      r();
    }
  });
});
const location = new URL(url);
const origin = `http://${location.host}`;
const version = await (await fetch(`${origin}/json/version`)).json();
const tab = await (await fetch(`${origin}/json/new?about:blank`, { method: "PUT" })).json();

const socket = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => (socket.onopen = r));
let id = 0;
const pending = new Map();
const handlers = new Map();
socket.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    const { lose, fail } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? fail(new Error(JSON.stringify(msg.error))) : lose(msg.result);
  } else if (msg.method && handlers.has(msg.method)) {
    handlers.get(msg.method)(msg.params);
  }
};
const send = (method, params = {}) =>
  new Promise((lose, fail) => {
    const myId = ++id;
    pending.set(myId, { lose, fail });
    socket.send(JSON.stringify({ id: myId, method, params }));
  });
const waitForEvent = (method) =>
  new Promise((lose) => handlers.set(method, (p) => (handlers.delete(method), lose(p))));

await send("Page.enable");
await send("Runtime.enable");
await send("Performance.enable");
const loaded = waitForEvent("Page.loadEventFired");
await send("Page.navigate", { url: `http://127.0.0.1:${port}/` });
await loaded;
for (;;) {
  const { result } = await send("Runtime.evaluate", { expression: "typeof window.__open", returnByValue: true });
  if (result.value === "function") break;
  await new Promise((r) => setTimeout(r, 100));
}
if (throttle !== 1) await send("Emulation.setCPUThrottlingRate", { rate: throttle });

const readMetrics = async () => {
  const { metrics } = await send("Performance.getMetrics");
  return Object.fromEntries(metrics.map((m) => [m.name, m.value]));
};
const evaluate = async (expression) =>
  (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;

const steps = await evaluate("window.__steps()");
console.log("double rAF on empty page (ms):", (await evaluate("window.__frame()")).join(" "));

const rows = [];
const count = await evaluate("window.__count()");
for (let i = 0; i < count; i++) {
  const opened = await evaluate(`window.__open(${i})`);
  if (opened.error) {
    console.log("ERROR on opening", opened.error);
    continue;
  }
  for (const s of steps) {
    const before = await readMetrics();
    const out = await evaluate(`window.__step(${JSON.stringify(s)})`);
    const after = await readMetrics();
    if (out.error || !out.clicks) continue;
    const per = (key) => +(((after[key] - before[key]) * 1000) / out.clicks).toFixed(3);
    rows.push({
      column: opened.name,
      step: s,
      clicks: out.clicks,
      script: per("ScriptDuration"),
      layout: per("LayoutDuration"),
      style: per("RecalcStyleDuration"),
      layoutRounds: Math.round(after.LayoutCount - before.LayoutCount) / out.clicks,
      counters: out.counters,
    });
  }
  await evaluate("window.__end()");
}

for (const r of rows) {
  const rest = Object.entries(r.counters)
    .filter(([k]) => k !== "App")
    .map(([k, v]) => `${k} ${Math.round(v / r.clicks)}`)
    .join(" ");
  console.log(
    `${r.column.padEnd(17)} ${r.step.padEnd(7)} script ${String(r.script).padStart(7)} ms · layout ${String(r.layout).padStart(6)} · style ${String(r.style).padStart(5)} · ${(r.layoutRounds).toFixed(2)} layout rounds/click · ${rest || "no renders"}`,
  );
}

socket.close();
chrome.kill();
server.close();
try {
  rmSync(profileDir, { recursive: true, force: true });
} catch {
  console.log("the profile in the temp folder is still there:", profileDir);
}
