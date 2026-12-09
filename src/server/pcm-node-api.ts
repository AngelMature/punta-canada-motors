import express, { type Express, type Request, type Response } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import { existsSync } from "node:fs";
import { appendFile, copyFile, mkdir, readdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ALLOWED_CATS = new Set([
	"motores",
	"transmisiones",
	"tren-motriz",
	"electronica-arranque",
	"carroceria-iluminacion",
	"componentes-motor",
]);

interface Bucket {
	hits: number[];
	lockedUntil: number;
}

const loginBuckets = new Map<string, Bucket>();
const trackBuckets = new Map<string, number[]>();
const contactIpBuckets = new Map<string, number[]>();
const contactEmailBuckets = new Map<string, number[]>();

function resolveDataDir(): string {
	if (process.env.PCM_DATA_DIR) return process.env.PCM_DATA_DIR;
	if (import.meta.env.PROD) {
		const dir = dirname(fileURLToPath(import.meta.url));
		return join(dir, "client", "data");
	}
	return join(process.cwd(), "public", "data");
}

function resolveImagesDir(): string {
	if (import.meta.env.PROD) {
		const dir = dirname(fileURLToPath(import.meta.url));
		return join(dir, "client", "images");
	}
	return join(process.cwd(), "public", "images");
}

async function resolveAdminPassword(): Promise<string> {
	const fromEnv = (process.env.PCM_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || "").trim();
	if (fromEnv) return fromEnv;
	try {
		const cfgCandidates = [
			join(process.cwd(), "public", "api", "config.php"),
			join(dirname(fileURLToPath(import.meta.url)), "client", "api", "config.php"),
		];
		for (const p of cfgCandidates) {
			if (existsSync(p)) {
				const raw = await readFile(p, "utf-8");
				const m = raw.match(/'admin_password'\s*=>\s*'([^']*)'/);
				if (m && m[1]) return m[1];
			}
		}
	} catch {
		// ignore
	}
	return "";
}

function safeEqual(a: string, b: string): boolean {
	const ha = createHash("sha256").update(a).digest();
	const hb = createHash("sha256").update(b).digest();
	return timingSafeEqual(ha, hb);
}

function anonIpKey(req: Request): string {
	const ip = req.ip || req.socket.remoteAddress || "0.0.0.0";
	const day = new Date().toISOString().slice(0, 10);
	return createHash("sha256").update(`pcm|${day}|${ip}`).digest("hex").slice(0, 32);
}

async function verifyAdmin(req: Request, provided: string): Promise<{ ok: boolean; code: number; error?: string }> {
	const configured = await resolveAdminPassword();
	if (!configured || configured === "CAMBIAR_CLAVE_EN_GODADDY") {
		return {
			ok: false,
			code: 503,
			error: "Por seguridad, configure la variable de entorno PCM_ADMIN_PASSWORD en el panel de GoDaddy Node.js antes de entrar a /admin.",
		};
	}

	const key = anonIpKey(req);
	const now = Date.now();
	const rec = loginBuckets.get(key) || { hits: [], lockedUntil: 0 };

	if (rec.lockedUntil > now) {
		const mins = Math.ceil((rec.lockedUntil - now) / 60000);
		return {
			ok: false,
			code: 429,
			error: `Demasiados intentos fallidos. Espere ${mins} minuto(s) antes de volver a intentarlo.`,
		};
	}

	rec.hits = rec.hits.filter((t) => t > now - 15 * 60000);

	if (safeEqual(configured, provided)) {
		loginBuckets.delete(key);
		return { ok: true, code: 200 };
	}

	rec.hits.push(now);
	if (rec.hits.length >= 5) {
		rec.lockedUntil = now + 15 * 60000;
	}
	loginBuckets.set(key, rec);

	if (rec.lockedUntil > now) {
		return {
			ok: false,
			code: 429,
			error: "Se alcanzaron 5 intentos fallidos. Acceso bloqueado temporalmente por 15 minutos.",
		};
	}

	return {
		ok: false,
		code: 401,
		error: `Contraseña incorrecta. Intentos restantes antes del bloqueo temporal: ${5 - rec.hits.length}.`,
	};
}

function cleanLine(v: unknown, max = 120): string {
	return String(v ?? "")
		.replace(/[\r\n\0\x01-\x1F\x7F]+/g, " ")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, max);
}

async function rotateDemandaIfNeeded(dataDir: string): Promise<string> {
	const file = join(dataDir, "demanda.jsonl");
	if (!existsSync(file)) return file;
	try {
		const st = await stat(file);
		const curMonth = new Date().toISOString().slice(0, 7);
		const fileMonth = st.mtime.toISOString().slice(0, 7);
		if (fileMonth !== curMonth || st.size > 5 * 1024 * 1024) {
			let archive = join(dataDir, `demanda-${fileMonth}.jsonl`);
			let idx = 2;
			while (existsSync(archive)) {
				archive = join(dataDir, `demanda-${fileMonth}-${idx}.jsonl`);
				idx++;
			}
			await rename(file, archive);
			const all = (await readdir(dataDir))
				.filter((f) => /^demanda-\d{4}-\d{2}.*\.jsonl$/.test(f))
				.sort();
			while (all.length > 12) {
				const oldest = all.shift();
				if (oldest) await unlink(join(dataDir, oldest)).catch(() => {});
			}
		}
	} catch {
		// ignore
	}
	return file;
}

interface GitHubSyncConfig {
	token: string;
	repo: string;
	branch: string;
	filePath: string;
}

function resolveGitHubConfig(): GitHubSyncConfig | null {
	const token = (process.env.PCM_GITHUB_TOKEN || process.env.GITHUB_TOKEN || "").trim();
	if (!token) return null;
	const repo = (process.env.PCM_GITHUB_REPO || "AngelMature/punta-canada-motors").trim();
	const branch = (process.env.PCM_GITHUB_BRANCH || "main").trim();
	return { token, repo, branch, filePath: "public/data/inventario.json" };
}

async function syncInventoryToGitHub(jsonContent: string, total: number): Promise<{ synced: boolean; error?: string }> {
	const cfg = resolveGitHubConfig();
	if (!cfg) return { synced: false };

	const headers: Record<string, string> = {
		Authorization: `Bearer ${cfg.token}`,
		Accept: "application/vnd.github+json",
		"User-Agent": "PuntaCanadaMotors-Admin",
		"X-GitHub-Api-Version": "2022-11-28",
	};

	try {
		// Obtener SHA actual vía Git Trees API (soporta archivos > 1 MB sin límite de Contents GET)
		let sha: string | undefined;
		const treeUrl = `https://api.github.com/repos/${cfg.repo}/git/trees/${encodeURIComponent(cfg.branch)}:public/data`;
		const treeRes = await fetch(treeUrl, { headers, signal: AbortSignal.timeout(10000) });
		if (treeRes.ok) {
			const treeJson = (await treeRes.json()) as { tree?: Array<{ path?: string; sha?: string }> };
			sha = treeJson.tree?.find((e) => e.path === "inventario.json")?.sha;
		}

		const putUrl = `https://api.github.com/repos/${cfg.repo}/contents/${cfg.filePath}`;
		const payload: Record<string, unknown> = {
			message: `Actualizar inventario desde /admin (${total} piezas)`,
			content: Buffer.from(jsonContent, "utf-8").toString("base64"),
			branch: cfg.branch,
		};
		if (sha) payload.sha = sha;

		const putRes = await fetch(putUrl, {
			method: "PUT",
			headers: { ...headers, "Content-Type": "application/json" },
			body: JSON.stringify(payload),
			signal: AbortSignal.timeout(20000),
		});

		if (!putRes.ok) {
			const detail = await putRes.text().catch(() => "");
			return { synced: false, error: `GitHub respondió ${putRes.status}${detail ? `: ${detail.slice(0, 120)}` : ""}` };
		}
		return { synced: true };
	} catch (err) {
		return { synced: false, error: err instanceof Error ? err.message : "Error de red al sincronizar con GitHub" };
	}
}

async function hydrateInventoryFromGitHubOnce(): Promise<void> {
	if (process.env.NODE_ENV === "test" || process.env.VITEST) return;
	const cfg = resolveGitHubConfig();
	if (!cfg) return;

	try {
		const url = `https://api.github.com/repos/${cfg.repo}/contents/${cfg.filePath}?ref=${encodeURIComponent(cfg.branch)}`;
		const res = await fetch(url, {
			headers: {
				Authorization: `Bearer ${cfg.token}`,
				Accept: "application/vnd.github.raw+json",
				"User-Agent": "PuntaCanadaMotors-Admin",
				"X-GitHub-Api-Version": "2022-11-28",
			},
			signal: AbortSignal.timeout(12000),
		});
		if (!res.ok) return;
		const remoteText = await res.text();
		const remote = JSON.parse(remoteText) as { updatedAt?: string; items?: unknown[] };
		if (!Array.isArray(remote.items) || remote.items.length === 0) return;

		const dataDir = resolveDataDir();
		const target = join(dataDir, "inventario.json");
		let localUpdatedAt = "";
		if (existsSync(target)) {
			try {
				const local = JSON.parse(await readFile(target, "utf-8")) as { updatedAt?: string };
				localUpdatedAt = String(local.updatedAt ?? "");
			} catch {
				// ignore
			}
		}
		const remoteUpdatedAt = String(remote.updatedAt ?? "");
		if (!localUpdatedAt || (remoteUpdatedAt && remoteUpdatedAt > localUpdatedAt)) {
			await mkdir(dataDir, { recursive: true });
			const tmp = `${target}.gh.tmp`;
			await writeFile(tmp, remoteText, "utf-8");
			await rename(tmp, target);
		}
	} catch {
		// No interrumpir el arranque si GitHub no responde
	}
}

export function registerPcmNodeRoutes(app: Express): void {
	void hydrateInventoryFromGitHubOnce();
	// Encabezados de seguridad y bloqueo de archivos internos (config.php, .jsonl, .md, respaldos)
	app.use((req, res, next) => {
		res.setHeader("X-Content-Type-Options", "nosniff");
		// Permite mostrar el sitio solo dentro del propio dominio y del editor/vista previa de GoDaddy Airo
		res.setHeader(
			"Content-Security-Policy",
			"frame-ancestors 'self' https://*.godaddy.com https://*.airoapp.ai https://*.airoapp.com"
		);
		res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
		if (req.secure) {
			res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
		}

		const p = req.path.toLowerCase();
		if (
			p.endsWith(".php") ||
			p.endsWith(".jsonl") ||
			p.endsWith(".md") ||
			p.endsWith(".log") ||
			p === "/guia-imagenes.txt" ||
			p.startsWith("/api/lib/") ||
			p.startsWith("/data/respaldos/") ||
			p.startsWith("/data/.rate_limits/")
		) {
			res.status(403).type("text/plain").send("Forbidden");
			return;
		}
		next();
	});

	// Respaldo automático para /images/piezas/[ID].jpg cuando la foto individual aún no existe
	app.get("/images/piezas/:file", async (req, res, next) => {
		const name = req.params.file || "";
		if (!/^[A-Za-z0-9\-_]+\.(?:jpg|jpeg|png|webp)$/i.test(name)) {
			next();
			return;
		}
		const imagesDir = resolveImagesDir();
		const target = join(imagesDir, "piezas", name);
		if (existsSync(target)) {
			next();
			return;
		}
		const fallback = join(imagesDir, "pieza-default.jpg");
		if (!existsSync(fallback)) {
			next();
			return;
		}
		res.setHeader("Content-Type", "image/jpeg");
		res.setHeader("Cache-Control", "public, max-age=604800");
		res.send(await readFile(fallback));
	});

	// Pre-middleware en Node.js para /api/contact/:formName: sanitiza cabeceras, limita 3/correo/h y 5/IP/h y adjunta referencia PCM-...
	app.post("/api/contact/:formName", express.json({ limit: "64kb" }), async (req, res, next) => {
		const body = req.body as Record<string, unknown> | undefined;
		if (!body || typeof body !== "object" || body._gotcha) {
			next();
			return;
		}
		const user = (body.user ?? {}) as Record<string, unknown>;
		const email = cleanLine(user.email, 120).toLowerCase();
		const name = cleanLine(user.name || "Cliente", 80);
		user.email = email;
		user.name = name;

		if (email) {
			const now = Date.now();
			const ipKey = anonIpKey(req);
			const ipHits = (contactIpBuckets.get(ipKey) || []).filter((t) => t > now - 3600000);
			const emHits = (contactEmailBuckets.get(email) || []).filter((t) => t > now - 3600000);
			if (ipHits.length >= 5 || emHits.length >= 3) {
				res.status(429).json({
					success: false,
					error: "Ha alcanzado el límite de solicitudes por hora. Si desea atención inmediata, escríbanos directamente por WhatsApp.",
				});
				return;
			}
			ipHits.push(now);
			emHits.push(now);
			contactIpBuckets.set(ipKey, ipHits);
			contactEmailBuckets.set(email, emHits);
		}

		const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
		let suffix = "";
		for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
		const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, "");
		const reference = `PCM-${ymd}-${suffix}`;

		const conv = (body.conversation ?? {}) as Record<string, unknown>;
		const data = (conv.data ?? {}) as Record<string, unknown>;
		data.Referencia = reference;
		conv.data = data;

		const dataDir = resolveDataDir();
		await mkdir(dataDir, { recursive: true }).catch(() => {});
		await appendFile(
			join(dataDir, "solicitudes.jsonl"),
			JSON.stringify({ ts: new Date().toISOString(), reference, name, email, data }) + "\n",
			"utf-8"
		).catch(() => {});

		const origJson = res.json.bind(res);
		res.json = ((payload: unknown) => {
			if (payload && typeof payload === "object" && (payload as { success?: boolean }).success === true) {
				return origJson({ ...(payload as Record<string, unknown>), reference });
			}
			return origJson(payload);
		}) as Response["json"];

		next();
	});

	// Endpoint /api/inventory (login + publicación de contenedores con respaldo automático)
	app.post("/api/inventory", express.json({ limit: "8mb" }), async (req: Request, res: Response) => {
		res.setHeader("Cache-Control", "no-store");
		res.setHeader("X-Robots-Tag", "noindex, nofollow");

		const body = (req.body ?? {}) as Record<string, unknown>;
		const auth = await verifyAdmin(req, String(body.password ?? ""));
		if (!auth.ok) {
			res.status(auth.code).json({ ok: false, error: auth.error });
			return;
		}

		const action = String(body.action ?? "");
		if (action === "login") {
			res.json({ ok: true });
			return;
		}
		if (action !== "publish") {
			res.status(400).json({ ok: false, error: "Acción desconocida." });
			return;
		}

		const manifest = body.manifest as { contenedor?: unknown; items?: unknown } | undefined;
		if (!manifest || !Array.isArray(manifest.items) || manifest.items.length > 20000) {
			res.status(400).json({ ok: false, error: "El inventario no tiene el formato esperado." });
			return;
		}

		const clean = [];
		for (const rawIt of manifest.items) {
			if (!rawIt || typeof rawIt !== "object") continue;
			const it = rawIt as Record<string, unknown>;
			const id = String(it.id ?? "").replace(/[^A-Za-z0-9\-_]/g, "").slice(0, 40);
			if (!id) continue;
			const catRaw = String(it.cat ?? "");
			const cat = ALLOWED_CATS.has(catRaw) ? catRaw : "componentes-motor";
			const detalles = Array.isArray(it.detalles)
				? it.detalles.slice(0, 12).map((d) => cleanLine(d, 80)).filter(Boolean)
				: [];
			const anioNum = Number(it.anio);
			clean.push({
				id,
				cat,
				tipo: cleanLine(it.tipo, 80),
				nombre: cleanLine(it.nombre, 120),
				marca: cleanLine(it.marca, 40),
				modelo: cleanLine(it.modelo, 60),
				anio: Number.isFinite(anioNum) && anioNum > 1900 ? Math.trunc(anioNum) : null,
				detalles,
				interchange: cleanLine(it.interchange, 30),
				grado: cleanLine(it.grado, 2),
				estado: it.estado === "vendido" ? "vendido" : "disponible",
				cantidad: Math.max(1, Math.trunc(Number(it.cantidad) || 1)),
				contenedor: cleanLine(it.contenedor, 80),
			});
		}

		const finalManifest = {
			version: 1,
			contenedor: cleanLine(manifest.contenedor, 120),
			updatedAt: new Date().toISOString(),
			items: clean,
		};

		try {
			const dataDir = resolveDataDir();
			await mkdir(dataDir, { recursive: true });
			const target = join(dataDir, "inventario.json");

			if (existsSync(target)) {
				const bkDir = join(dataDir, "respaldos");
				await mkdir(bkDir, { recursive: true });
				const stamp = new Date().toISOString().replace(/[:.]/g, "-");
				await copyFile(target, join(bkDir, `inventario-${stamp}.json`)).catch(() => {});
				const bks = (await readdir(bkDir)).filter((f) => f.startsWith("inventario-")).sort();
				while (bks.length > 10) {
					const old = bks.shift();
					if (old) await unlink(join(bkDir, old)).catch(() => {});
				}
			}

			const serialized = JSON.stringify(finalManifest);
			const tmp = `${target}.tmp`;
			await writeFile(tmp, serialized, "utf-8");
			await rename(tmp, target);

			// Si también existe public/data en el workspace actual (ej. editor de Airo), mantenerlo sincronizado
			const publicTarget = join(process.cwd(), "public", "data", "inventario.json");
			if (publicTarget !== target && existsSync(dirname(publicTarget))) {
				await writeFile(`${publicTarget}.tmp`, serialized, "utf-8")
					.then(() => rename(`${publicTarget}.tmp`, publicTarget))
					.catch(() => {});
			}

			const gh = await syncInventoryToGitHub(serialized, clean.length);
			res.json({
				ok: true,
				total: clean.length,
				updatedAt: finalManifest.updatedAt,
				syncedToGitHub: gh.synced,
				...(gh.error ? { syncNote: gh.error } : {}),
			});
		} catch {
			res.status(500).json({ ok: false, error: "No se pudo guardar inventario.json en el servidor." });
		}
	});

	// Endpoint /api/track (eventos anónimos + resumen para pestaña Demanda en /admin)
	app.post("/api/track", express.json({ limit: "32kb" }), async (req: Request, res: Response) => {
		res.setHeader("Cache-Control", "no-store");
		res.setHeader("X-Robots-Tag", "noindex, nofollow");

		const body = (req.body ?? {}) as Record<string, unknown>;
		const action = String(body.action ?? "event");
		const dataDir = resolveDataDir();

		if (action === "event") {
			const key = anonIpKey(req);
			const now = Date.now();
			const hits = (trackBuckets.get(key) || []).filter((t) => t > now - 10 * 60000);
			if (hits.length >= 90) {
				res.status(429).json({ ok: false });
				return;
			}
			hits.push(now);
			trackBuckets.set(key, hits);

			const ev = (typeof body.event === "object" && body.event !== null ? body.event : body) as Record<string, unknown>;
			const type = String(ev.type ?? "");
			if (!["search", "view", "whatsapp", "form"].includes(type)) {
				res.status(400).json({ ok: false });
				return;
			}

			const entry: Record<string, unknown> = { ts: new Date().toISOString(), type };
			if (type === "search") {
				let q = cleanLine(ev.q, 80);
				const cat = cleanLine(ev.cat, 40);
				const marca = cleanLine(ev.marca, 40);
				const modelo = cleanLine(ev.modelo, 60);
				const anio = cleanLine(ev.anio, 10);
				if (!q && !cat && !marca && !modelo && !anio) {
					res.json({ ok: true });
					return;
				}
				if (q.includes("@") || /\d{7,}/.test(q.replace(/[- ()]/g, ""))) {
					q = "[consulta redactada]";
				}
				Object.assign(entry, { q, cat, marca, modelo, anio, results: Math.max(0, Math.trunc(Number(ev.resultsCount) || 0)) });
			} else if (type === "view" || type === "whatsapp") {
				const id = String(ev.id ?? "").replace(/[^A-Za-z0-9\-_]/g, "").slice(0, 40);
				if (!id) {
					res.status(400).json({ ok: false });
					return;
				}
				Object.assign(entry, { id, partType: cleanLine(ev.partType, 80), cat: cleanLine(ev.cat, 40) });
			} else {
				Object.assign(entry, {
					partType: cleanLine(ev.partType, 80),
					marca: cleanLine(ev.marca, 40),
					modelo: cleanLine(ev.modelo, 60),
					anio: cleanLine(ev.anio, 10),
				});
			}

			try {
				await mkdir(dataDir, { recursive: true });
				const file = await rotateDemandaIfNeeded(dataDir);
				await appendFile(file, JSON.stringify(entry) + "\n", "utf-8");
			} catch {
				// ignore write failure silently for analytics
			}
			res.json({ ok: true });
			return;
		}

		if (action !== "stats") {
			res.status(400).json({ ok: false, error: "Acción inválida." });
			return;
		}

		const auth = await verifyAdmin(req, String(body.password ?? ""));
		if (!auth.ok) {
			res.status(auth.code).json({ ok: false, error: auth.error });
			return;
		}

		const days = Number(body.days ?? 30);
		const cutoff = days > 0 ? Date.now() - days * 86400000 : 0;

		const files: string[] = [];
		if (existsSync(dataDir)) {
			const names = (await readdir(dataDir)).filter((f) => /^demanda(-\d{4}-\d{2}.*)?\.jsonl$/.test(f)).sort();
			for (const n of names) files.push(join(dataDir, n));
		}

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

		for (const f of files) {
			const raw = await readFile(f, "utf-8").catch(() => "");
			for (const line of raw.split("\n")) {
				if (!line.trim()) continue;
				let r: Record<string, unknown>;
				try {
					r = JSON.parse(line);
				} catch {
					continue;
				}
				const ts = Date.parse(String(r.ts || ""));
				if (cutoff > 0 && (!ts || ts < cutoff)) continue;
				totals.events++;
				const t = String(r.type || "");
				if (t === "search") {
					totals.searches++;
					const cat = String(r.cat || "");
					const c = touchCat(cat);
					if (c) {
						c.searches++;
						c.total++;
					}
					const q = String(r.q || "");
					const marca = String(r.marca || "");
					const modelo = String(r.modelo || "");
					const anio = String(r.anio || "");
					const label = [q, marca, modelo, anio, !q && !marca ? cat : ""].filter(Boolean).join(" · ");
					if (!label) continue;
					const k = label.toLowerCase();
					const resCount = Number(r.results || 0);
					const prev = searchMap.get(k) || { label, count: 0, lastResults: resCount };
					prev.count++;
					prev.lastResults = resCount;
					searchMap.set(k, prev);
					if (resCount === 0) {
						totals.zeroSearches++;
						const z = zeroMap.get(k) || { label, q, marca, modelo, anio, cat, count: 0, lastSeen: String(r.ts || "") };
						z.count++;
						z.lastSeen = String(r.ts || "");
						zeroMap.set(k, z);
					}
				} else if (t === "view" || t === "whatsapp") {
					const isWa = t === "whatsapp";
					if (isWa) totals.whatsapp++;
					else totals.views++;
					const cat = String(r.cat || "");
					const c = touchCat(cat);
					if (c) {
						if (isWa) c.whatsapp++;
						else c.views++;
						c.total++;
					}
					const id = String(r.id || "");
					if (id) {
						const m = isWa ? waMap : viewMap;
						const prev = m.get(id) || { id, partType: String(r.partType || ""), cat, count: 0 };
						prev.count++;
						m.set(id, prev);
					}
				} else if (t === "form") {
					totals.forms++;
					const pt = String(r.partType || "");
					const marca = String(r.marca || "");
					const modelo = String(r.modelo || "");
					const anio = String(r.anio || "");
					if (pt) fTypes.set(pt, (fTypes.get(pt) || 0) + 1);
					if (marca) fBrands.set(marca, (fBrands.get(marca) || 0) + 1);
					const v = [marca, modelo].filter(Boolean).join(" ").trim();
					if (v) fVeh.set(v, (fVeh.get(v) || 0) + 1);
					if (anio) fYears.set(anio, (fYears.get(anio) || 0) + 1);
				}
			}
		}

		const topArr = <T extends { count: number }>(m: Map<string, T>, n = 25) =>
			[...m.values()].sort((a, b) => b.count - a.count).slice(0, n);
		const topKv = (m: Map<string, number>) =>
			[...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 15);

		res.json({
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
	});
}
