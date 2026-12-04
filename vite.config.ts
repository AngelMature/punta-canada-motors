import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { existsSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { URL } from "node:url";






import { formatOverridesPlugin } from "./export-plugins/format-overrides-plugin.ts";
import { contentPlugin } from "./export-plugins/content-plugin/index.ts";import { mediaAssetsPlugin } from "./export-plugins/media-assets-plugin.ts";

function extractHostname(value: string): string {
  try {
    if (value.includes("://")) {
      return new URL(value).hostname;
    }
    return value;
  } catch {
    return value;
  }
}

/**
 * Solo desarrollo local: replica api/inventory.php, api/track.php y el respaldo /images/piezas/[ID].jpg
 * leyendo la contraseña directamente desde public/api/config.php o PCM_ADMIN_PASSWORD.
 */
function inventoryDevPlugin(): Plugin {
  const loginFailures = new Map<string, { hits: number[]; lockedUntil: number }>();

  async function resolveDevAdminPassword(): Promise<string> {
    if (process.env.PCM_ADMIN_PASSWORD) return process.env.PCM_ADMIN_PASSWORD;
    try {
      const cfgPhp = await readFile(path.resolve(__dirname, "public", "api", "config.php"), "utf-8");
      const m = cfgPhp.match(/'admin_password'\s*=>\s*'([^']*)'/);
      return m ? m[1] : "";
    } catch {
      return "";
    }
  }

  async function checkDevAuth(ip: string, provided: string): Promise<{ ok: boolean; code: number; error?: string }> {
    const expected = await resolveDevAdminPassword();
    if (!expected || expected === "CAMBIAR_CLAVE_EN_GODADDY") {
      return {
        ok: false,
        code: 503,
        error: "Por seguridad, configure primero su contraseña en public/api/config.php (o PCM_ADMIN_PASSWORD).",
      };
    }
    const now = Date.now();
    const rec = loginFailures.get(ip) || { hits: [], lockedUntil: 0 };
    if (rec.lockedUntil > now) {
      const mins = Math.ceil((rec.lockedUntil - now) / 60000);
      return { ok: false, code: 429, error: `Demasiados intentos fallidos. Espere ${mins} minuto(s).` };
    }
    rec.hits = rec.hits.filter((t) => t > now - 15 * 60000);
    if (provided === expected) {
      loginFailures.delete(ip);
      return { ok: true, code: 200 };
    }
    rec.hits.push(now);
    if (rec.hits.length >= 5) rec.lockedUntil = now + 15 * 60000;
    loginFailures.set(ip, rec);
    return rec.lockedUntil > now
      ? { ok: false, code: 429, error: "Se alcanzaron 5 intentos fallidos. Acceso bloqueado por 15 minutos." }
      : { ok: false, code: 401, error: `Contraseña incorrecta. Intentos restantes: ${5 - rec.hits.length}.` };
  }

  return {
    name: "inventory-dev",
    apply: "serve",
    configureServer(server: ViteDevServer) {
      // Fallback en desarrollo para /images/piezas/[ID].jpg -> /images/pieza-default.jpg
      server.middlewares.use(async (req, res, next) => {
        const cleanUrl = (req.url || "").split("?")[0] || "";
        if (!/^\/images\/piezas\/[^/]+\.(?:jpg|jpeg|png|webp)$/i.test(cleanUrl)) return next();
        const candidate = path.resolve(__dirname, "public", "." + cleanUrl);
        if (existsSync(candidate)) return next();
        const fallback = path.resolve(__dirname, "public", "images", "pieza-default.jpg");
        if (!existsSync(fallback)) return next();
        res.setHeader("Content-Type", "image/jpeg");
        res.end(await readFile(fallback));
      });

      server.middlewares.use("/api/inventory", (req, res, next) => {
        if (req.method !== "POST") return next();
        const chunks: Buffer[] = [];
        req.on("data", (c: Buffer) => chunks.push(c));
        req.on("end", async () => {
          const send = (code: number, payload: unknown) => {
            res.statusCode = code;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(JSON.stringify(payload));
          };
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString("utf-8"));
            const ip = req.socket.remoteAddress || "local";
            const auth = await checkDevAuth(ip, String(body.password ?? ""));
            if (!auth.ok) return send(auth.code, { ok: false, error: auth.error });
            if (body.action === "login") return send(200, { ok: true });
            if (body.action !== "publish" || !Array.isArray(body.manifest?.items)) {
              return send(400, { ok: false, error: "Formato de inventario inválido." });
            }
            const { mkdir, writeFile } = await import("node:fs/promises");
            const dir = path.resolve(__dirname, "public", "data");
            await mkdir(dir, { recursive: true });
            const manifest = { ...body.manifest, version: 1, updatedAt: new Date().toISOString() };
            await writeFile(path.join(dir, "inventario.json"), JSON.stringify(manifest), "utf-8");
            return send(200, { ok: true, total: manifest.items.length, updatedAt: manifest.updatedAt });
          } catch {
            return send(400, { ok: false, error: "Solicitud inválida." });
          }
        });
      });

      server.middlewares.use("/api/track", (req, res, next) => {
        if (req.method !== "POST") return next();
        const chunks: Buffer[] = [];
        req.on("data", (c: Buffer) => chunks.push(c));
        req.on("end", async () => {
          const send = (code: number, payload: unknown) => {
            res.statusCode = code;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(JSON.stringify(payload));
          };
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString("utf-8"));
            const { mkdir, appendFile } = await import("node:fs/promises");
            const dir = path.resolve(__dirname, "public", "data");
            await mkdir(dir, { recursive: true });
            const file = path.join(dir, "demanda.jsonl");

            if ((body.action || "event") === "event") {
              const ev = body.event || body;
              if (!["search", "view", "whatsapp", "form"].includes(String(ev.type))) {
                return send(400, { ok: false });
              }
              const row: Record<string, unknown> = { ts: new Date().toISOString(), type: ev.type };
              if (ev.type === "search") {
                Object.assign(row, {
                  q: String(ev.q || "").slice(0, 80),
                  cat: String(ev.cat || ""),
                  marca: String(ev.marca || ""),
                  modelo: String(ev.modelo || ""),
                  anio: String(ev.anio || ""),
                  results: Math.max(0, Number(ev.resultsCount || 0)),
                });
              } else if (ev.type === "view" || ev.type === "whatsapp") {
                Object.assign(row, {
                  id: String(ev.id || "").slice(0, 40),
                  partType: String(ev.partType || "").slice(0, 80),
                  cat: String(ev.cat || ""),
                });
              } else {
                Object.assign(row, {
                  partType: String(ev.partType || "").slice(0, 80),
                  marca: String(ev.marca || ""),
                  modelo: String(ev.modelo || ""),
                  anio: String(ev.anio || ""),
                });
              }
              await appendFile(file, JSON.stringify(row) + "\n", "utf-8");
              return send(200, { ok: true });
            }

            const ip = req.socket.remoteAddress || "local";
            const auth = await checkDevAuth(ip, String(body.password ?? ""));
            if (!auth.ok) return send(auth.code, { ok: false, error: auth.error });

            const days = Number(body.days ?? 30);
            const cutoff = days > 0 ? Date.now() - days * 86400000 : 0;
            const rawLines = existsSync(file) ? (await readFile(file, "utf-8")).split("\n").filter(Boolean) : [];

            const totals = { events: 0, searches: 0, zeroSearches: 0, views: 0, whatsapp: 0, forms: 0 };
            const searchMap = new Map<string, { label: string; count: number; lastResults: number }>();
            const zeroMap = new Map<string, { label: string; q: string; marca: string; modelo: string; anio: string; cat: string; count: number; lastSeen: string }>();
            const viewMap = new Map<string, { id: string; partType: string; cat: string; count: number }>();
            const waMap = new Map<string, { id: string; partType: string; cat: string; count: number }>();
            const fTypes = new Map<string, number>();
            const fBrands = new Map<string, number>();
            const fVeh = new Map<string, number>();
            const fYears = new Map<string, number>();
            const catMap = new Map<string, { cat: string; searches: number; views: number; whatsapp: number; total: number }>();

            const touchCat = (c: string) => {
              if (!c) return null;
              if (!catMap.has(c)) catMap.set(c, { cat: c, searches: 0, views: 0, whatsapp: 0, total: 0 });
              return catMap.get(c)!;
            };

            for (const line of rawLines) {
              const r = JSON.parse(line);
              const ts = Date.parse(r.ts || "");
              if (cutoff > 0 && (!ts || ts < cutoff)) continue;
              totals.events++;
              if (r.type === "search") {
                totals.searches++;
                const c = touchCat(r.cat || "");
                if (c) { c.searches++; c.total++; }
                const label = [r.q, r.marca, r.modelo, r.anio, !r.q && !r.marca ? r.cat : ""].filter(Boolean).join(" · ");
                if (!label) continue;
                const k = label.toLowerCase();
                const prev = searchMap.get(k) || { label, count: 0, lastResults: 0 };
                prev.count++;
                prev.lastResults = Number(r.results || 0);
                searchMap.set(k, prev);
                if (Number(r.results || 0) === 0) {
                  totals.zeroSearches++;
                  const z = zeroMap.get(k) || { label, q: r.q || "", marca: r.marca || "", modelo: r.modelo || "", anio: r.anio || "", cat: r.cat || "", count: 0, lastSeen: r.ts || "" };
                  z.count++;
                  z.lastSeen = r.ts || "";
                  zeroMap.set(k, z);
                }
              } else if (r.type === "view" || r.type === "whatsapp") {
                const isWa = r.type === "whatsapp";
                if (isWa) totals.whatsapp++; else totals.views++;
                const c = touchCat(r.cat || "");
                if (c) { if (isWa) c.whatsapp++; else c.views++; c.total++; }
                const m = isWa ? waMap : viewMap;
                if (r.id) {
                  const prev = m.get(r.id) || { id: r.id, partType: r.partType || "", cat: r.cat || "", count: 0 };
                  prev.count++;
                  m.set(r.id, prev);
                }
              } else if (r.type === "form") {
                totals.forms++;
                if (r.partType) fTypes.set(r.partType, (fTypes.get(r.partType) || 0) + 1);
                if (r.marca) fBrands.set(r.marca, (fBrands.get(r.marca) || 0) + 1);
                const v = [r.marca, r.modelo].filter(Boolean).join(" ").trim();
                if (v) fVeh.set(v, (fVeh.get(v) || 0) + 1);
                if (r.anio) fYears.set(r.anio, (fYears.get(r.anio) || 0) + 1);
              }
            }

            const topArr = <T extends { count: number }>(m: Map<string, T>, n = 25) =>
              [...m.values()].sort((a, b) => b.count - a.count).slice(0, n);
            const topKv = (m: Map<string, number>) =>
              [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 15);

            return send(200, {
              ok: true,
              days,
              totals,
              topSearches: topArr(searchMap),
              zeroResultSearches: topArr(zeroMap, 30),
              topViews: topArr(viewMap),
              topWhatsapp: topArr(waMap),
              formRequests: {
                types: topKv(fTypes),
                brands: topKv(fBrands),
                vehicles: topKv(fVeh),
                years: topKv(fYears),
              },
              categories: [...catMap.values()].sort((a, b) => b.total - a.total),
            });
          } catch {
            return send(400, { ok: false, error: "Solicitud inválida." });
          }
        });
      });
    }
  };
}

function apiDevPlugin(): Plugin {
  return {
    name: "api-dev",
    apply: "serve",
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api")) return next();
        try {
          const mod = await server.ssrLoadModule("/src/server/entry.ts");
          const handler = mod.default;
          handler(req, res, next);
        } catch (err) {
          if (err instanceof Error) server.ssrFixStacktrace(err);
          next(err);
        }
      });
    }
  };
}

/**
 * Rewrites named imports from CJS-only packages to default-import +
 * destructure during Vite SSR dev (ssrLoadModule). In dev, Vite externalizes
 * deps to Node's require() which returns a CJS namespace where named exports
 * are unavailable. The production build (noExternal:true) bundles via Rollup
 * which handles interop natively, so this transform is dev-only.
 */
function ssrCjsCompatPlugin(): Plugin {
  const CJS_PACKAGES: string[] = ["react-router", "react-router"];

  function rewriteNames(raw: string): string {
    return raw.
    split(",").
    map((s: string) => s.trim()).
    filter((s: string) => s && !s.startsWith("type ")).
    map((s: string) => s.replace(/^(\S+)\s+as\s+(\S+)$/, "$1: $2")).
    join(", ");
  }

  return {
    name: "ssr-cjs-compat",
    apply: "serve",
    transform(code: string, id: string, options?: {ssr?: boolean;}) {
      if (!options?.ssr) return;
      let transformed: string = code;
      for (const pkg of CJS_PACKAGES) {
        const re = new RegExp(
          `import\\s*\\{([^}]+)\\}\\s*from\\s*['"]${pkg}['"]`,
          "g"
        );
        transformed = transformed.replace(re, (_match: string, names: string) => {
          const alias: string = pkg.replace(/[^a-zA-Z]/g, "_");
          const destructured: string = rewriteNames(names);
          if (!destructured) return `import * as ${alias} from '${pkg}'`;
          return `import * as ${alias} from '${pkg}';\nconst {${destructured}} = ${alias}`;
        });
      }
      if (transformed === code) return;
      return { code: transformed, map: null };
    }
  };
}

/**
 * Serves the pre-built output of an automation worktree when the
 * X-Worktree-Root header is present. Enables automation scan tools to
 * verify rendered HTML without affecting the user's live preview.
 *
 * Flow: dev-supervisor injects the header on requests carrying X-Base-Dir.
 * When the worktree has been built (dist/client/index.html exists), this
 * plugin serves the production build. Otherwise returns 503 so the
 * automation knows a build is needed first.
 */
const MIME_TYPES: Record<string, string> = {
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".json": "application/json"
};

function worktreePreviewPlugin(): Plugin {
  const serverBundleCache = new Map<string, {app: unknown;mtimeMs: number;}>();

  return {
    name: "worktree-preview",
    apply: "serve",
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const worktreeRoot = req.headers["x-worktree-root"] as string | undefined;
        if (!worktreeRoot) return next();

        const clientDir = path.join(worktreeRoot, "dist", "client");
        const indexPath = path.join(clientDir, "index.html");

        if (!existsSync(indexPath)) {
          res.setHeader("X-Worktree-Status", "not-built");
          res.statusCode = 503;
          res.end(JSON.stringify({ error: "Worktree build not found. Run vite build first." }));
          return;
        }

        const url = req.url || "/";

        const ext = path.extname(url.split("?")[0] || "");
        if (ext && ext !== ".html") {
          const assetPath = path.resolve(clientDir, "." + (url.split("?")[0] || ""));
          if (assetPath.startsWith(clientDir + path.sep) && existsSync(assetPath)) {
            res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
            res.end(await readFile(assetPath));
            return;
          }
        }

        const bundlePath = path.join(worktreeRoot, "dist", "server.bundle.mjs");
        if (!existsSync(bundlePath)) {
          res.setHeader("Content-Type", "text/html");
          res.end(await readFile(indexPath, "utf-8"));
          return;
        }

        try {
          const bundleMtime: number = statSync(bundlePath).mtimeMs;
          let cached = serverBundleCache.get(worktreeRoot);
          if (!cached || cached.mtimeMs < bundleMtime) {
            const cacheBuster: string = `?t=${bundleMtime}`;
            const mod = await import(/* @vite-ignore */`${bundlePath}${cacheBuster}`);
            cached = { app: mod.default, mtimeMs: bundleMtime };
            serverBundleCache.set(worktreeRoot, cached);
          }

          const app = cached.app as (
          req: IncomingMessage,
          res: ServerResponse,
          next: () => void)
          => void;

          app(req, res, () => {
            readFile(indexPath, "utf-8").then((html) => {
              res.setHeader("Content-Type", "text/html");
              res.end(html);
            }).catch(() => {
              res.statusCode = 500;
              res.end("Failed to read index.html");
            });
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: `Worktree server bundle failed: ${message}` }));
        }
      });
    }
  };
}

/**
 * SSR dev middleware accessible via path prefix. Enables automation tools to
 * fetch server-rendered HTML without relying on headers that proxies may strip.
 *
 * /__ssr/preview/*         — live SSR from current source (ssrLoadModule)
 * /__ssr/worktree/{id}/*   — SSR from a pre-built automation worktree
 */
function ssrDevPlugin(): Plugin {
  const worktreeBundleCache = new Map<string, {app: unknown;mtimeMs: number;}>();

  async function renderFromSource(
  server: ViteDevServer,
  routePath: string,
  req: IncomingMessage,
  res: ServerResponse)
  : Promise<void> {
    try {
      const mod = await server.ssrLoadModule("/src/entry-server.tsx");
      const renderFn = mod.render as (url: string) => Promise<{
        html: string;
        head: string;
        status: number;
        redirect?: string;
      }>;
      const result = await renderFn(routePath);

      if (result.redirect) {
        res.statusCode = result.status;
        res.setHeader("Location", result.redirect);
        res.end();
        return;
      }

      const template: string = await readFile(
        path.resolve(__dirname, "index.html"),
        "utf-8"
      );
      const html: string = template.
      replace("<!--app-head-->", result.head).
      replace("<!--app-html-->", result.html);

      res.statusCode = result.status;
      res.setHeader("Content-Type", "text/html");
      res.end(html);
    } catch (err) {
      if (err instanceof Error) server.ssrFixStacktrace(err);
      const message = err instanceof Error ? err.message : String(err);
      res.statusCode = 500;
      res.end(JSON.stringify({ error: `SSR render failed: ${message}` }));
    }
  }

  async function renderFromWorktreeBuild(
  runId: string,
  routePath: string,
  req: IncomingMessage,
  res: ServerResponse)
  : Promise<void> {
    if (!/^[a-zA-Z0-9_-]+$/.test(runId)) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: "Invalid worktree runId" }));
      return;
    }

    const worktreeRoot: string = `/tmp/auto-${runId}`;
    const clientDir: string = path.join(worktreeRoot, "dist", "client");
    const indexPath: string = path.join(clientDir, "index.html");

    if (!existsSync(indexPath)) {
      res.setHeader("X-Worktree-Status", "not-built");
      res.statusCode = 503;
      res.end(JSON.stringify({ error: "Worktree build not found. Run vite build first." }));
      return;
    }

    const ext: string = path.extname(routePath.split("?")[0] || "");
    if (ext && ext !== ".html") {
      const assetPath: string = path.resolve(clientDir, "." + routePath.split("?")[0]);
      if (assetPath.startsWith(clientDir + path.sep) && existsSync(assetPath)) {
        res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
        res.end(await readFile(assetPath));
        return;
      }
    }

    const bundlePath: string = path.join(worktreeRoot, "dist", "server.bundle.mjs");
    if (!existsSync(bundlePath)) {
      res.setHeader("Content-Type", "text/html");
      res.end(await readFile(indexPath, "utf-8"));
      return;
    }

    try {
      const bundleMtime: number = statSync(bundlePath).mtimeMs;
      let cached = worktreeBundleCache.get(worktreeRoot);
      if (!cached || cached.mtimeMs < bundleMtime) {
        const cacheBuster: string = `?t=${bundleMtime}`;
        const mod = await import(/* @vite-ignore */`${bundlePath}${cacheBuster}`);
        cached = { app: mod.default, mtimeMs: bundleMtime };
        worktreeBundleCache.set(worktreeRoot, cached);
      }

      const app = cached.app as (
      req: IncomingMessage,
      res: ServerResponse,
      next: () => void)
      => void;

      // Rewrite req.url to the actual route path so the Express app routes correctly
      const originalUrl: string | undefined = req.url;
      req.url = routePath;
      app(req, res, () => {
        req.url = originalUrl;
        readFile(indexPath, "utf-8").then((html) => {
          res.setHeader("Content-Type", "text/html");
          res.end(html);
        }).catch(() => {
          res.statusCode = 500;
          res.end("Failed to read index.html");
        });
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.statusCode = 500;
      res.end(JSON.stringify({ error: `Worktree server bundle failed: ${message}` }));
    }
  }

  return {
    name: "ssr-dev",
    apply: "serve",
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const url: string = req.url || "";
        if (!url.startsWith("/__ssr/")) return next();

        const stripped: string = url.slice("/__ssr/".length);

        if (stripped.startsWith("preview") && (stripped.length === 7 || stripped[7] === "/")) {
          const routePath: string = stripped.length <= 8 ? "/" : "/" + stripped.slice(8).split("?")[0];
          await renderFromSource(server, routePath, req, res);
        } else if (stripped.startsWith("worktree/")) {
          const rest: string = stripped.slice("worktree/".length);
          const slashIdx: number = rest.indexOf("/");
          const runId: string = slashIdx === -1 ? rest.split("?")[0] : rest.slice(0, slashIdx);
          const routePath: string = slashIdx === -1 ? "/" : "/" + rest.slice(slashIdx + 1).split("?")[0];
          await renderFromWorktreeBuild(runId, routePath, req, res);
        } else {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: "Unknown /__ssr/ variant" }));
        }
      });
    }
  };
}

const allowedHosts: string[] = [];
const corsOrigins: string[] = [];

if (process.env.FRONTEND_DOMAIN) {
  const frontendHost = extractHostname(process.env.FRONTEND_DOMAIN);
  allowedHosts.push(frontendHost);
  corsOrigins.push(`http://${frontendHost}`, `https://${frontendHost}`);
}
if (process.env.ALLOWED_ORIGINS) {
  const origins = process.env.ALLOWED_ORIGINS.split(",");
  allowedHosts.push(...origins.map(extractHostname));
  corsOrigins.push(...origins);
}
if (process.env.VITE_PARENT_ORIGIN) {
  allowedHosts.push(extractHostname(process.env.VITE_PARENT_ORIGIN));
  corsOrigins.push(process.env.VITE_PARENT_ORIGIN);
}
if (allowedHosts.length === 0) {
  allowedHosts.push("*");
}
if (corsOrigins.length === 0) {
  corsOrigins.push("*");
}

export default defineConfig(({ mode, isSsrBuild }) => ({
  envPrefix: ["VITE_", "SITE_"],

  plugins: [
  react({
    babel: {
      plugins: []
    }
  }),
  ssrCjsCompatPlugin(),
  ssrDevPlugin(),
  worktreePreviewPlugin(),
  inventoryDevPlugin(), apiDevPlugin(), mediaAssetsPlugin(),
  formatOverridesPlugin(__dirname),
  contentPlugin()],











  resolve: {
    dedupe: ["react", "react-dom", "react-router"],
    alias: {
      nothing: "/src/fallbacks/missingModule.ts",
      "@/api": path.resolve(__dirname, "./src/server/api"),
      "@": path.resolve(__dirname, "./src")
    }
  },

  optimizeDeps: {
    include: ["react", "react-dom", "react-router", "motion/react"]
  },

  ssr: {
    noExternal: isSsrBuild ? true : undefined
  },

  server: {
    host: process.env.HOST || "0.0.0.0",
    port: parseInt(process.env.PORT || "5173"),
    strictPort: !!process.env.PORT,
    allowedHosts,
    cors: {
      origin: corsOrigins,
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "Accept", "User-Agent"]
    },
    hmr: {
      overlay: false
    },
    watch: {
      ignored: ["**/dist/**"]
    },
    // Pre-transform the entry chain on dev-server start so the FIRST iframe
    // request doesn't pay the full cold on-demand transpile cost. Paired with
    // the container's pre-start `vite optimize` (container-scripts/preview/
    // nomad_setup.sh), this shrinks the mount→IFRAME_READY window that the
    // builder's recovery logic waits on.
    warmup: {
      clientFiles: ["./src/main.tsx", "./src/App.tsx"]
    }
  },

  preview: {
    host: process.env.HOST || "0.0.0.0",
    port: parseInt(process.env.PORT || "5173"),
    strictPort: !!process.env.PORT,
    allowedHosts,
    cors: {
      origin: corsOrigins,
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "Accept", "User-Agent"]
    }
  },

  build: isSsrBuild ?
  {
    outDir: "dist",
    emptyOutDir: false,
    copyPublicDir: false,
    ssr: "src/server/entry.ts",
    rollupOptions: {
      output: {
        format: "es",
        entryFileNames: "server.bundle.mjs",
        chunkFileNames: "bin/[name]-[hash].js",
        banner: "import { createRequire } from 'module';\nconst require = createRequire(import.meta.url);"
      }
    }
  } :
  {
    outDir: "dist/client",
    emptyOutDir: true,
    copyPublicDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom"],
          "radix-ui": [
          "@radix-ui/react-accordion",
          "@radix-ui/react-alert-dialog",
          "@radix-ui/react-aspect-ratio",
          "@radix-ui/react-avatar",
          "@radix-ui/react-checkbox",
          "@radix-ui/react-collapsible",
          "@radix-ui/react-context-menu",
          "@radix-ui/react-dialog",
          "@radix-ui/react-dropdown-menu",
          "@radix-ui/react-hover-card",
          "@radix-ui/react-label",
          "@radix-ui/react-menubar",
          "@radix-ui/react-navigation-menu",
          "@radix-ui/react-popover",
          "@radix-ui/react-progress",
          "@radix-ui/react-scroll-area",
          "@radix-ui/react-select",
          "@radix-ui/react-separator",
          "@radix-ui/react-slider",
          "@radix-ui/react-slot",
          "@radix-ui/react-switch",
          "@radix-ui/react-tabs",
          "@radix-ui/react-toast",
          "@radix-ui/react-toggle",
          "@radix-ui/react-toggle-group",
          "@radix-ui/react-tooltip"],

          query: ["@tanstack/react-query"],
          motion: ["motion"],
          router: ["react-router"],
          icons: ["lucide-react"]
        }
      }
    }
  }
}));