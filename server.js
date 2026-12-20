"use strict";
/* SkyPilot Server – Node ohne Framework, von vincent.code
   Konten mit Passwort (scrypt + Salt), Profil, Rangliste.
   Speicherung: Neon Postgres (DATABASE_URL, Tabelle skypilot_state JSONB)
   oder data.json als Fallback. */
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_FILE = process.env.DATA_FILE || path.join(ROOT, "data.json");

let state = { users: {}, sessions: {} };
let pgPool = null;
let saveTimer = null;

async function initStorage() {
  if (process.env.DATABASE_URL) {
    try {
      const { Pool } = require("pg");
      pgPool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
      await pgPool.query("CREATE TABLE IF NOT EXISTS skypilot_state (id INT PRIMARY KEY, data JSONB NOT NULL)");
      const r = await pgPool.query("SELECT data FROM skypilot_state WHERE id = 1");
      if (r.rows.length) state = Object.assign(state, r.rows[0].data);
      console.log("Dauerhafte Datenbank verbunden (Neon Postgres)");
      return;
    } catch (e) {
      console.error("Datenbank-Fehler, nutze data.json:", e.message);
      pgPool = null;
    }
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    state = Object.assign(state, JSON.parse(raw));
  } catch (e) { /* neue Datei */ }
  console.log("Speicherung: data.json");
}
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      if (pgPool) {
        await pgPool.query(
          "INSERT INTO skypilot_state (id, data) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET data = $1",
          [JSON.stringify(state)]
        );
      } else {
        const tmp = DATA_FILE + ".tmp";
        fs.writeFileSync(tmp, JSON.stringify(state));
        fs.renameSync(tmp, DATA_FILE);
      }
    } catch (e) { console.error("Speichern fehlgeschlagen:", e.message); }
  }, 150);
}

/* ---------- Passwörter: scrypt mit Salt, nie Klartext ---------- */
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}
function makeUser(name, password) {
  const salt = crypto.randomBytes(16).toString("hex");
  return {
    name, salt, hash: hashPassword(password, salt),
    coins: 0, stars: 0, completed: [], flights: 0, bestAlt: 0, xp: 0, points: 0,
    created: Date.now(),
  };
}
function checkPassword(user, password) {
  const a = Buffer.from(hashPassword(password, user.salt), "hex");
  const b = Buffer.from(user.hash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function publicProfile(u) {
  return {
    name: u.name, coins: u.coins, stars: u.stars,
    completed: u.completed, missions: u.completed.length,
    flights: u.flights, bestAlt: u.bestAlt, xp: u.xp || 0, points: u.points,
  };
}
function calcPoints(u) {
  return u.coins + u.stars * 10 + u.completed.length * 100 + u.flights * 5 + Math.floor(u.bestAlt / 10) + (u.xp || 0);
}
function authUser(req) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  const key = token && state.sessions[token];
  return key ? state.users[key] : null;
}

/* ---------- HTTP-Helfer ---------- */
function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > 65536) { reject(new Error("zu groß")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); } catch (e) { reject(e); } });
    req.on("error", reject);
  });
}
const MIME = { ".html":"text/html; charset=utf-8", ".css":"text/css", ".js":"text/javascript", ".json":"application/json", ".svg":"image/svg+xml", ".png":"image/png", ".jpg":"image/jpeg", ".md":"text/plain; charset=utf-8" };
const STATIC_OK = new Set(["index.html","style.css","app.js","manifest.json","sw.js","icon.svg","icon-192.png","icon-512.png"]);
function serveStatic(req, res, urlPath) {
  let file = urlPath === "/" ? "index.html" : decodeURIComponent(urlPath.slice(1));
  if (!STATIC_OK.has(file)) { res.writeHead(404); return res.end("Nicht gefunden"); }
  fs.readFile(path.join(ROOT, file), (err, data) => {
    if (err) { res.writeHead(404); return res.end("Nicht gefunden"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}
const num = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));

async function handleApi(req, res, urlPath) {
  if (req.method === "GET" && urlPath === "/api/rank") {
    const list = Object.values(state.users)
      .map(publicProfile)
      .sort((a, b) => b.points - a.points || b.coins - a.coins)
      .slice(0, 20);
    return sendJson(res, 200, { rank: list });
  }
  if (req.method === "GET" && urlPath === "/api/profile") {
    const u = authUser(req);
    if (!u) return sendJson(res, 401, { error: "Nicht angemeldet" });
    return sendJson(res, 200, { profile: publicProfile(u) });
  }
  if (req.method !== "POST") return sendJson(res, 404, { error: "Unbekannt" });
  let body;
  try { body = await readBody(req); } catch (e) { return sendJson(res, 400, { error: "Ungültige Daten" }); }

  if (urlPath === "/api/register" || urlPath === "/api/login") {
    const name = String(body.name || "").trim().slice(0, 24);
    const password = String(body.password || "");
    if (!/^[\wäöüÄÖÜß .\-]{3,24}$/.test(name)) return sendJson(res, 400, { error: "Name: 3–24 Zeichen, Buchstaben/Zahlen" });
    if (password.length < 4 || password.length > 100) return sendJson(res, 400, { error: "Passwort: mindestens 4 Zeichen" });
    const key = name.toLowerCase();
    if (urlPath === "/api/register") {
      if (state.users[key]) return sendJson(res, 409, { error: "Dieser Name ist schon vergeben" });
      state.users[key] = makeUser(name, password);
    } else {
      const u = state.users[key];
      if (!u || !checkPassword(u, password)) return sendJson(res, 401, { error: "Name oder Passwort falsch" });
    }
    const token = crypto.randomBytes(32).toString("hex");
    state.sessions[token] = key;
    persist();
    return sendJson(res, 200, { token, profile: publicProfile(state.users[key]) });
  }

  if (urlPath === "/api/score") {
    const u = authUser(req);
    if (!u) return sendJson(res, 401, { error: "Nicht angemeldet" });
    u.coins = Math.max(u.coins, num(body.coins, 10000000));
    u.stars = Math.max(u.stars, num(body.stars, 1000000));
    u.flights = Math.max(u.flights, num(body.flights, 1000000));
    u.bestAlt = Math.max(u.bestAlt, num(body.bestAlt, 100000));
    u.xp = Math.max(u.xp || 0, num(body.xp, 10000000));
    if (Array.isArray(body.completed)) {
      for (const id of body.completed.slice(0, 50)) {
        if (typeof id === "string" && id.length < 30 && !u.completed.includes(id)) u.completed.push(id);
      }
    }
    u.points = calcPoints(u);
    persist();
    return sendJson(res, 200, { profile: publicProfile(u) });
  }
  return sendJson(res, 404, { error: "Unbekannt" });
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  if (urlPath.startsWith("/api/")) {
    handleApi(req, res, urlPath).catch((e) => { console.error(e); sendJson(res, 500, { error: "Serverfehler" }); });
  } else {
    serveStatic(req, res, urlPath);
  }
});
initStorage().then(() => {
  server.listen(PORT, () => console.log("SkyPilot läuft auf Port " + PORT));
});
