"use strict";
/* SkyPilot – Flugspiel von vincent.code */
const $ = (id) => document.getElementById(id);
const canvas = $("game"), ctx = canvas.getContext("2d");
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener("resize", resize); resize();

/* ---------------- Daten ---------------- */
const PLANES = [
  { id:"klein", emoji:"🛩️", name:"Wolkenfloh 172", desc:"Leicht zu fliegen – perfekt für den ersten Start.", color:"#f8fafc", accent:"#ef4444", maxSpeed:230, accel:0.55, handling:1.0, takeoff:80, prop:true },
  { id:"sport", emoji:"✈️", name:"Falke Sport", desc:"Schnell und wendig für Ringe und Sterne.", color:"#fb923c", accent:"#1e3a8a", maxSpeed:380, accel:0.85, handling:1.4, takeoff:105, prop:true },
  { id:"doppel", emoji:"🛫", name:"Retro Doppeldecker", desc:"Klassiker mit zwei Flügeln, super Kurven.", color:"#facc15", accent:"#b91c1c", maxSpeed:270, accel:0.65, handling:1.55, takeoff:75, prop:true, biplane:true },
  { id:"wasser", emoji:"🦆", name:"Seeadler Wasser", desc:"Mit Schwimmern – landet sogar auf Wasser.", color:"#2dd4bf", accent:"#0f766e", maxSpeed:290, accel:0.7, handling:0.95, takeoff:90, prop:true, floats:true },
  { id:"jet", emoji:"🚀", name:"Blitzjet", desc:"Extrem schnell! Braucht eine lange Startbahn.", color:"#334155", accent:"#38bdf8", maxSpeed:760, accel:1.25, handling:0.8, takeoff:185, prop:false },
  { id:"turbo", emoji:"🛫", name:"TurboProp Albatros", desc:"Zwei Propeller, stark und gut für Reisen.", color:"#e0f2fe", accent:"#0369a1", maxSpeed:520, accel:0.95, handling:0.9, takeoff:125, prop:true, twin:true },
  { id:"airliner", emoji:"✈️", name:"SkyLiner 320", desc:"Großes Passagierflugzeug wie im echten Simulator.", color:"#f8fafc", accent:"#2563eb", maxSpeed:850, accel:0.9, handling:0.62, takeoff:205, prop:false, airliner:true },
];
const AIRPORTS = [
  { id:"berlin", name:"Berlin", code:"BER", x:76, y:31, map:"stadt" },
  { id:"hamburg", name:"Hamburg", code:"HAM", x:52, y:20, map:"insel" },
  { id:"koeln", name:"Köln", code:"CGN", x:27, y:48, map:"stadt" },
  { id:"frankfurt", name:"Frankfurt", code:"FRA", x:38, y:58, map:"stadt" },
  { id:"stuttgart", name:"Stuttgart", code:"STR", x:42, y:76, map:"berge" },
  { id:"muenchen", name:"München", code:"MUC", x:68, y:82, map:"berge" },
  { id:"insel", name:"Insel Sylt", code:"GWT", x:35, y:8, map:"insel" },
  { id:"berge", name:"Alpen", code:"ALP", x:58, y:94, map:"berge" },
];
const WEATHERS = [
  { id:"klar", emoji:"☀️", name:"Klar", wind:2, turb:0.04, vis:1, cloud:0.35, precip:0 },
  { id:"bewoelkt", emoji:"☁️", name:"Bewölkt", wind:6, turb:0.16, vis:0.82, cloud:1.25, precip:0 },
  { id:"regen", emoji:"🌧️", name:"Regen", wind:10, turb:0.34, vis:0.58, cloud:1.55, precip:1 },
  { id:"gewitter", emoji:"⛈️", name:"Gewitter", wind:17, turb:0.72, vis:0.45, cloud:1.9, precip:1.6 },
  { id:"schnee", emoji:"❄️", name:"Schnee", wind:8, turb:0.25, vis:0.52, cloud:1.35, precip:1 },
];
const DAYTIMES = [
  { id:"morgen", emoji:"🌅", name:"Morgen" }, { id:"tag", emoji:"☀️", name:"Tag" },
  { id:"abend", emoji:"🌇", name:"Abend" }, { id:"nacht", emoji:"🌙", name:"Nacht" },
];
const LICENSES = [
  { xp:0, name:"Flugschüler" }, { xp:250, name:"Privatpilot" }, { xp:700, name:"Instrumentenpilot" },
  { xp:1500, name:"Linienpilot" }, { xp:3000, name:"Kapitän" },
];
const MAPS = [
  { id:"insel", emoji:"🏝️", name:"Tropen-Insel", desc:"Palmen, Strand und blaues Meer.", skyTop:"#1d7fe0", skyBot:"#bfe9ff", ground:"#3fae5a", groundAlt:"#359551", water:"#1593c9", far:"#2e7d5b", object:"palm", sun:"#fff3b0" },
  { id:"berge", emoji:"🏔️", name:"Bergwelt", desc:"Hohe Gipfel und grüne Täler.", skyTop:"#2563eb", skyBot:"#dbeafe", ground:"#4c9a52", groundAlt:"#428a47", water:"#7dd3fc", far:"#64748b", object:"pine", sun:"#ffffff" },
  { id:"stadt", emoji:"🌆", name:"Stadt bei Sonnenuntergang", desc:"Häuser, Straßen und Abendlicht.", skyTop:"#7c3aed", skyBot:"#fdba74", ground:"#6b7280", groundAlt:"#5f6875", water:"#334155", far:"#4c1d95", object:"building", sun:"#ffdf8e" },
  { id:"wueste", emoji:"🏜️", name:"Wüste", desc:"Sand, Kakteen und heiße Sonne.", skyTop:"#0ea5e9", skyBot:"#fef3c7", ground:"#e7c46a", groundAlt:"#dcb657", water:"#fde68a", far:"#b45309", object:"cactus", sun:"#fff7cc" },
];
const MISSIONS = [
  { id:"frei", emoji:"🕊️", name:"Freier Flug", desc:"Flieg einfach los, ohne Ziel.", reward:0, target:0, unit:"" },
  { id:"start", emoji:"🛫", name:"Erster Start", desc:"Heb zum ersten Mal ab.", reward:50, target:1, unit:"Start" },
  { id:"ringe", emoji:"⭕", name:"Ring-Meister", desc:"Flieg durch 5 goldene Ringe.", reward:120, target:5, unit:"Ringe" },
  { id:"sterne", emoji:"⭐", name:"Sternensammler", desc:"Sammle 10 Sterne in der Luft.", reward:120, target:10, unit:"Sterne" },
  { id:"hoehe", emoji:"☁️", name:"Über den Wolken", desc:"Erreiche 600 m Höhe.", reward:100, target:600, unit:"m" },
  { id:"landung", emoji:"🛬", name:"Sanfte Landung", desc:"Lande sicher auf der Bahn (Fahrwerk unten!).", reward:150, target:1, unit:"Landung" },
  { id:"zeit", emoji:"⏱️", name:"Zeitflug", desc:"Bleib 90 Sekunden in der Luft.", reward:130, target:90, unit:"Sek." },
  { id:"tempo", emoji:"💨", name:"Turbo-Tempo", desc:"Erreiche 300 km/h (Sportflugzeug oder Jet).", reward:140, target:300, unit:"km/h" },
  { id:"strecke", emoji:"🗺️", name:"Große Reise", desc:"Flieg 5.000 m weit.", reward:160, target:5000, unit:"m" },
];

/* ---------------- Speicherstand ---------------- */
const SAVE_KEY = "skypilot-save-v1";
let save = { plane:"klein", map:"insel", mission:"start", coins:0, stars:0, completed:[], flights:0, bestAlt:0, xp:0, weather:"klar", daytime:"tag", from:"berlin", to:"muenchen" };
let auth = null; try { auth = JSON.parse(localStorage.getItem("skypilot-auth")); } catch(e) {}
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && typeof s === "object") save = Object.assign(save, s); } catch (e) {}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
const plane = () => PLANES.find(p => p.id === save.plane) || PLANES[0];
const map = () => MAPS.find(m => m.id === save.map) || MAPS[0];
const mission = () => MISSIONS.find(m => m.id === save.mission) || MISSIONS[0];
const weather = () => WEATHERS.find(w => w.id === save.weather) || WEATHERS[0];
const daytime = () => DAYTIMES.find(d => d.id === save.daytime) || DAYTIMES[1];
const airport = (id) => AIRPORTS.find(a => a.id === id) || AIRPORTS[0];
function routeKm() { const a=airport(save.from), b=airport(save.to); return Math.max(35, Math.round(Math.hypot(a.x-b.x,a.y-b.y)*11.5)); }
function routeMeters() { return routeKm()*18; }
function pilotLevel() { return Math.floor(Math.sqrt((save.xp||0)/90))+1; }
function license() { let l=LICENSES[0]; for (const x of LICENSES) if ((save.xp||0)>=x.xp) l=x; return l; }
function nextLicense() { return LICENSES.find(x => (save.xp||0)<x.xp) || null; }
function gainXP(n, why) {
  if (!n) return;
  const before = license().name;
  save.xp = (save.xp||0)+n; persist();
  if (license().name !== before) bigMessage(`🎓 Neue Lizenz!<br><span style="font-size:.52em">Du bist jetzt ${license().name}</span>`, 3600);
  else if (why) toast(`+${n} XP · ${why}`, 1900);
}

/* ---------------- Menü aufbauen ---------------- */
function statBar(label, v) {
  return `<div class="stat-line"><span>${label}</span><span class="bar"><i style="width:${Math.round(v*100)}%"></i></span></div>`;
}
function buildMenu() {
  $("plane-list").innerHTML = PLANES.map(p => `
    <button class="select-card ${p.id===save.plane?"selected":""}" data-plane="${p.id}">
      <span class="emoji">${p.emoji}</span><span class="name">${p.name}</span>
      <span class="desc">${p.desc}</span>
      ${statBar("Tempo", p.maxSpeed/760)}${statBar("Wendig", p.handling/1.6)}
    </button>`).join("");
  $("map-list").innerHTML = MAPS.map(m => `
    <button class="select-card ${m.id===save.map?"selected":""}" data-map="${m.id}">
      <span class="emoji">${m.emoji}</span><span class="name">${m.name}</span>
      <span class="desc">${m.desc}</span>
    </button>`).join("");
  $("mission-list").innerHTML = MISSIONS.map(m => `
    <button class="select-card mission-card ${m.id===save.mission?"selected":""} ${save.completed.includes(m.id)?"completed":""}" data-mission="${m.id}">
      <span class="name">${m.emoji} ${m.name}</span>
      <span class="desc">${m.desc}</span>
      ${m.reward ? `<span class="reward">Belohnung: 🪙 ${m.reward} + ⭐</span>` : `<span class="reward">Ohne Belohnung</span>`}
    </button>`).join("");
  document.querySelectorAll("[data-plane]").forEach(b => b.onclick = () => { save.plane = b.dataset.plane; persist(); buildMenu(); });
  document.querySelectorAll("[data-map]").forEach(b => b.onclick = () => { save.map = b.dataset.map; persist(); buildMenu(); resetFlight(true); });
  document.querySelectorAll("[data-mission]").forEach(b => b.onclick = () => { save.mission = b.dataset.mission; persist(); buildMenu(); });
  const done = MISSIONS.filter(m => m.reward && save.completed.includes(m.id)).length;
  const total = MISSIONS.filter(m => m.reward).length;
  $("menu-stats").textContent = `⭐ ${save.stars}  ·  🪙 ${save.coins}  ·  🎯 ${done}/${total}`;
  const cp = plane();
  $("showcase-info").innerHTML = `<div class="sc-name">${cp.emoji} ${cp.name}</div><div class="sc-desc">${cp.desc}</div>` +
    statBar("Tempo", cp.maxSpeed/760) + statBar("Wendigkeit", cp.handling/1.6);
  $("hud-stars").textContent = `⭐ ${save.stars}   🪙 ${save.coins}`;
  buildWorldMap(); buildSettings(); buildCareer();
  $("menu-stats").textContent += `  ·  🎓 Lv.${pilotLevel()} ${license().name}`;
}
let planMode = "from";
function buildWorldMap() {
  const el = $("world-map"); if (!el) return;
  const a = airport(save.from), b = airport(save.to);
  const midx=(a.x+b.x)/2, midy=Math.min(a.y,b.y)-13;
  el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M ${a.x} ${a.y} Q ${midx} ${midy} ${b.x} ${b.y}" fill="none" stroke="#ffd23f" stroke-width="1.5" stroke-dasharray="3 2"/><circle cx="${a.x}" cy="${a.y}" r="2.4" fill="#4ade80"/><circle cx="${b.x}" cy="${b.y}" r="2.4" fill="#fbbf24"/></svg>` +
    AIRPORTS.map(ap => `<button class="airport-dot ${ap.id===save.from?"from":""} ${ap.id===save.to?"to":""}" data-airport="${ap.id}" style="left:${ap.x}%;top:${ap.y}%"><i></i><span>${ap.name} ${ap.code}</span></button>`).join("");
  el.querySelectorAll("[data-airport]").forEach(btn => btn.onclick = () => {
    const id = btn.dataset.airport;
    if (planMode === "from") { if (id === save.to) save.to = save.from; save.from = id; planMode = "to"; }
    else { if (id === save.from) save.from = save.to; save.to = id; }
    save.map = airport(save.from).map; persist(); buildMenu(); resetFlight(true);
  });
  $("plan-from").classList.toggle("active", planMode === "from");
  $("plan-to").classList.toggle("active", planMode === "to");
  const mins = Math.max(4, Math.round(routeKm() / Math.max(120, plane().maxSpeed) * 60));
  $("flight-plan").innerHTML = `<b>Flugplan:</b> 🛫 ${a.name} (${a.code}) → 🛬 ${b.name} (${b.code})<br>` +
    `📏 ${routeKm()} km · ⏱️ ca. ${mins} Min. · 🛩️ ${plane().name}<br>${weather().emoji} ${weather().name} · ${daytime().emoji} ${daytime().name} · 🗺️ ${map().name}`;
}
function buildSettings() {
  $("weather-list").innerHTML = WEATHERS.map(w => `<button class="chip ${w.id===save.weather?"selected":""}" data-weather="${w.id}">${w.emoji} ${w.name}</button>`).join("");
  $("time-list").innerHTML = DAYTIMES.map(d => `<button class="chip ${d.id===save.daytime?"selected":""}" data-daytime="${d.id}">${d.emoji} ${d.name}</button>`).join("");
  document.querySelectorAll("[data-weather]").forEach(b => b.onclick = () => { save.weather=b.dataset.weather; persist(); buildMenu(); });
  document.querySelectorAll("[data-daytime]").forEach(b => b.onclick = () => { save.daytime=b.dataset.daytime; persist(); buildMenu(); });
}
function buildCareer() {
  const lic = license(), nxt = nextLicense();
  const pct = nxt ? Math.min(100, Math.max(0, ((save.xp||0)-lic.xp)/(nxt.xp-lic.xp)*100)) : 100;
  $("career-box").innerHTML = `<div class="career-level">🎓 Level ${pilotLevel()} · ${lic.name}</div>` +
    `<div>${save.xp||0} XP${nxt ? ` · noch ${nxt.xp-(save.xp||0)} XP bis ${nxt.name}` : " · höchste Lizenz erreicht!"}</div>` +
    `<div class="xp-bar"><i style="width:${pct}%"></i></div>` +
    `<div class="license-row">${LICENSES.map(l => `<span class="license ${(save.xp||0)>=l.xp?"earned":""}">${(save.xp||0)>=l.xp?"✅":"🔒"} ${l.name}</span>`).join("")}</div>`;
}

/* Menü-Navigation wie Flugsim-App */
document.querySelectorAll(".nav-btn").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".nav-btn").forEach(x => x.classList.toggle("active", x === b));
  document.querySelectorAll(".menu-card .panel").forEach(pn =>
    pn.classList.toggle("hidden", pn.dataset.panel !== b.dataset.panel));
}));
function stepPlane(dir) {
  const i = PLANES.findIndex(p => p.id === save.plane);
  save.plane = PLANES[(i + dir + PLANES.length) % PLANES.length].id;
  persist(); buildMenu();
}
$("plan-from").addEventListener("click", () => { planMode="from"; buildWorldMap(); });
$("plan-to").addEventListener("click", () => { planMode="to"; buildWorldMap(); });
$("plane-prev").addEventListener("click", () => stepPlane(-1));
$("plane-next").addEventListener("click", () => stepPlane(1));

/* ---------------- Spielzustand ---------------- */
let flying = false, paused = false;
let S = null;
let objects = [], nextSpawnZ = 0, clouds = [];
for (let i = 0; i < 26; i++) clouds.push({ x: Math.random()*2-1, y: Math.random()*0.32, s: 0.5+Math.random(), z: Math.random()*3000 });

function resetFlight(demo) {
  S = {
    x:0, alt: demo ? 55 : 0, speed: demo ? 150 : 0, throttle: demo ? 0.55 : 0,
    engine: !!demo, gear: !demo, pitch:0, roll:0, vy:0,
    distance:0, airborne: !!demo, wasAirborne:false, landed:false, crashed:false,
    flightTime:0, airTime:0, rings:0, starsGot:0, maxAlt: demo?55:0, maxSpeed:0,
    missionDone:false, camera: demo ? 0 : 2, flaps:false, shake:0, gearCycled:false, tookOff:false,
    lights:true, doors:false, belts:false, yokePitch:0, yokeRoll:0, heading:0,
    flapStage:0, trim:0, wind:0, gust:0, stall:false, landingRating:"",
    ap:false, apHdg:false, apAlt:false, apVs:false, targetHdg:0, targetAlt:600, targetVs:0,
    atcStage:0, routeDone:false, contrail:[], precip: [],
  };
  objects = []; nextSpawnZ = 350;
  spawnAhead();
  updateChecklist(); updateMissionBox();
}
function spawnAhead() {
  while (nextSpawnZ < S.distance + 3200) {
    const z = nextSpawnZ;
    // Landschafts-Objekte links und rechts
    for (const side of [-1, 1]) {
      const density = map().id === "stadt" ? 3 : 1;
      for (let k=0;k<density;k++) if (Math.random() < 0.92)
        objects.push({ type:"scenery", z: z + Math.random()*120, x: side*(38 + Math.random()*(map().id==="stadt"?150:105)), seed: Math.random(), taken:false });
      if (Math.random() < 0.55) objects.push({ type:"car", z: z + Math.random()*100, x: side*88 + (Math.random()*4-2), seed: Math.random(), taken:false, dir: side });
    }
    if (z > 300 && z % 4500 < 130) {
      objects.push({ type:"tower", z: z + 60, x: 58, seed: Math.random(), taken:false });
      objects.push({ type:"hangar", z: z + 320, x: -62, seed: Math.random(), taken:false });
      objects.push({ type:"terminal", z: z + 700, x: 74, seed: Math.random(), taken:false });
    }
    // Ringe und Sterne abwechselnd in der Luft
    const n = Math.round(z / 260);
    if (z > 500 && z % 260 < 130) {
      objects.push({ type: n % 2 ? "ring" : "star", z, x: (Math.random()*2-1)*30, y: 35 + Math.random()*140, seed: Math.random(), taken:false });
    }
    nextSpawnZ += 130;
  }
  objects = objects.filter(o => o.z > S.distance - 120);
}

/* ---------------- Meldungen ---------------- */
let toastTimer = 0, bigTimer = 0;
function toast(msg, ms) {
  const t = $("toast"); t.textContent = msg; t.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add("hidden"), ms || 2600);
}
function bigMessage(html, ms) {
  const b = $("big-message"); b.innerHTML = html; b.classList.remove("hidden");
  clearTimeout(bigTimer); bigTimer = setTimeout(() => b.classList.add("hidden"), ms || 3200);
}

let atcTimer=0;
function atc(msg, ms) {
  const box=$("atc-box"); if(!box) return;
  $("atc-text").textContent = msg; box.classList.remove("hidden");
  clearTimeout(atcTimer); atcTimer=setTimeout(()=>box.classList.add("hidden"), ms||5200);
}
/* ---------------- Eingaben ---------------- */
const keys = {};
function toggleEngine() {
  if (!flying || paused) return;
  S.engine = !S.engine;
  toast(S.engine ? "🟢 Motor läuft! Jetzt Throttle geben (Fn+↑ / Schieber)" : "🔴 Motor aus");
  updateChecklist();
}
function toggleGear() {
  if (!flying || paused) return;
  if (!S.airborne && S.gear) { toast("⚠️ Am Boden geht das Fahrwerk nicht rein!"); return; }
  S.gear = !S.gear;
  if (!S.gear) S.gearCycled = true;
  toast(S.gear ? "🛬 Fahrwerk unten – bereit zur Landung" : "✈️ Fahrwerk eingefahren");
  updateChecklist();
}
function toggleFlaps(dir) {
  if (!flying || paused) return;
  S.flapStage = Math.max(0, Math.min(3, (S.flapStage||0) + (dir || 1)));
  if ((dir || 1) > 0 && S.flapStage === 3 && S.flaps) S.flapStage = 0;
  S.flaps = S.flapStage > 0;
  toast(S.flapStage ? `🪽 Klappen Stufe ${S.flapStage}/3` : "🪽 Klappen eingefahren");
}
function toggleAutopilot() {
  if (!flying || paused) return;
  S.ap = !S.ap;
  if (S.ap) { S.apHdg = true; S.apAlt = true; S.targetHdg = Math.round(S.heading); S.targetAlt = Math.max(250, Math.round(S.alt/50)*50 || 600); }
  toast(S.ap ? "🤖 Autopilot AN (HDG + ALT)" : "🤖 Autopilot AUS – du steuerst");
  atc(S.ap ? "Tower: Autopilot bestätigt. Kurs und Höhe halten." : "Tower: Manuelle Steuerung bestätigt.");
}
function toggleLights() { if (!flying || paused) return; S.lights = !S.lights; toast(S.lights ? "💡 Lichter an" : "💡 Lichter aus"); }
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (["arrowup","arrowdown","arrowleft","arrowright"," ","pageup","pagedown"].includes(k)) e.preventDefault();
  keys[k] = true;
  if (e.repeat) return;
  if (k === "e") toggleEngine();
  if (k === "g") toggleGear();
  if (k === "c") cycleCamera();
  if ((k === "escape" || k === " ") && flying) setPaused(!paused);
  if (k === "f") toggleFlaps(e.shiftKey ? -1 : 1);
  if (k === "a" && !e.ctrlKey && !e.metaKey && flying) toggleAutopilot();
  if (k === "1" && flying) { S.trim=Math.max(-1,S.trim-0.1); toast("Trimmung "+Math.round(S.trim*100)+"%",900); }
  if (k === "2" && flying) { S.trim=Math.min(1,S.trim+0.1); toast("Trimmung "+Math.round(S.trim*100)+"%",900); }
  if (k === "l") toggleLights();
  if (k === "enter" && !flying) startFlight();
});
window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
function cycleCamera() {
  if (!flying) return;
  S.camera = S.camera === 2 ? 0 : S.camera === 0 ? 1 : 2;
  toast({2:"📷 Kamera: Cockpit",0:"📷 Kamera: Hinter dem Flugzeug",1:"📷 Kamera: Weit weg"}[S.camera], 1500);
}
document.querySelectorAll(".touch-btn[data-key]").forEach(btn => {
  const key = btn.dataset.key;
  const on = (e) => { e.preventDefault(); keys[key] = true; btn.classList.add("active"); };
  const off = (e) => { e.preventDefault(); keys[key] = false; btn.classList.remove("active"); };
  btn.addEventListener("pointerdown", on);
  btn.addEventListener("pointerup", off);
  btn.addEventListener("pointerleave", off);
  btn.addEventListener("pointercancel", off);
  btn.addEventListener("contextmenu", e => e.preventDefault());
});
/* ---- Cockpit-Bedienelemente (alle echt anklickbar) ---- */
$("btn-engine").addEventListener("click", toggleEngine);
$("btn-gear").addEventListener("click", toggleGear);
$("btn-flaps").addEventListener("click", toggleFlaps);
$("sw-lights").addEventListener("click", toggleLights);
$("sw-doors").addEventListener("click", () => { if (flying && !paused) { S.doors = !S.doors; toast(S.doors ? "🚪 Türen geschlossen" : "🚪 Türen offen"); updateChecklist(); } });
$("sw-belts").addEventListener("click", () => { if (flying && !paused) { S.belts = !S.belts; toast(S.belts ? "💺 Gurte angelegt" : "💺 Gurte offen"); updateChecklist(); } });
const brakeBtn = $("btn-brake");
brakeBtn.addEventListener("pointerdown", e => { e.preventDefault(); keys["brake"] = true; brakeBtn.classList.add("held"); });
["pointerup","pointerleave","pointercancel"].forEach(ev =>
  brakeBtn.addEventListener(ev, () => { keys["brake"] = false; brakeBtn.classList.remove("held"); }));
/* Throttle-Schieber ziehen/klicken */
(function () {
  const track = $("throttle-track"); let dragging = false;
  const setFromEvent = (e) => {
    if (!flying || paused) return;
    const r = track.getBoundingClientRect();
    S.throttle = Math.max(0, Math.min(1, (e.clientX - r.left - 14) / (r.width - 28)));
  };
  track.addEventListener("pointerdown", e => { dragging = true; track.setPointerCapture(e.pointerId); setFromEvent(e); });
  track.addEventListener("pointermove", e => { if (dragging) setFromEvent(e); });
  ["pointerup","pointercancel"].forEach(ev => track.addEventListener(ev, () => dragging = false));
})();
/* Steuerhorn ziehen: links/rechts = rollen, runter ziehen = Nase hoch, hoch schieben = Nase runter */
(function () {
  const wrap = $("yoke-wrap"); let dragging = false;
  const setFromEvent = (e) => {
    if (!flying || paused) return;
    const r = wrap.getBoundingClientRect();
    S.yokeRoll = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.4));
    S.yokePitch = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2.4));
  };
  wrap.addEventListener("pointerdown", e => { dragging = true; wrap.setPointerCapture(e.pointerId); setFromEvent(e); });
  wrap.addEventListener("pointermove", e => { if (dragging) setFromEvent(e); });
  ["pointerup","pointercancel"].forEach(ev => wrap.addEventListener(ev, () => { dragging = false; S.yokePitch = 0; S.yokeRoll = 0; }));
})();
/* Joystick unten links: ziehen = rollen + Nase hoch/runter */
(function () {
  const joy = $("joystick"), knob = $("joystick-knob"); let dragging = false;
  const setFromEvent = (e) => {
    if (!flying || paused) return;
    const r = joy.getBoundingClientRect();
    const dx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.3));
    const dy = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2.3));
    S.yokeRoll = dx; S.yokePitch = dy;
    knob.style.transform = `translate(calc(-50% + ${dx * r.width * 0.27}px), calc(-50% + ${dy * r.height * 0.27}px))`;
  };
  const reset = () => { dragging = false; if (S) { S.yokePitch = 0; S.yokeRoll = 0; } knob.style.transform = "translate(-50%,-50%)"; };
  joy.addEventListener("pointerdown", e => { dragging = true; joy.setPointerCapture(e.pointerId); setFromEvent(e); });
  joy.addEventListener("pointermove", e => { if (dragging) setFromEvent(e); });
  ["pointerup","pointercancel"].forEach(ev => joy.addEventListener(ev, reset));
})();
/* Vertikaler Throttle-Schieber rechts */
(function () {
  const track = $("vthrottle-track"); let dragging = false;
  const setFromEvent = (e) => {
    if (!flying || paused) return;
    const r = track.getBoundingClientRect();
    S.throttle = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
  };
  track.addEventListener("pointerdown", e => { dragging = true; track.setPointerCapture(e.pointerId); setFromEvent(e); });
  track.addEventListener("pointermove", e => { if (dragging) setFromEvent(e); });
  ["pointerup","pointercancel"].forEach(ev => track.addEventListener(ev, () => dragging = false));
})();
$("btn-gear2").addEventListener("click", toggleGear);
$("btn-flaps2").addEventListener("click", toggleFlaps);
$("btn-camera2").addEventListener("click", cycleCamera);
$("btn-ap").addEventListener("click", toggleAutopilot);
$("btn-ap2").addEventListener("click", toggleAutopilot);
$("btn-hdg").addEventListener("click", () => { if(flying){ S.ap=true; S.apHdg=!S.apHdg; S.targetHdg=Math.round(S.heading); }});
$("btn-alt").addEventListener("click", () => { if(flying){ S.ap=true; S.apAlt=!S.apAlt; S.targetAlt=Math.max(250,Math.round(S.alt/50)*50||600); }});
$("btn-vs").addEventListener("click", () => { if(flying){ S.ap=true; S.apVs=!S.apVs; S.targetVs=S.apVs?0:S.targetVs; }});
$("trim-up").addEventListener("click", () => { if(flying) S.trim=Math.min(1,S.trim+0.1); });
$("trim-down").addEventListener("click", () => { if(flying) S.trim=Math.max(-1,S.trim-0.1); });
const brakeBtn2 = $("btn-brake2");
brakeBtn2.addEventListener("pointerdown", e => { e.preventDefault(); keys["brake"] = true; brakeBtn2.classList.add("held"); });
["pointerup","pointerleave","pointercancel"].forEach(ev =>
  brakeBtn2.addEventListener(ev, () => { keys["brake"] = false; brakeBtn2.classList.remove("held"); }));
function input(name) {
  switch (name) {
    case "up": return keys["arrowdown"] || keys["w"] || keys["up"]; // Google Earth Pro: Pfeil runter = Nase hoch
    case "down": return keys["arrowup"] || keys["s"] || keys["down"]; // Google Earth Pro: Pfeil hoch = Nase runter
    case "left": return keys["arrowleft"] || keys["left"];
    case "right": return keys["arrowright"] || keys["d"] || keys["right"];
    case "throttleUp": return keys["pageup"] || keys["+"] || keys["throttleup"]; // Fn+Pfeil hoch = Page Up
    case "throttleDown": return keys["pagedown"] || keys["-"] || keys["throttledown"]; // Fn+Pfeil runter = Page Down
    case "brake": return keys[","] || keys["."] || keys["brake"];
  }
  return false;
}

/* ---------------- Checkliste & Mission ---------------- */
function setCheck(id, done) {
  const el = $(id);
  el.classList.toggle("done", !!done);
  el.textContent = (done ? "✅ " : "⬜ ") + el.textContent.slice(2);
}
function updateChecklist() {
  if (!S) return;
  setCheck("check-doors", S.doors);
  setCheck("check-belts", S.belts);
  setCheck("check-engine", S.engine);
  setCheck("check-throttle", S.throttle > 0.45);
  setCheck("check-takeoff", S.tookOff);
  setCheck("check-gear", S.gearCycled);
}
function missionProgress() {
  const m = mission();
  switch (m.id) {
    case "start": return [S.tookOff ? 1 : 0, m.target, S.tookOff ? "Abgehoben!" : "Türen+Gurte, Motor an (E), Voll-Throttle, dann Pfeil ↓"];
    case "ringe": return [S.rings, m.target, `${S.rings} von ${m.target} Ringen`];
    case "sterne": return [S.starsGot, m.target, `${S.starsGot} von ${m.target} Sternen`];
    case "hoehe": return [Math.floor(S.maxAlt), m.target, `Höchste Höhe: ${Math.floor(S.maxAlt)} m`];
    case "landung": return [S.landed ? 1 : 0, m.target, S.landed ? "Sicher gelandet!" : "Erst abheben, dann sanft landen"];
    case "zeit": return [Math.floor(S.airTime), m.target, `${Math.floor(S.airTime)} von ${m.target} Sek. in der Luft`];
    case "tempo": return [Math.floor(S.maxSpeed), m.target, `Top-Tempo: ${Math.floor(S.maxSpeed)} km/h`];
    case "strecke": return [Math.floor(S.distance), m.target, `${Math.floor(S.distance).toLocaleString("de-DE")} von 5.000 m`];
    default: return [0, 0, "Viel Spaß beim Fliegen! Ringe ⭕ und Sterne ⭐ geben Punkte."];
  }
}
function updateMissionBox() {
  if (!S) return;
  const m = mission();
  const [cur, target, label] = missionProgress();
  $("mission-title").textContent = `${m.emoji} ${m.name}` + (save.completed.includes(m.id) && m.reward ? " ✅" : "");
  $("mission-progress").textContent = label;
  $("mission-fill").style.width = target ? Math.min(100, cur / target * 100) + "%" : "0%";
}
function checkMission() {
  const m = mission();
  if (!m.reward || S.missionDone) return;
  const [cur, target] = missionProgress();
  if (cur >= target) {
    S.missionDone = true;
    const firstTime = !save.completed.includes(m.id);
    if (firstTime) {
      save.completed.push(m.id);
      save.coins += m.reward;
      save.stars += 3; gainXP(120 + m.reward, m.name);
    } else {
      save.coins += Math.round(m.reward / 4);
      save.stars += 1; gainXP(45, m.name);
    }
    persist(); buildMenu(); syncScore();
    bigMessage(`🎉 Mission geschafft!<br><span style="font-size:.55em">${m.emoji} ${m.name} · +🪙 ${firstTime ? m.reward : Math.round(m.reward/4)} · +⭐ ${firstTime ? 3 : 1}</span>`);
    launchConfetti();
  }
  updateMissionBox();
}

/* ---------------- Physik ---------------- */
function update(dt) {
  const p = plane(), wx = weather();
  S.flightTime += dt;
  S.wind = wx.wind * Math.sin(S.flightTime*0.35) + wx.wind*0.45;
  S.gust = Math.sin(S.flightTime*2.7)*wx.turb + Math.sin(S.flightTime*6.1)*wx.turb*0.45;
  // ATC-Ablauf
  if (S.atcStage===0 && S.engine) { S.atcStage=1; atc(`Tower ${airport(save.from).name}: ${plane().name}, Rollen zur Bahn 27 erlaubt.`); }
  if (S.atcStage===1 && S.throttle>0.75 && !S.airborne) { S.atcStage=2; atc(`Tower: Start freigegeben! Wind ${Math.round(Math.abs(S.wind))} km/h. Guten Flug nach ${airport(save.to).name}.`); }
  if (S.atcStage===2 && S.airborne && S.alt>180) { S.atcStage=3; atc(`Radar: Kontakt. Steigen auf ${S.targetAlt} m, Kurs Richtung ${airport(save.to).name}.`); }
  if (S.atcStage===3 && S.distance>routeMeters()*0.72) { S.atcStage=4; atc(`Tower ${airport(save.to).name}: Sinkflug erlaubt. Bahn 27, PAPI-Lichter beachten.`); }
  if (!S.routeDone && S.distance>=routeMeters()) { S.routeDone=true; gainXP(180,"Route geschafft"); save.coins+=150; persist(); bigMessage(`🛬 Ziel erreicht!<br><span style="font-size:.5em">${airport(save.from).name} → ${airport(save.to).name} · +🪙150</span>`); atc(`Tower ${airport(save.to).name}: Willkommen! Landung auf Bahn 27 freigegeben.`); }
  // Throttle
  if (input("throttleUp")) S.throttle = Math.min(1, S.throttle + dt * 0.55);
  if (input("throttleDown")) S.throttle = Math.max(0, S.throttle - dt * 0.55);
  if (!S.engine && S.throttle > 0 && S.speed < 1) { /* Throttle ohne Motor bringt nichts */ }
  // Tempo
  // In der Luft gleitet das Flugzeug weiter (wird nie komplett langsam)
  const target = Math.max(S.engine ? S.throttle * p.maxSpeed : 0, S.airborne ? p.takeoff * 0.85 : 0);
  const dragTarget = Math.max(0, target - S.flapStage*16 - (S.gear&&S.airborne?10:0));
  const rate = (dragTarget > S.speed ? 42 * p.accel + 18 : 30) ;
  S.speed += Math.max(-rate * dt, Math.min(rate * dt, dragTarget - S.speed));
  if (input("brake") && !S.airborne) S.speed = Math.max(0, S.speed - 75 * dt);
  if (!S.airborne && Math.abs(S.x) > 26) S.speed = Math.max(0, S.speed - 14 * dt); // Gras bremst
  S.speed = Math.max(0, S.speed);
  S.maxSpeed = Math.max(S.maxSpeed, S.speed);
  // Steuern
  let pitchIn = Math.max(-1, Math.min(1, (input("up") ? 1 : 0) - (input("down") ? 1 : 0) + (S.yokePitch || 0) + S.trim*0.55));
  let rollIn = Math.max(-1, Math.min(1, (input("right") ? 1 : 0) - (input("left") ? 1 : 0) + (S.yokeRoll || 0)));
  if (S.ap && S.airborne) {
    if (S.apHdg) { let dh=((S.targetHdg-S.heading+540)%360)-180; rollIn=Math.max(-0.65,Math.min(0.65,dh/55)); }
    if (S.apAlt) pitchIn=Math.max(-0.7,Math.min(0.7,(S.targetAlt-S.alt)/260));
    else if (S.apVs) pitchIn=Math.max(-0.6,Math.min(0.6,(S.targetVs-S.vy)/18));
    if (S.throttle<0.45) S.throttle=Math.min(0.72,S.throttle+dt*0.25);
  }
  if (S.airborne) { pitchIn += S.gust*0.22; rollIn += S.gust*0.30; S.shake=Math.max(S.shake, Math.abs(S.gust)*0.22); }
  S.pitch += (pitchIn - S.pitch) * Math.min(1, dt * 5);
  S.roll += (rollIn - S.roll) * Math.min(1, dt * 5);
  const steerPower = p.handling * (S.airborne ? 26 + S.speed * 0.10 : Math.min(S.speed * 0.35, 16));
  S.x += (S.roll * steerPower + (S.airborne ? S.wind*0.55 : S.wind*0.08)) * dt;
  if (S.airborne) S.heading = (S.heading + S.roll * 22 * dt + 360) % 360;
  S.x = Math.max(-95, Math.min(95, S.x));
  // Höhe
  const lift = S.speed - p.takeoff;
  if (!S.airborne) {
    S.vy = 0; S.alt = 0;
    if (S.engine && lift > 0 && S.pitch > 0.25) {
      S.airborne = true; S.wasAirborne = true; S.tookOff = true; S.landed = false;
      S.vy = 4 + lift * 0.05;
      toast("🛫 Abgehoben! Fahrwerk mit G einfahren");
      updateChecklist();
    }
  } else {
    S.airTime += dt;
    let vy = S.pitch * (8 + Math.max(0, lift) * 0.10);
    vy += S.flapStage * 1.35 - S.flapStage*S.flapStage*0.18; // Klappen: Auftrieb + Widerstand
    const stallSpeed = p.takeoff * (1 - S.flapStage*0.09);
    S.stall = S.speed < stallSpeed && S.alt > 8;
    if (S.stall) { vy -= 7 + (stallSpeed-S.speed)*0.18; S.shake=Math.max(S.shake,0.45); }
    if (lift < (S.flaps ? -28 : 0)) vy += (lift + (S.flaps ? 28 : 0)) * 0.22;
    if (!S.gear) vy += 1.2;
    vy += S.gust*3.2;
    S.vy += (vy - S.vy) * Math.min(1, dt * 3.5);
    S.vy = Math.max(-32, Math.min(34, S.vy));
    S.alt += S.vy * dt;
    S.maxAlt = Math.max(S.maxAlt, S.alt);
    if (S.alt > (save.bestAlt || 0)) { save.bestAlt = Math.floor(S.alt); }
    if (S.alt <= 0) { S.alt = 0; touchDown(); }
  }
  // Strecke & Objekte
  const prevDist = S.distance;
  S.distance += (S.speed / 3.6) * dt;
  spawnAhead();
  for (const o of objects) {
    if (o.taken || o.type === "scenery") continue;
    if (prevDist < o.z && S.distance >= o.z) {
      const dx = Math.abs(o.x - S.x), dy = Math.abs(o.y - S.alt);
      if (S.airborne && dx < 24 && dy < 30) {
        o.taken = true;
        if (o.type === "ring") { S.rings++; save.coins += 5; toast(`⭕ Ring! (${S.rings}) +🪙5`, 1600); }
        else { S.starsGot++; save.stars += 1; gainXP(45, m.name); save.coins += 3; toast(`⭐ Stern! (${S.starsGot}) +🪙3`, 1600); }
        persist(); $("hud-stars").textContent = `⭐ ${save.stars}   🪙 ${save.coins}`;
      }
    }
  }
  if (S.airborne && S.alt>260 && S.speed>180) {
    S.contrail.push({x:S.x,z:S.distance,y:S.alt,life:1});
    if (S.contrail.length>90) S.contrail.shift();
  }
  for (const c of S.contrail) c.life-=dt*0.10;
  S.contrail=S.contrail.filter(c=>c.life>0);
  S.shake = Math.max(0, S.shake - dt * 2);
  if (S.stall) toast("⚠️ STALL! Nase runter (Pfeil ↑) und mehr Throttle!", 900);
  updateHUD(); updateChecklist(); checkMission();
}
function touchDown() {
  const p = plane();
  const onRunway = Math.abs(S.x) < 26;
  const sink = Math.abs(S.vy);
  const center = Math.max(0, 1-Math.abs(S.x)/26);
  const rating = Math.max(0, Math.min(100, Math.round(100 - Math.max(0,sink-4)*5 - (1-center)*28 - Math.max(0,S.speed-p.takeoff*1.55)*0.12)));
  S.landingRating = rating>=90?"Butterweich 🧈":rating>=75?"Sehr gut ⭐":rating>=55?"Okay 👍":"Hart 💥";
  const gentle = S.vy > -17;
  const slowEnough = S.speed < p.takeoff * 2.4;
  S.airborne = false; S.vy = 0;
  if (!S.gear && !p.floats) {
    S.crashed = true; S.shake = 1; S.engine = false; S.throttle = 0;
    bigMessage("💥 Bauchlandung!<br><span style='font-size:.5em'>Fahrwerk war oben. Mit ☰ neu starten.</span>");
    S.speed = Math.min(S.speed, 30);
    return;
  }
  if (!gentle || !slowEnough) {
    S.shake = 0.8;
    toast(!gentle ? "💥 Zu hart aufgesetzt! Sanfter sinken." : "💨 Zu schnell gelandet! Vorher Throttle wegnehmen.");
    if (S.speed > 60) { S.alt = 6; S.airborne = true; S.vy = 3; return; } // wieder hochfedern
  }
  if (onRunway && gentle && slowEnough && S.wasAirborne) {
    S.landed = true;
    bigMessage(`🛬 Landung: ${S.landingRating}<br><span style='font-size:.5em'>Bewertung ${rating}/100 · Sinken ${sink.toFixed(1)} m/s</span>`, 3400);
    save.coins += 20 + Math.round(rating/4); gainXP(35+rating, "Landung"); persist(); buildMenu();
    atc(`Tower ${airport(save.to).name}: Landung bestätigt. Rollen zum Terminal erlaubt.`);
  } else if (!onRunway) {
    toast(p.floats ? "🌊 Wasserlandung! Das geht mit Schwimmern." : "🌿 Landung im Gras – Bahn ist in der Mitte.");
    if (p.floats && map().id === "insel") { S.landed = true; }
  }
  updateChecklist();
}
function updateHUD() {
  $("hud-stars").textContent = `⭐ ${save.stars}   🪙 ${save.coins}`;
  // Throttle-Schieber + Lichter
  $("throttle-lever").style.left = (8 + S.throttle * 84) + "%";
  $("throttle-pct").textContent = Math.round(S.throttle * 100) + "%";
  document.querySelectorAll(".throttle-lights i").forEach((el, i) => {
    el.classList.toggle("on", S.throttle >= (i + 1) / 7 - 0.02);
    el.classList.toggle("hot", i >= 5);
  });
  // Analog-Nadeln + Digitalanzeigen
  $("needle-speed").style.transform = `rotate(${-120 + Math.min(1, S.speed / 800) * 240}deg)`;
  $("needle-alt").style.transform = `rotate(${-120 + ((S.alt % 1000) / 1000) * 240}deg)`;
  $("dig-alt").textContent = String(Math.round(S.alt)).padStart(4, "0");
  $("dig-speed").textContent = String(Math.round(S.speed)).padStart(3, "0");
  // Lampen + Schalter
  $("lamp-engine").classList.toggle("on", S.engine);
  $("lamp-gear").classList.toggle("on", S.gear);
  $("lamp-flaps").classList.toggle("on", S.flaps);
  $("lamp-brake").classList.toggle("on", !!input("brake"));
  $("lamp-lights").classList.toggle("on", S.lights);
  $("lamp-doors").classList.toggle("on", S.doors);
  $("lamp-belts").classList.toggle("on", S.belts);
  $("sw-lights").classList.toggle("on", S.lights);
  $("sw-doors").classList.toggle("on", S.doors);
  $("sw-belts").classList.toggle("on", S.belts);
  // Steuerhorn bewegt sich mit
  $("yoke").style.transform = `translate(-50%,-50%) translate(${S.roll * 16}px, ${S.pitch * 13}px) rotate(${S.roll * 26}deg)`;
  drawHorizon();
  // Vertikaler Throttle
  $("vthrottle-lever").style.bottom = (S.throttle * 100) + "%";
  $("vthrottle-fill").style.height = (S.throttle * 92) + "%";
  $("vthrottle-pct").textContent = Math.round(S.throttle * 100) + "%";
  $("btn-gear2").classList.toggle("on", S.gear);
  $("btn-flaps2").classList.toggle("on", S.flaps);
  $("btn-ap").classList.toggle("on",S.ap); $("btn-ap2").classList.toggle("on",S.ap);
  $("btn-hdg").classList.toggle("on",S.ap&&S.apHdg); $("btn-alt").classList.toggle("on",S.ap&&S.apAlt); $("btn-vs").classList.toggle("on",S.ap&&S.apVs);
  $("ap-status").textContent=S.ap?"AN":"AUS";
  $("ap-hdg-val").textContent="HDG "+String(Math.round(S.targetHdg)).padStart(3,"0")+"°";
  $("ap-alt-val").textContent="ALT "+S.targetAlt+" m"; $("ap-vs-val").textContent="VS "+(S.vy>=0?"+":"")+S.vy.toFixed(1);
  $("trim-fill").style.left=(50+S.trim*46)+"%"; $("trim-val").textContent=Math.round(S.trim*100)+"%";
  $("warn-stall").classList.toggle("on",!!S.stall);
  $("warn-gear").classList.toggle("on",S.airborne&&S.alt<180&&!S.gear);
  $("warn-flaps").classList.toggle("on",S.flapStage>0); $("warn-flaps").classList.toggle("green",S.flapStage>0);
  $("warn-ap").classList.toggle("on",S.ap); $("warn-ap").classList.toggle("green",S.ap);
  $("stall-warning").classList.toggle("hidden",!S.stall);
  const prog=Math.min(100,S.distance/Math.max(1,routeMeters())*100);
  $("route-text").textContent=`${airport(save.from).code} → ${airport(save.to).code} · ${Math.round(prog)}%`;
  $("route-fill").style.width=prog+"%";
  drawPFD(); drawMFD(); drawCompass(); drawTapes(); drawMinimap();
}
function drawPFD() {
  const c=$("pfd"); if(!c) return; const g=c.getContext("2d"), w=c.width,h=c.height,cx=w/2,cy=h/2;
  g.clearRect(0,0,w,h); g.fillStyle="#071426"; g.fillRect(0,0,w,h);
  g.save(); g.beginPath(); g.rect(38,18,w-76,h-42); g.clip();
  g.translate(cx,cy); g.rotate(-S.roll*0.65); g.translate(0,S.pitch*34);
  const grad=g.createLinearGradient(0,-h,0,0); grad.addColorStop(0,"#1d7fe0"); grad.addColorStop(1,"#7dd3fc");
  g.fillStyle=grad; g.fillRect(-w,-h,w*2,h); g.fillStyle="#7c4a21"; g.fillRect(-w,0,w*2,h);
  g.fillStyle="#fff"; g.fillRect(-w,-1.5,w*2,3);
  g.strokeStyle="rgba(255,255,255,.9)"; g.lineWidth=2;
  for(const dy of[-48,-32,-16,16,32,48]){g.beginPath();g.moveTo(-22,dy);g.lineTo(22,dy);g.stroke();}
  g.restore();
  g.strokeStyle="#ffd23f"; g.lineWidth=4; g.lineCap="round";
  g.beginPath();g.moveTo(cx-48,cy);g.lineTo(cx-14,cy);g.lineTo(cx,cy+9);g.lineTo(cx+14,cy);g.lineTo(cx+48,cy);g.stroke();
  // tapes
  g.fillStyle="rgba(0,0,0,.68)"; g.fillRect(4,22,34,h-48); g.fillRect(w-38,22,34,h-48);
  g.fillStyle="#fff"; g.font="900 15px sans-serif"; g.textAlign="center";
  g.fillText(Math.round(S.speed),21,cy+5); g.fillText(Math.round(S.alt),w-21,cy+5);
  g.font="800 9px sans-serif"; g.fillStyle="#7dd3fc"; g.fillText("km/h",21,34); g.fillText("m",w-21,34);
  g.fillStyle=S.ap?"#4ade80":"#64748b"; g.font="900 12px sans-serif";
  g.fillText(S.ap?`AP HDG ${String(Math.round(S.targetHdg)).padStart(3,"0")} ALT ${S.targetAlt}`:"AP AUS",cx,15);
  g.fillStyle="#e0f2fe"; g.fillText(`HDG ${String(Math.round(S.heading)).padStart(3,"0")}°  VS ${S.vy>=0?"+":""}${S.vy.toFixed(1)}`,cx,h-7);
  if(S.stall){g.fillStyle="#dc2626";g.fillRect(cx-42,cy-48,84,24);g.fillStyle="#fff";g.font="950 16px sans-serif";g.fillText("STALL",cx,cy-31);}
}
function drawMFD() {
  const c=$("mfd"); if(!c) return; const g=c.getContext("2d"),w=c.width,h=c.height;
  const grad=g.createLinearGradient(0,0,w,h); grad.addColorStop(0,"#0b3b66");grad.addColorStop(1,"#14532d");
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  g.fillStyle="rgba(74,222,128,.22)";
  for(let i=0;i<16;i++){g.beginPath();g.ellipse((i*53)%w,(i*37)%h,34,18,i,0,7);g.fill();}
  const a=airport(save.from),b=airport(save.to);
  const ax=18+a.x/100*(w-36),ay=14+a.y/100*(h-34),bx=18+b.x/100*(w-36),by=14+b.y/100*(h-34);
  g.strokeStyle="#ffd23f";g.lineWidth=3;g.setLineDash([7,5]);g.beginPath();g.moveTo(ax,ay);
  g.quadraticCurveTo((ax+bx)/2,Math.min(ay,by)-28,bx,by);g.stroke();g.setLineDash([]);
  for(const ap of AIRPORTS){const x=18+ap.x/100*(w-36),y=14+ap.y/100*(h-34);g.fillStyle="#fff";g.beginPath();g.arc(x,y,3,0,7);g.fill();}
  const prog=Math.min(1,S.distance/Math.max(1,routeMeters()));
  const px=ax+(bx-ax)*prog,py=ay+(by-ay)*prog-Math.sin(prog*Math.PI)*24;
  g.save();g.translate(px,py);g.rotate(S.roll*.4);g.font="19px sans-serif";g.textAlign="center";g.fillText("✈️",0,6);g.restore();
  g.fillStyle="rgba(0,0,0,.62)";g.fillRect(5,h-24,w-10,19);
  g.fillStyle="#e0f2fe";g.font="900 11px sans-serif";g.textAlign="center";
  g.fillText(`${a.code} → ${b.code} · ${routeKm()} km · ${Math.round(prog*100)}%`,w/2,h-10);
  g.fillStyle="#7dd3fc";g.textAlign="left";g.fillText(`${weather().emoji} ${weather().name} · Wind ${Math.round(S.wind)}`,8,15);
}
const COMPASS_PTS = ["N","30","60","O","120","150","S","210","240","W","300","330"];
function drawCompass() {
  const strip = $("compass-strip");
  if (!strip.dataset.built) {
    let html = "";
    for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++)
      html += `<span style="display:inline-block;width:56px;text-align:center">${"NOSW".includes(COMPASS_PTS[i]) ? "<b>"+COMPASS_PTS[i]+"</b>" : COMPASS_PTS[i]}</span>`;
    strip.innerHTML = html; strip.dataset.built = "1";
  }
  const pxPerDeg = 56 / 30;
  strip.style.transform = `translateX(${-(S.heading + 360) * pxPerDeg}px)`;
}
function tapeScale(el, value, step, count) {
  const base = Math.round(value / step) * step;
  let html = "";
  for (let i = -count; i <= count; i++) {
    const v = base + i * step;
    if (v < 0) continue;
    const y = 50 - (v - value) / step * (100 / (count * 2 + 1)) * 2;
    if (y < -4 || y > 104) continue;
    html += `<div style="top:${y}%">${v}</div>`;
  }
  el.innerHTML = html;
}
function drawTapes() {
  $("tape-speed-val").textContent = Math.round(S.speed);
  $("tape-alt-val").textContent = Math.round(S.alt);
  tapeScale($("tape-speed-scale"), S.speed, 50, 3);
  tapeScale($("tape-alt-scale"), S.alt, 100, 3);
}
function drawMinimap() {
  const c = $("minimap"); if (!c || c.offsetParent === null && W > 900) {}
  const g = c.getContext("2d"), w = c.width, h = c.height;
  g.fillStyle = "#14532d"; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(255,255,255,.14)";
  for (let i = 0; i < 8; i++) g.fillRect((i * 37) % w, (i * 53) % h, 22, 14);
  // Startbahn
  g.fillStyle = "#3f4756"; g.fillRect(w/2 - 7, 4, 14, h - 8);
  g.strokeStyle = "#fff"; g.setLineDash([5, 5]); g.lineWidth = 2;
  g.beginPath(); g.moveTo(w/2, 4); g.lineTo(w/2, h - 4); g.stroke(); g.setLineDash([]);
  g.fillStyle = "#ffd23f"; g.font = "bold 10px sans-serif"; g.fillText("N↑", 5, 13);
  // Flugzeug
  const px = w/2 + Math.max(-1, Math.min(1, S.x / 95)) * (w/2 - 12);
  const py = h - 14 - Math.min(1, S.alt / 700) * (h - 34);
  g.save(); g.translate(px, py); g.rotate(S.roll * 0.5);
  g.font = "15px sans-serif"; g.textAlign = "center"; g.fillText("✈️", 0, 5); g.restore();
}
function drawHorizon() {
  const c = $("horizon"); if (!c) return;
  const g = c.getContext("2d"), w = c.width, h = c.height, cx = w/2, cy = h/2;
  g.clearRect(0, 0, w, h);
  g.save();
  g.beginPath(); g.arc(cx, cy, cx - 2, 0, 7); g.clip();
  g.translate(cx, cy); g.rotate(-S.roll * 0.65); g.translate(0, S.pitch * 26);
  g.fillStyle = "#2f9be8"; g.fillRect(-w, -h, w*2, h);
  g.fillStyle = "#8a5a2b"; g.fillRect(-w, 0, w*2, h);
  g.fillStyle = "#fff"; g.fillRect(-w, -1.5, w*2, 3);
  g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 2;
  for (const dy of [-32, -16, 16, 32]) { g.beginPath(); g.moveTo(-16, dy); g.lineTo(16, dy); g.stroke(); }
  g.restore();
  // Festes Flugzeug-Symbol
  g.strokeStyle = "#ffd23f"; g.lineWidth = 4; g.lineCap = "round";
  g.beginPath(); g.moveTo(cx - 34, cy); g.lineTo(cx - 10, cy); g.lineTo(cx, cy + 7); g.lineTo(cx + 10, cy); g.lineTo(cx + 34, cy); g.stroke();
  g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(cx, cy, 3.5, 0, 7); g.fill();
}

/* ---------------- Konfetti ---------------- */
let confetti = [];
function launchConfetti() {
  const colors = ["#ffd23f","#38bdf8","#37d67a","#fb7185","#a78bfa"];
  for (let i = 0; i < 130; i++) confetti.push({
    x: Math.random() * W, y: -20 - Math.random() * H * 0.4,
    vx: (Math.random()-0.5) * 90, vy: 120 + Math.random() * 180,
    s: 5 + Math.random() * 7, c: colors[i % colors.length], r: Math.random() * Math.PI,
  });
}
function drawConfetti(dt) {
  confetti = confetti.filter(c => c.y < H + 30);
  for (const c of confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.r += dt * 6;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r);
    ctx.fillStyle = c.c; ctx.fillRect(-c.s/2, -c.s/2, c.s, c.s * 0.6); ctx.restore();
  }
}

/* ---------------- Zeichnen (Pseudo-3D) ---------------- */
function cockpitW() {
  const cp = $("cockpit");
  return flying && cp && !cp.classList.contains("hidden") ? cp.offsetWidth : 0;
}
function sceneW() { return Math.max(120, W - cockpitW()); }
function viewCX() { return cockpitW() + sceneW() / 2; }
function planeSize() {
  // Flügelspannweite = 2,36 * size -> nie breiter als 92% der sichtbaren Szene
  const maxByScene = sceneW() * 0.96 / 2.36;
  return S.camera === 1 ? Math.min(maxByScene * 0.72, H * 0.34) : Math.min(maxByScene, H * 0.54);
}
function project(worldX, worldY, dz, horizon) {
  const focal = H * 1.05;
  const scale = focal / (dz + 45);
  return {
    x: viewCX() + (worldX - S.x * 0.72) * scale,
    y: horizon + (S.alt + 9 - worldY) * scale,
    scale,
  };
}
function drawStarShape(x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = rot + i * Math.PI / 5 - Math.PI / 2;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}
function drawScenery(o, horizon, m) {
  const dz = o.z - S.distance;
  if (dz < 4 || dz > 2600) return;
  const base = project(o.x, 0, dz, horizon);
  const s = base.scale;
  if (base.x < -220 || base.x > W + 220) return;
  const hgt = (o.type === "tower" ? 46 : o.type === "hangar" ? 20 : o.type === "terminal" ? 20 : m.object === "building" ? 34 + o.seed * 55 : 13 + o.seed * 10) * s;
  if (hgt < 2) return;
  ctx.save(); ctx.translate(base.x, base.y);
  // Schatten
  ctx.fillStyle = "rgba(0,0,0,.22)";
  ctx.beginPath(); ctx.ellipse(3*s, 0, 13*s, 2.2*s, 0, 0, 7); ctx.fill();
  if (o.type === "car") {
    const cw=7*s, ch=2.4*s, cols=["#ef4444","#f8fafc","#2563eb","#f59e0b","#111827"];
    ctx.fillStyle="rgba(0,0,0,.32)"; ctx.beginPath(); ctx.ellipse(0,0,cw*.62,ch*.42,0,0,7); ctx.fill();
    ctx.fillStyle=cols[Math.floor(o.seed*cols.length)%cols.length];
    ctx.beginPath(); ctx.roundRect(-cw/2,-ch,cw,ch,ch*.45); ctx.fill();
    ctx.fillStyle="#bae6fd"; ctx.fillRect(-cw*.28,-ch*1.45,cw*.52,ch*.55);
    ctx.fillStyle="#111827"; for(const wx of[-cw*.3,cw*.3]){ctx.beginPath();ctx.arc(wx,-ch*.12,ch*.34,0,7);ctx.fill();}
    if(S.lights||save.daytime==="nacht"){ctx.fillStyle="#fef08a";ctx.beginPath();ctx.arc(cw*.52,-ch*.55,Math.max(1,s*.55),0,7);ctx.fill();
      const lg=ctx.createRadialGradient(cw*.55,-ch*.55,0,cw*.55,-ch*.55,Math.max(4,s*5));lg.addColorStop(0,"rgba(254,240,138,.8)");lg.addColorStop(1,"rgba(254,240,138,0)");ctx.fillStyle=lg;ctx.beginPath();ctx.arc(cw*.55,-ch*.55,Math.max(4,s*5),0,7);ctx.fill();}
  } else if (o.type === "tower") {
    const th = 46 * s, tw = 9 * s;
    const grad = ctx.createLinearGradient(-tw/2, 0, tw/2, 0);
    grad.addColorStop(0, "#8b95a7"); grad.addColorStop(0.5, "#d7dee9"); grad.addColorStop(1, "#6b7689");
    ctx.fillStyle = grad; ctx.fillRect(-tw/2, -th, tw, th);
    ctx.fillStyle = "#334155";
    for (let j = 0; j < 5; j++) ctx.fillRect(-tw*0.28, -th + (j+0.7)*th/6, tw*0.56, Math.max(1.5, 2.2*s));
    // Kanzel mit Glas
    ctx.fillStyle = "#1e293b"; ctx.fillRect(-tw*0.95, -th - 9*s, tw*1.9, 9*s);
    ctx.fillStyle = S.lights ? "#a5f3fc" : "#38bdf8";
    ctx.fillRect(-tw*0.85, -th - 8*s, tw*1.7, 5.5*s);
    ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillRect(-tw*0.85, -th - 8*s, tw*0.5, 5.5*s);
    ctx.fillStyle = "#111827"; ctx.fillRect(-tw*1.05, -th - 11*s, tw*2.1, 2.4*s);
    ctx.strokeStyle = "#111827"; ctx.lineWidth = Math.max(1, 0.8*s);
    ctx.beginPath(); ctx.moveTo(0, -th - 11*s); ctx.lineTo(0, -th - 19*s); ctx.stroke();
    if (S.lights) { ctx.fillStyle = "#ff4444"; ctx.beginPath(); ctx.arc(0, -th - 19*s, Math.max(1.5, 1.4*s), 0, 7); ctx.fill(); }
  } else if (o.type === "hangar") {
    const hw = 44 * s, hh = 20 * s;
    const grad = ctx.createLinearGradient(0, -hh, 0, 0);
    grad.addColorStop(0, "#a9744f"); grad.addColorStop(1, "#6e4525");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-hw/2, 0); ctx.lineTo(-hw/2, -hh*0.55);
    ctx.quadraticCurveTo(0, -hh*1.25, hw/2, -hh*0.55); ctx.lineTo(hw/2, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = Math.max(1, 0.7*s);
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i*hw/8, 0); ctx.lineTo(i*hw/8, -hh*0.72); ctx.stroke(); }
    ctx.fillStyle = "#2b2118"; ctx.fillRect(-hw*0.3, -hh*0.62, hw*0.6, hh*0.62);
    ctx.fillStyle = S.lights ? "rgba(255,220,120,.9)" : "rgba(120,90,60,.8)";
    ctx.fillRect(-hw*0.3, -hh*0.62, hw*0.6, 2.2*s);
  } else if (o.type === "terminal") {
    const tw2 = 62 * s, th2 = 17 * s;
    const tg = ctx.createLinearGradient(0, -th2, 0, 0);
    tg.addColorStop(0, "#c7d2e0"); tg.addColorStop(1, "#7d8aa0");
    ctx.fillStyle = tg; ctx.fillRect(-tw2/2, -th2, tw2, th2);
    ctx.fillStyle = "#1e3a5f"; ctx.fillRect(-tw2/2, -th2 - 3.4*s, tw2, 3.4*s);
    ctx.fillStyle = S.lights ? "#a5f3fc" : "#5b7a99";
    for (let i = 0; i < 9; i++) ctx.fillRect(-tw2/2 + (i + 0.35) * tw2 / 9, -th2 * 0.78, tw2 / 9 * 0.62, th2 * 0.52);
    ctx.fillStyle = "#fff"; ctx.font = `900 ${Math.max(5, 6.5*s)}px sans-serif`; ctx.textAlign = "center";
    if (s > 0.55) ctx.fillText("✈ SKYPILOT AIRPORT", 0, -th2 - 4.6*s);
  } else if (m.object === "building") {
    const wdt = 17 * s;
    const bc = ["#475569","#64748b","#7c5c4c","#546e7a"][Math.floor(o.seed*4)%4];
    const bg = ctx.createLinearGradient(-wdt/2, 0, wdt/2, 0);
    bg.addColorStop(0, shade(bc, -28)); bg.addColorStop(0.55, bc); bg.addColorStop(1, shade(bc, -42));
    ctx.fillStyle = bg; ctx.fillRect(-wdt/2, -hgt, wdt, hgt);
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(-wdt/2, -hgt, wdt, Math.max(1.5, 1.6*s));
    ctx.fillStyle = "rgba(255,220,120,.95)";
    const cols = 3, rows = Math.max(2, Math.floor(hgt / (7*s+2)));
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
      if ((i*7+j*3+Math.floor(o.seed*10)) % 3) ctx.fillRect(-wdt/2 + (i+0.6)*wdt/cols, -hgt + (j+0.5)*hgt/rows, Math.max(1.5, wdt/cols*0.45), Math.max(1.5, hgt/rows*0.45));
  } else if (m.object === "cactus") {
    ctx.strokeStyle = "#2f855a"; ctx.lineCap = "round"; ctx.lineWidth = Math.max(2, 2.6*s);
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-hgt); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, 1.8*s);
    ctx.beginPath(); ctx.moveTo(0,-hgt*0.55); ctx.lineTo(-4.5*s,-hgt*0.55); ctx.lineTo(-4.5*s,-hgt*0.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0,-hgt*0.4); ctx.lineTo(4.5*s,-hgt*0.4); ctx.lineTo(4.5*s,-hgt*0.68); ctx.stroke();
  } else {
    // Palme oder Tanne
    ctx.strokeStyle = "#7c4a21"; ctx.lineCap = "round"; ctx.lineWidth = Math.max(1.5, 1.6*s);
    ctx.beginPath(); ctx.moveTo(0,0);
    ctx.quadraticCurveTo(2*s, -hgt*0.6, (m.object==="palm"?4:0)*s, -hgt); ctx.stroke();
    ctx.fillStyle = m.object === "palm" ? "#22a355" : "#1e6b3a";
    if (m.object === "palm") {
      ctx.strokeStyle = "#22a355"; ctx.lineWidth = Math.max(1.5, 1.3*s);
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * (0.08 + i * 0.17);
        ctx.beginPath(); ctx.moveTo(4*s, -hgt);
        ctx.quadraticCurveTo(4*s + Math.cos(a)*8*s, -hgt + Math.sin(a)*8*s - 2*s,
                             4*s + Math.cos(a)*12*s, -hgt + Math.sin(a)*10*s + 3.5*s);
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const wdt = (10 - i*2.6) * s, y0 = -hgt * (0.35 + i*0.24);
        ctx.beginPath(); ctx.moveTo(-wdt/2, y0); ctx.lineTo(wdt/2, y0); ctx.lineTo(0, y0 - hgt*0.42); ctx.closePath(); ctx.fill();
        if (save.weather==="schnee" || map().id==="berge") { ctx.fillStyle="rgba(255,255,255,.88)"; ctx.beginPath(); ctx.moveTo(-wdt*.22,y0-hgt*.27); ctx.lineTo(wdt*.22,y0-hgt*.27); ctx.lineTo(0,y0-hgt*.42); ctx.closePath(); ctx.fill(); ctx.fillStyle="#1e6b3a"; }
      }
    }
  }
  ctx.restore();
}
function drawPlane(cx, cy, size, t) {
  const p = plane();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(S.roll * 0.42);
  const u = size / 100;
  // Schatten-nahes Glühen / Triebwerk
  if (!p.prop && S.engine) {
    const glow = ctx.createRadialGradient(0, 16*u, 2, 0, 16*u, 46*u);
    glow.addColorStop(0, "rgba(125,211,252,.85)"); glow.addColorStop(1, "rgba(125,211,252,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 16*u, 46*u, 0, 7); ctx.fill();
  }
  // Hauptflügel
  ctx.fillStyle = p.color;
  ctx.strokeStyle = "rgba(15,23,42,.35)"; ctx.lineWidth = 2*u;
  const wingY = p.biplane ? -6*u : 2*u;
  ctx.beginPath();
  ctx.moveTo(-118*u, wingY + 16*u); ctx.lineTo(-26*u, wingY - 4*u); ctx.lineTo(26*u, wingY - 4*u);
  ctx.lineTo(118*u, wingY + 16*u); ctx.lineTo(112*u, wingY + 27*u); ctx.lineTo(-112*u, wingY + 27*u);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = p.accent;
  ctx.fillRect(-118*u, wingY + 13*u, 26*u, 13*u); ctx.fillRect(92*u, wingY + 13*u, 26*u, 13*u);
  if (p.biplane) { // zweiter Flügel + Streben
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(-104*u, -34*u); ctx.lineTo(104*u, -34*u); ctx.lineTo(98*u, -24*u); ctx.lineTo(-98*u, -24*u);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#92400e"; ctx.lineWidth = 3*u;
    for (const sx of [-78,-40,40,78]) { ctx.beginPath(); ctx.moveTo(sx*u,-24*u); ctx.lineTo(sx*u, 12*u); ctx.stroke(); }
  }
  // Rumpf
  const body = ctx.createLinearGradient(-26*u, 0, 26*u, 0);
  body.addColorStop(0, shade(p.color, -35)); body.addColorStop(0.5, p.color); body.addColorStop(1, shade(p.color, -35));
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 0, 27*u, 42*u, 0, 0, 7); ctx.fill(); ctx.stroke();
  // Cockpit
  ctx.fillStyle = "#0ea5e9";
  ctx.beginPath(); ctx.ellipse(0, -22*u, 15*u, 17*u, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.55)";
  ctx.beginPath(); ctx.ellipse(-5*u, -28*u, 6*u, 8*u, -0.4, 0, 7); ctx.fill();
  // Fensterreihe
  ctx.fillStyle = "#bae6fd";
  for (const wy of [-6, 4, 14]) for (const wx of [-17, 17]) {
    ctx.beginPath(); ctx.ellipse(wx*u, wy*u, 4.6*u, 5.6*u, 0, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = p.accent; ctx.lineWidth = 4*u;
  ctx.beginPath(); ctx.moveTo(-24*u, 20*u); ctx.quadraticCurveTo(0, 27*u, 24*u, 20*u); ctx.stroke();
  // Positionslichter an den Flügelspitzen
  if (S.lights) {
    for (const [lx, lc] of [[-116, "#ff4444"], [116, "#44ff88"]]) {
      const lg = ctx.createRadialGradient(lx*u, wingY + 20*u, 1, lx*u, wingY + 20*u, 17*u);
      lg.addColorStop(0, lc); lg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx*u, wingY + 20*u, 17*u, 0, 7); ctx.fill();
      ctx.fillStyle = lc; ctx.beginPath(); ctx.arc(lx*u, wingY + 20*u, 3.4*u, 0, 7); ctx.fill();
    }
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 47*u, 3*u, 0, 7); ctx.fill();
  }
  // Bewegte Querruder + Klappen an den Flügeln
  ctx.fillStyle = shade(p.accent,-12); ctx.strokeStyle="rgba(15,23,42,.45)"; ctx.lineWidth=1.6*u;
  for(const dir of[-1,1]){
    const ail=S.roll*dir*10*u, flap=S.flapStage*4*u;
    ctx.beginPath();ctx.moveTo(dir*58*u,wingY+20*u);ctx.lineTo(dir*112*u,wingY+20*u+ail);ctx.lineTo(dir*110*u,wingY+29*u+ail);ctx.lineTo(dir*58*u,wingY+28*u+flap);ctx.closePath();ctx.fill();ctx.stroke();
  }
  // Türen, Nieten, Panel-Linien
  ctx.strokeStyle="rgba(15,23,42,.42)";ctx.lineWidth=1.5*u;
  for(const dx of[-19,19]){ctx.beginPath();ctx.roundRect(dx*u-6*u,-16*u,12*u,27*u,5*u);ctx.stroke();}
  ctx.fillStyle="rgba(15,23,42,.38)";
  for(let i=0;i<18;i++){const a=i/18*Math.PI*2;ctx.beginPath();ctx.arc(Math.cos(a)*24*u,Math.sin(a)*38*u,1.15*u,0,7);ctx.fill();}
  for(const py of[-14,8,28]){ctx.beginPath();ctx.moveTo(-25*u,py*u);ctx.quadraticCurveTo(0,(py+6)*u,25*u,py*u);ctx.stroke();}
  if(p.airliner){ctx.fillStyle="#1d4ed8";ctx.font=`900 ${13*u}px sans-serif`;ctx.textAlign="center";ctx.fillText("SKYPILOT",0,10*u);}
  // Leitwerk
  ctx.fillStyle = p.accent;
  ctx.beginPath(); ctx.moveTo(-5*u, 24*u); ctx.lineTo(0, -2*u); ctx.lineTo(5*u, 24*u); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-52*u, 40*u); ctx.lineTo(-8*u, 30*u); ctx.lineTo(8*u, 30*u); ctx.lineTo(52*u, 40*u);
  ctx.lineTo(48*u, 48*u); ctx.lineTo(-48*u, 48*u); ctx.closePath(); ctx.fill();
  // Höhenruder bewegt sich mit Pitch, Seitenruder mit Roll
  ctx.fillStyle=shade(p.accent,-25);
  ctx.beginPath();ctx.moveTo(-48*u,(42+S.pitch*7)*u);ctx.lineTo(48*u,(42+S.pitch*7)*u);ctx.lineTo(44*u,(50+S.pitch*7)*u);ctx.lineTo(-44*u,(50+S.pitch*7)*u);ctx.closePath();ctx.fill();
  ctx.save();ctx.translate(0,12*u);ctx.rotate(S.roll*.28);ctx.fillRect(-3*u,-14*u,6*u,28*u);ctx.restore();
  // Jet-Abgas / Hitzeflimmern
  if(!p.prop&&S.engine&&S.throttle>0.15){
    for(const ex of[-17,17]){const eg=ctx.createLinearGradient(0,30*u,0,(95+S.throttle*70)*u);eg.addColorStop(0,"rgba(186,230,253,.75)");eg.addColorStop(.35,"rgba(125,211,252,.28)");eg.addColorStop(1,"rgba(125,211,252,0)");ctx.fillStyle=eg;ctx.beginPath();ctx.moveTo((ex-6)*u,30*u);ctx.lineTo((ex+6)*u,30*u);ctx.lineTo(ex*u,(95+S.throttle*75)*u);ctx.closePath();ctx.fill();}
  }
  // Propeller / Triebwerke
  if (p.prop) {
    if (S.engine) {
      ctx.fillStyle = "rgba(226,232,240,.28)";
      ctx.beginPath(); ctx.ellipse(0, -40*u, 44*u, 7*u, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(30,41,59,.75)"; ctx.lineWidth = 5*u; ctx.lineCap = "round";
      const a = t * 55;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a)*42*u, -40*u + Math.sin(a)*6*u);
      ctx.lineTo(-Math.cos(a)*42*u, -40*u - Math.sin(a)*6*u); ctx.stroke();
    } else {
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 6*u; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-40*u, -34*u); ctx.lineTo(40*u, -46*u); ctx.stroke();
    }
    ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(0, -40*u, 8*u, 0, 7); ctx.fill();
  } else {
    for (const ex of [-17, 17]) {
      ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.ellipse(ex*u, 22*u, 9*u, 12*u, 0, 0, 7); ctx.fill();
      ctx.fillStyle = S.engine ? "#7dd3fc" : "#475569";
      ctx.beginPath(); ctx.ellipse(ex*u, 24*u, 5.5*u, 7*u, 0, 0, 7); ctx.fill();
    }
  }
  // Schwimmer oder Fahrwerk
  if (p.floats) {
    ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = "rgba(15,23,42,.4)";
    for (const fx of [-30, 30]) {
      ctx.beginPath(); ctx.ellipse(fx*u, 46*u, 9*u, 24*u, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#475569"; ctx.lineWidth = 3*u;
      ctx.beginPath(); ctx.moveTo(fx*u, 30*u); ctx.lineTo(fx*0.5*u, 14*u); ctx.stroke();
    }
  } else if (S.gear) {
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 4*u;
    for (const gx of [-24, 24]) {
      ctx.beginPath(); ctx.moveTo(gx*0.6*u, 26*u); ctx.lineTo(gx*u, 46*u); ctx.stroke();
      ctx.fillStyle = "#111827"; ctx.beginPath(); ctx.ellipse(gx*u, 50*u, 7*u, 10*u, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.arc(gx*u, 50*u, 3*u, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

function drawCockpitNose(t) {
  const p = plane(), cx = viewCX();
  const nw = Math.min(sceneW() * 0.30, 300), ny = H * 0.985;
  ctx.save(); ctx.translate(cx + S.roll * 10, ny); ctx.rotate(S.roll * 0.16);
  // Flügelkanten links/rechts
  ctx.fillStyle = shade(p.color, -18); ctx.strokeStyle = "rgba(15,23,42,.4)"; ctx.lineWidth = 2;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * nw * 0.32, -H * 0.045);
    ctx.lineTo(dir * sceneW() * 0.52, -H * 0.005);
    ctx.lineTo(dir * sceneW() * 0.52, H * 0.03);
    ctx.lineTo(dir * nw * 0.30, H * 0.02);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = p.accent;
    ctx.fillRect(dir > 0 ? sceneW() * 0.44 : -sceneW() * 0.52, -H * 0.012, sceneW() * 0.08, H * 0.03);
    ctx.fillStyle = shade(p.color, -18);
  }
  // Nase / Motorhaube
  const grad = ctx.createLinearGradient(-nw/2, 0, nw/2, 0);
  grad.addColorStop(0, shade(p.color, -45)); grad.addColorStop(0.5, p.color); grad.addColorStop(1, shade(p.color, -45));
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(0, H * 0.02, nw / 2, H * 0.115, 0, Math.PI, 2 * Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = p.accent; ctx.lineWidth = Math.max(3, nw * 0.02);
  ctx.beginPath(); ctx.ellipse(0, H * 0.02, nw * 0.36, H * 0.082, 0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  // Propeller / Triebwerk
  if (p.prop) {
    const py = -H * 0.085;
    if (S.engine) {
      ctx.fillStyle = "rgba(226,232,240,.20)";
      ctx.beginPath(); ctx.ellipse(0, py, nw * 0.62, H * 0.035, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(30,41,59,.8)"; ctx.lineWidth = Math.max(4, nw * 0.025); ctx.lineCap = "round";
      const a = t * 55;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * nw * 0.6, py + Math.sin(a) * H * 0.03);
      ctx.lineTo(-Math.cos(a) * nw * 0.6, py - Math.sin(a) * H * 0.03); ctx.stroke();
    } else {
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = Math.max(5, nw * 0.03); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-nw * 0.55, py + H * 0.02); ctx.lineTo(nw * 0.55, py - H * 0.02); ctx.stroke();
    }
    ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(0, py, Math.max(7, nw * 0.055), 0, 7); ctx.fill();
  }
  ctx.restore();
}
function hash01(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

const FIELD_COLORS = {
  insel:  ["#4da653","#5cb85c","#3d9248","#79c25f","#c9b458","#2e7d46","#8fbf4d"],
  berge:  ["#4c9a52","#3e8448","#5da85e","#2f6b3c","#7fae56","#a8b45e","#356b45"],
  stadt:  ["#6b7280","#5b6472","#757d8a","#4e5866","#7a7268","#626b5e"],
  wueste: ["#e7c46a","#dcb657","#efd084","#d9a94e","#e2b96b","#cfa14f"],
};
function drawGround(m, horizon) {
  const palette = FIELD_COLORS[m.id] || FIELD_COLORS.insel;
  // Basis: Wasser (Insel) oder Grundfarbe
  ctx.fillStyle = m.id === "insel" ? m.water : palette[1];
  ctx.fillRect(-20, horizon, W + 40, H - horizon + 20);
  if (m.id === "insel") { // Sonnenreflexion + Wellen-Glitzern auf dem Wasser
    const refl=ctx.createLinearGradient(0,horizon,0,H);refl.addColorStop(0,"rgba(255,244,180,.42)");refl.addColorStop(1,"rgba(255,244,180,0)");
    ctx.fillStyle=refl;ctx.beginPath();ctx.moveTo(W*.72,horizon);ctx.lineTo(W*.88,horizon);ctx.lineTo(W*.98,H);ctx.lineTo(W*.58,H);ctx.closePath();ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.35)";
    for (let i = 0; i < 70; i++) {
      const dz = ((i * 211) % 2600) + 30 - (S.distance % 211);
      const wx = (hash01(i * 3.7) * 2 - 1) * 420;
      if (Math.abs(wx) < 175) continue;
      const pt = project(wx, 0, dz, horizon);
      if (pt.y > H || pt.x < 0 || pt.x > W) continue;
      ctx.fillRect(pt.x, pt.y, Math.max(2, pt.scale * 5), Math.max(1, pt.scale * 0.5));
    }
  }
  const segLen = 110, segOff = S.distance % segLen;
  const baseSeg = Math.floor(S.distance / segLen);
  const lanes = [-330,-240,-165,-105,-58,-24,24,58,105,165,240,330];
  for (let i = 26; i >= 0; i--) {
    const dz1 = i * segLen - segOff, dz2 = dz1 + segLen;
    const seg = baseSeg + i;
    for (let l = 0; l < lanes.length - 1; l++) {
      const x1 = lanes[l], x2 = lanes[l + 1];
      if (m.id === "insel" && (x2 < -168 || x1 > 168)) continue; // Insel hat Ufer
      const a = project(x1, 0, Math.max(dz1, 0), horizon), b = project(x2, 0, Math.max(dz1, 0), horizon);
      const c = project(x2, 0, dz2, horizon), d = project(x1, 0, dz2, horizon);
      if (Math.max(a.y, b.y) < horizon - 2 || Math.min(c.y, d.y) > H + 60) continue;
      const hsh = hash01(seg * 17.3 + l * 7.9 + (m.id.length * 3));
      let col = palette[Math.floor(hsh * palette.length) % palette.length];
      if (m.id === "insel" && (Math.abs(x1) > 140 || Math.abs(x2) > 140)) col = "#e8d28a"; // Strand
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
      // Ackerfurchen / Stadtblock-Linien
      if (dz1 < 900 && hsh > 0.45) {
        ctx.strokeStyle = "rgba(0,0,0,.13)"; ctx.lineWidth = 1;
        for (let f = 1; f < 4; f++) {
          const fx = x1 + (x2 - x1) * f / 4;
          const p1 = project(fx, 0, Math.max(dz1, 0), horizon), p2 = project(fx, 0, dz2, horizon);
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        }
      }
      // Wald-Flecken (dunkle Punkte-Cluster)
      if (m.id !== "stadt" && m.id !== "wueste" && hsh < 0.30 && dz1 < 1400) {
        ctx.fillStyle = "rgba(24,77,38,.75)";
        for (let k = 0; k < 7; k++) {
          const fx = x1 + hash01(seg * 3 + l * 11 + k) * (x2 - x1);
          const fz = dz1 + hash01(seg * 5 + k * 7) * segLen;
          const pt = project(fx, 0, Math.max(fz, 1), horizon);
          const r = Math.max(1, pt.scale * (2.2 + hash01(k + seg) * 2));
          ctx.beginPath(); ctx.ellipse(pt.x, pt.y, r, r * 0.55, 0, 0, 7); ctx.fill();
        }
      }
    }
    // Querstraße alle paar Segmente
    if (seg % 6 === 0) {
      const a = project(-340, 0, Math.max(dz1, 0), horizon), b = project(340, 0, Math.max(dz1, 0), horizon);
      const c = project(340, 0, dz1 + 9, horizon), d = project(-340, 0, dz1 + 9, horizon);
      ctx.fillStyle = m.id === "wueste" ? "#b98d4f" : "#454d5c";
      ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.lineTo(c.x,c.y); ctx.lineTo(d.x,d.y); ctx.closePath(); ctx.fill();
    }
  }
  // Längsstraßen links/rechts + Fluss (Berge/Insel)
  for (const rx of [-88, 88]) {
    const a = project(rx - 3.4, 0, 0, horizon), b = project(rx + 3.4, 0, 0, horizon);
    const c = project(rx + 3.4, 0, 2800, horizon), d = project(rx - 3.4, 0, 2800, horizon);
    ctx.fillStyle = m.id === "wueste" ? "#b98d4f" : "#454d5c";
    ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.lineTo(c.x,c.y); ctx.lineTo(d.x,d.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = 1.4; ctx.setLineDash([14, 18]);
    const m1 = project(rx, 0, 0, horizon), m2 = project(rx, 0, 2800, horizon);
    ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.stroke(); ctx.setLineDash([]);
  }
  if (m.id === "berge" || m.id === "insel") {
    ctx.strokeStyle = "rgba(56,160,220,.85)"; ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const dz = i * 115, wx = 128 + Math.sin((dz + S.distance) * 0.004) * 34;
      const pt = project(wx, 0, dz, horizon);
      ctx.lineWidth = Math.max(1.5, pt.scale * 4.5);
      if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
  }
}
function render(t, dt) {
  const m = map();
  const horizon = H * 0.44 + S.pitch * H * 0.045 + Math.min(S.alt * 0.05, 55);
  const shakeX = S.shake ? (Math.random()-0.5) * 16 * S.shake : 0;
  const shakeY = S.shake ? (Math.random()-0.5) * 12 * S.shake : 0;
  ctx.save(); ctx.translate(shakeX, shakeY);
  // Himmel nach Tageszeit + Wetter (fotorealistische Farbgebung)
  const skyPalettes={
    morgen:["#315f9e","#f6b17a"], tag:[m.skyTop,m.skyBot], abend:["#312e81","#fb923c"], nacht:["#020617","#12325e"]
  };
  let [skyTop,skyBot]=skyPalettes[save.daytime]||skyPalettes.tag;
  if(save.weather==="gewitter"||save.weather==="regen"){skyTop="#334155";skyBot="#94a3b8";}
  else if(save.weather==="bewoelkt"||save.weather==="schnee"){skyTop="#64748b";skyBot="#cbd5e1";}
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 2);
  sky.addColorStop(0, skyTop); sky.addColorStop(.72, skyBot); sky.addColorStop(1,"rgba(255,255,255,.82)");
  ctx.fillStyle = sky; ctx.fillRect(-20, -20, W + 40, horizon + 22);
  if(save.daytime==="nacht"){
    ctx.fillStyle="#fff";
    for(let i=0;i<130;i++){const sx=hash01(i*3.1)*W,sy=hash01(i*7.7)*horizon*.82;ctx.globalAlpha=.35+hash01(i)*.65;ctx.fillRect(sx,sy,hash01(i*9)> .9?2:1,1);}
    ctx.globalAlpha=1;
  }
  // Sonne
  const sunX = W * 0.8 - S.x * 1.2, sunY = save.daytime==="nacht" ? H*0.16 : (save.daytime==="morgen"||save.daytime==="abend"||m.id==="stadt") ? horizon-H*0.08 : H*0.15;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 110);
  sunGlow.addColorStop(0, m.sun); sunGlow.addColorStop(0.35, "rgba(255,240,180,.55)"); sunGlow.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = sunGlow; ctx.beginPath(); ctx.arc(sunX, sunY, 110, 0, 7); ctx.fill();
  ctx.fillStyle = save.daytime==="nacht" ? "#f8fafc" : m.sun; ctx.beginPath(); ctx.arc(sunX, sunY, save.daytime==="nacht"?23:30, 0, 7); ctx.fill();
  if(save.daytime==="nacht"){ctx.fillStyle=skyTop;ctx.beginPath();ctx.arc(sunX+11,sunY-6,20,0,7);ctx.fill();}
  // Wolken
  for (const c of clouds) {
    if (c.s > weather().cloud && save.weather==="klar") continue;
    ctx.fillStyle = save.weather==="gewitter" ? "rgba(71,85,105,.94)" : save.daytime==="nacht" ? "rgba(100,116,139,.72)" : "rgba(255,255,255,.90)";
    let dz = (c.z - (S.distance % 3000) + 3000) % 3000;
    const scale = 900 / (dz + 260);
    const cx = viewCX() + c.x * W * 0.75 - S.x * scale * 2;
    const cy = horizon - 40 - c.y * H * 0.75 + S.alt * scale * 0.35;
    const r = 26 * c.s * scale;
    if (r < 2 || cy > horizon) continue;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.7, r * 0.62, 0, 0, 7);
    ctx.ellipse(cx - r, cy + r*0.15, r, r * 0.5, 0, 0, 7);
    ctx.ellipse(cx + r, cy + r*0.12, r * 1.1, r * 0.55, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle="rgba(15,40,25,.16)";
    ctx.beginPath();ctx.ellipse(cx+18,horizon+(H-horizon)*.42,r*1.55,r*.20,0,0,7);ctx.fill();
  }
  // Ferne Berge / Skyline
  ctx.fillStyle = m.far; ctx.globalAlpha = 0.75;
  ctx.beginPath(); ctx.moveTo(-20, horizon + 2);
  const off = (S.distance * 0.012 + S.x * 0.6) % 180;
  for (let x = -180; x < W + 180; x += 90) {
    const peak = 34 + ((Math.sin((x + Math.floor(S.distance*0.012/90)*90) * 0.37) + 1) / 2) * 74;
    ctx.lineTo(x - off + 45, horizon - peak);
    ctx.lineTo(x - off + 90, horizon + 2);
  }
  ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  if(m.id==="berge"||save.weather==="schnee"){
    ctx.fillStyle="rgba(255,255,255,.92)";
    for(let x=-180;x<W+180;x+=90){const peak=34+((Math.sin((x+Math.floor(S.distance*0.012/90)*90)*0.37)+1)/2)*74;
      ctx.beginPath();ctx.moveTo(x-off+31,horizon-peak+17);ctx.lineTo(x-off+45,horizon-peak);ctx.lineTo(x-off+59,horizon-peak+17);ctx.lineTo(x-off+50,horizon-peak+12);ctx.lineTo(x-off+45,horizon-peak+19);ctx.lineTo(x-off+39,horizon-peak+11);ctx.closePath();ctx.fill();}
  }
  // Boden: Satelliten-Look (prozedural wie Google Earth, keine fremden Bilder)
  drawGround(m, horizon);
  // Dunst am Horizont
  const haze = ctx.createLinearGradient(0, horizon - H * 0.06, 0, horizon + H * 0.16);
  haze.addColorStop(0, "rgba(255,255,255,0)");
  haze.addColorStop(0.45, "rgba(235,245,255,.38)");
  haze.addColorStop(1, "rgba(235,245,255,0)");
  ctx.fillStyle = haze; ctx.fillRect(-20, horizon - H * 0.06, W + 40, H * 0.22);
  // Startbahn
  const nearL = project(-17, 0, -6, horizon), nearR = project(17, 0, -6, horizon);
  const farL = project(-17, 0, 2800, horizon), farR = project(17, 0, 2800, horizon);
  ctx.fillStyle = "#3f4756";
  ctx.beginPath(); ctx.moveTo(nearL.x, nearL.y); ctx.lineTo(nearR.x, nearR.y);
  ctx.lineTo(farR.x, farR.y); ctx.lineTo(farL.x, farL.y); ctx.closePath(); ctx.fill();
  // Bahn-Randlinien
  ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 2.5;
  for (const side of [-16.2, 16.2]) {
    const e1 = project(side, 0, -4, horizon), e2 = project(side, 0, 2800, horizon);
    ctx.beginPath(); ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); ctx.stroke();
  }
  // Rollwege (Taxiways) mit gelber Linie
  for(let k=0;k<4;k++){const dz=k*650-(S.distance%650);if(dz<8)continue;
    for(const dir of[-1,1]){const a=project(dir*17,0,dz,horizon),b=project(dir*72,0,dz,horizon),c=project(dir*72,0,dz+22,horizon),d=project(dir*17,0,dz+22,horizon);
      ctx.fillStyle="#4b5563";ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#facc15";ctx.lineWidth=Math.max(1,a.scale*.45);ctx.beginPath();ctx.moveTo(project(dir*17,0,dz+11,horizon).x,project(dir*17,0,dz+11,horizon).y);ctx.lineTo(project(dir*72,0,dz+11,horizon).x,project(dir*72,0,dz+11,horizon).y);ctx.stroke();}}
  // PAPI-Anfluglichter: 2 weiß / 2 rot = perfekter Gleitpfad
  {const dz=420-(S.distance%1800); if(dz>20&&dz<1500){const ideal=dz*0.052; const diff=S.alt-ideal;
    for(let i=0;i<4;i++){const pt=project(-24-i*3.2,2.2,dz,horizon);const white=diff>18?i<3:diff<-18?i<1:i<2;
      ctx.fillStyle=white?"#ffffff":"#ef4444";ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;
      ctx.beginPath();ctx.arc(pt.x,pt.y,Math.max(2,pt.scale*1.15),0,7);ctx.fill();ctx.shadowBlur=0;}}}
  // Schwelle + Bahnnummmer alle 1800 m
  for (let k = 0; k < 3; k++) {
    const dz = k * 1800 - (S.distance % 1800);
    if (dz < 6 || dz > 2600) continue;
    for (let i = 0; i < 6; i++) {
      const sx = -13.5 + i * 5.4;
      const a = project(sx, 0, dz, horizon), b = project(sx + 2.6, 0, dz, horizon);
      const c = project(sx + 2.6, 0, dz + 26, horizon), d = project(sx, 0, dz + 26, horizon);
      ctx.fillStyle = "rgba(255,255,255,.95)";
      ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.lineTo(c.x,c.y); ctx.lineTo(d.x,d.y); ctx.closePath(); ctx.fill();
    }
    const np = project(0, 0, dz + 62, horizon);
    if (np.scale > 0.35) {
      ctx.save(); ctx.translate(np.x, np.y); ctx.scale(1, 0.42);
      ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.textAlign = "center";
      ctx.font = `900 ${Math.max(8, 15 * np.scale)}px sans-serif`;
      ctx.fillText("27", 0, 0); ctx.restore();
    }
  }
  // Bahn-Markierungen
  for (let i = 0; i < 30; i++) {
    const dz = i * 90 - (S.distance % 90);
    if (dz < 0) continue;
    const a = project(-1.1, 0, dz, horizon), b = project(1.1, 0, dz, horizon);
    const c = project(1.1, 0, dz + 34, horizon), d = project(-1.1, 0, dz + 34, horizon);
    ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.lineTo(c.x,c.y); ctx.lineTo(d.x,d.y); ctx.closePath(); ctx.fill();
    for (const side of [-17.5, 17.5]) {
      const e = project(side, 0, dz, horizon);
      if (S.lights) {
        const lg = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, Math.max(3, e.scale * 3.2));
        lg.addColorStop(0, "rgba(255,220,90,.95)"); lg.addColorStop(1, "rgba(255,220,90,0)");
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(e.x, e.y, Math.max(3, e.scale * 3.2), 0, 7); ctx.fill();
      }
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath(); ctx.arc(e.x, e.y, Math.max(1, e.scale * 0.55), 0, 7); ctx.fill();
    }
  }
  // Objekte von fern nach nah
  const sorted = [...objects].sort((a, b) => b.z - a.z);
  for (const o of sorted) {
    if (o.type === "scenery") { drawScenery(o, horizon, m); continue; }
    if (o.taken) continue;
    const dz = o.z - S.distance;
    if (dz < 3 || dz > 2600) continue;
    const pos = project(o.x, o.y, dz, horizon);
    if (o.type === "ring") {
      const r = Math.max(2, 17 * pos.scale);
      ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = Math.max(1.5, 2.4 * pos.scale);
      ctx.beginPath(); ctx.ellipse(pos.x, pos.y, r, r * 1.12, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = "rgba(255,140,0,.8)"; ctx.lineWidth = Math.max(1, 1 * pos.scale);
      ctx.beginPath(); ctx.ellipse(pos.x, pos.y, r * 0.82, r * 0.94, 0, 0, 7); ctx.stroke();
    } else {
      const r = Math.max(2, 8.5 * pos.scale);
      ctx.fillStyle = "#ffe14d"; ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = Math.max(1, pos.scale * 0.5);
      drawStarShape(pos.x, pos.y, r, t * 1.6 + o.seed * 6); ctx.fill(); ctx.stroke();
    }
  }
  // Flugzeug-Schatten
  if (S.alt < 130) {
    const g = project(S.x, 0, 26, horizon);
    ctx.fillStyle = `rgba(0,0,0,${0.34 * (1 - S.alt/130)})`;
    ctx.beginPath(); ctx.ellipse(viewCX(), Math.min(g.y, H - 26), 92 - S.alt*0.35, 15, 0, 0, 7); ctx.fill();
  }
  // Flugzeug
  if (S.camera !== 2) {
    const size = planeSize();
    const bob = S.airborne ? Math.sin(t * 2.2) * 4 : (S.speed > 5 ? Math.sin(t * 26) * Math.min(3, S.speed/60) : 0);
    const cy = flying
      ? Math.max(size * 0.62, Math.min(H - size * 0.62, H * 0.70 - S.pitch * 18 + bob))
      : H * 0.44 + bob;
    drawPlane((flying ? viewCX() : W * 0.40) + S.roll * 12, cy, flying ? size : Math.min(size * 1.25, H * 0.62), t);
  } else {
    drawCockpitNose(t);
    // Cockpit-Rahmen
    ctx.strokeStyle = "rgba(15,23,42,.9)"; ctx.lineWidth = Math.max(14, W * 0.035);
    ctx.beginPath(); ctx.ellipse(viewCX(), H * 1.08, W * 0.62, H * 0.62, 0, Math.PI, 2 * Math.PI); ctx.stroke();
    ctx.fillStyle = "rgba(8,20,40,.92)";
    ctx.beginPath(); ctx.ellipse(viewCX(), H * 1.16, W * 0.58, H * 0.42, 0, Math.PI, 2 * Math.PI); ctx.fill();
  }
  // Tempo-Linien
  if (S.speed > 300) {
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + t * 0.7;
      const r1 = Math.min(W,H) * (0.34 + ((i*37 + Math.floor(t*9)) % 10) / 55);
      ctx.beginPath();
      ctx.moveTo(viewCX() + Math.cos(a)*r1, H/2 + Math.sin(a)*r1);
      ctx.lineTo(viewCX() + Math.cos(a)*(r1+42), H/2 + Math.sin(a)*(r1+42));
      ctx.stroke();
    }
  }
  // Kondensstreifen
  if(S.contrail&&S.contrail.length>1){ctx.strokeStyle="rgba(255,255,255,.55)";ctx.lineCap="round";
    for(let i=1;i<S.contrail.length;i++){const a=S.contrail[i-1],b=S.contrail[i];const pa=project(a.x,a.y,a.z-S.distance+35,horizon),pb=project(b.x,b.y,b.z-S.distance+35,horizon);
      ctx.lineWidth=Math.max(1,7*b.life);ctx.globalAlpha=b.life*.55;ctx.beginPath();ctx.moveTo(pa.x,pa.y);ctx.lineTo(pb.x,pb.y);ctx.stroke();}
    ctx.globalAlpha=1;}
  ctx.restore();
  // Weiche Vignette + Tiefenunschärfe-Gefühl am Horizont
  const vig=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.max(W,H)*.78);
  vig.addColorStop(0,"rgba(0,0,0,0)");vig.addColorStop(1,save.daytime==="nacht"?"rgba(0,0,10,.42)":"rgba(10,25,45,.24)");
  ctx.fillStyle=vig;ctx.fillRect(0,0,W,H);
  // Wetter: Sicht/Dunst, Regen/Schnee, Regen auf der Scheibe
  const vis=weather().vis;
  if(vis<1){const fog=ctx.createLinearGradient(0,0,0,H);fog.addColorStop(0,`rgba(203,213,225,${(1-vis)*.42})`);fog.addColorStop(.55,`rgba(203,213,225,${(1-vis)*.72})`);fog.addColorStop(1,`rgba(203,213,225,${(1-vis)*.28})`);ctx.fillStyle=fog;ctx.fillRect(0,0,W,H);}
  if(save.daytime==="nacht"){ctx.fillStyle="rgba(2,6,23,.24)";ctx.fillRect(0,0,W,H);}
  if(weather().precip>0){
    const n=Math.round(150*weather().precip);
    if(save.weather==="schnee"){ctx.fillStyle="rgba(255,255,255,.92)";for(let i=0;i<n;i++){const x=(hash01(i*4.3)*W+t*(18+S.wind*2)+Math.sin(t*2+i)*18)%W;const y=(hash01(i*8.1)*H+t*(55+i%40))%H;ctx.beginPath();ctx.arc(x,y,1.4+hash01(i)*2.4,0,7);ctx.fill();}}
    else{ctx.strokeStyle="rgba(191,219,254,.62)";ctx.lineWidth=1.3;ctx.beginPath();for(let i=0;i<n;i++){const x=(hash01(i*4.3)*W+t*(S.wind*12))%W;const y=(hash01(i*8.1)*H+t*620)%H;ctx.moveTo(x,y);ctx.lineTo(x-S.wind*.55,y+17);}ctx.stroke();
      if(S.camera===2){for(let i=0;i<55;i++){const x=cockpitW()+hash01(i*6.7)*sceneW();const y=(hash01(i*3.9)*H+t*(18+i%28))%H;const r=1.5+hash01(i)*3.5;
        const dg=ctx.createRadialGradient(x-r*.3,y-r*.3,0,x,y,r);dg.addColorStop(0,"rgba(255,255,255,.9)");dg.addColorStop(.55,"rgba(147,197,253,.38)");dg.addColorStop(1,"rgba(147,197,253,.05)");
        ctx.fillStyle=dg;ctx.beginPath();ctx.ellipse(x,y,r*.75,r*1.25,0,0,7);ctx.fill();}}}
    if(save.weather==="gewitter"&&Math.sin(t*7.3)>0.992){ctx.fillStyle="rgba(255,255,220,.48)";ctx.fillRect(0,0,W,H);}
  }
  drawConfetti(dt);
}

/* ---------------- Ablauf ---------------- */
function startFlight() {
  resetFlight(false);
  flying = true; paused = false;
  $("menu").classList.add("hidden");
  $("pause").classList.add("hidden");
  $("hud").classList.remove("hidden");
  $("cockpit").classList.remove("hidden");
  $("touch-controls").classList.remove("hidden");
  save.flights = (save.flights || 0) + 1; persist(); syncScore();
  if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {});
  updateHUD(); updateMissionBox(); updateChecklist();
  bigMessage(`🛫 ${airport(save.from).name} → ${airport(save.to).name}<br><span style="font-size:.48em">${plane().name} · ${weather().emoji} ${weather().name} · ${daytime().emoji} ${daytime().name} · Checkliste!</span>`, 3000);
  atc(`Tower ${airport(save.from).name}: SkyPilot, Flugplan nach ${airport(save.to).name} bestätigt. Türen und Gurte prüfen.`, 6500);
}
function setPaused(v) {
  if (!flying) return;
  paused = v;
  $("pause").classList.toggle("hidden", !v);
}
function quitToMenu() {
  flying = false; paused = false;
  $("pause").classList.add("hidden");
  $("hud").classList.add("hidden");
  $("cockpit").classList.add("hidden");
  $("touch-controls").classList.add("hidden");
  syncScore(); loadRank();
  $("menu").classList.remove("hidden");
  buildMenu(); resetFlight(true);
}
$("btn-start").addEventListener("click", startFlight);
$("btn-pause").addEventListener("click", () => setPaused(true));
$("btn-camera").addEventListener("click", cycleCamera);
$("btn-resume").addEventListener("click", () => setPaused(false));
$("btn-restart").addEventListener("click", startFlight);
$("btn-quit").addEventListener("click", quitToMenu);

/* ---------------- PWA: Installation ---------------- */
let installPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  $("btn-install").classList.remove("hidden");
});
$("btn-install").addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $("btn-install").classList.add("hidden");
});
window.addEventListener("appinstalled", () => $("btn-install").classList.add("hidden"));
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}


/* ---------------- Konto, Profil, Rangliste ---------------- */
async function api(path, opts) {
  const r = await fetch(path, Object.assign({ headers: { "Content-Type": "application/json" } }, opts || {}));
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Server nicht erreichbar");
  return data;
}
function authHeaders() { return auth && auth.token ? { Authorization: "Bearer " + auth.token } : {}; }
function applyProfile(pr) {
  if (!pr) return;
  save.coins = Math.max(save.coins, pr.coins || 0);
  save.stars = Math.max(save.stars, pr.stars || 0);
  save.flights = Math.max(save.flights || 0, pr.flights || 0);
  save.bestAlt = Math.max(save.bestAlt || 0, pr.bestAlt || 0);
  save.xp = Math.max(save.xp || 0, pr.xp || 0);
  for (const id of pr.completed || []) if (!save.completed.includes(id)) save.completed.push(id);
  persist(); buildMenu(); renderProfile(pr);
}
function renderProfile(pr) {
  const box = $("profile-box");
  if (!auth) { $("auth-logged-out").classList.remove("hidden"); $("auth-logged-in").classList.add("hidden"); return; }
  $("auth-logged-out").classList.add("hidden");
  $("auth-logged-in").classList.remove("hidden");
  const p = pr || {};
  const points = p.points != null ? p.points : save.coins + save.stars * 10 + save.completed.length * 100;
  box.innerHTML = `<span class="pname">✈️ ${escapeHtml(auth.name)}</span><br>` +
    `🏆 ${points} Punkte · 🪙 ${save.coins} Münzen · ⭐ ${save.stars} Sterne<br>` +
    `🎯 ${save.completed.length} Missionen · 🛫 ${save.flights || 0} Flüge · ☁️ Beste Höhe: ${save.bestAlt || 0} m<br>` +
    `🎓 Level ${pilotLevel()} · ${license().name} · ${save.xp||0} XP`;
}
function escapeHtml(t) { return String(t).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
let syncTimer = null;
function syncScore() {
  if (!auth || !auth.token) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      const d = await api("/api/score", { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, authHeaders()),
        body: JSON.stringify({ coins: save.coins, stars: save.stars, completed: save.completed, flights: save.flights || 0, bestAlt: save.bestAlt || 0, xp: save.xp || 0 }) });
      renderProfile(d.profile);
    } catch (e) { /* offline als Gast weiterspielen */ }
  }, 400);
}
async function loadRank() {
  const el = $("rank-list");
  try {
    const d = await api("/api/rank");
    if (!d.rank.length) { el.innerHTML = '<div class="rank-empty">Noch keine Spieler – registriere dich und werde Erster! 🏆</div>'; return; }
    const medals = ["🥇","🥈","🥉"];
    el.innerHTML = d.rank.map((r, i) =>
      `<div class="rank-row ${auth && r.name.toLowerCase() === auth.name.toLowerCase() ? "me" : ""}">
         <span class="rank-pos">${medals[i] || (i + 1) + "."}</span>
         <span class="rank-name">${escapeHtml(r.name)}${auth && r.name.toLowerCase() === auth.name.toLowerCase() ? " (du)" : ""}</span>
         <span class="rank-vals">🎓 Lv.${Math.floor(Math.sqrt((r.xp||0)/90))+1} · 🪙 ${r.coins} · ⭐ ${r.stars} · 🎯 ${r.missions}</span>
         <span class="rank-points">${r.points} Punkte</span>
       </div>`).join("");
  } catch (e) {
    el.innerHTML = '<div class="rank-empty">Rangliste gerade nicht erreichbar (Gast-Modus geht trotzdem).</div>';
  }
}
async function doAuth(kind) {
  const name = $("auth-name").value.trim(), password = $("auth-pass").value;
  const msg = $("auth-msg");
  msg.className = "auth-msg"; msg.textContent = "⏳ Einen Moment …";
  try {
    const d = await api("/api/" + kind, { method: "POST", body: JSON.stringify({ name, password }) });
    auth = { token: d.token, name: d.profile.name };
    try { localStorage.setItem("skypilot-auth", JSON.stringify(auth)); } catch (e) {}
    $("auth-pass").value = "";
    applyProfile(d.profile);
    msg.className = "auth-msg ok";
    msg.textContent = kind === "register" ? "🎉 Konto erstellt – willkommen, " + d.profile.name + "!" : "👋 Willkommen zurück, " + d.profile.name + "!";
    syncScore(); loadRank();
  } catch (e) { msg.textContent = "⚠️ " + e.message; }
}
$("btn-login").addEventListener("click", () => doAuth("login"));
$("btn-register").addEventListener("click", () => doAuth("register"));
$("auth-pass").addEventListener("keydown", e => { if (e.key === "Enter") doAuth("login"); });
$("btn-logout").addEventListener("click", () => {
  auth = null;
  try { localStorage.removeItem("skypilot-auth"); } catch (e) {}
  renderProfile(null); loadRank();
});
async function initAuth() {
  renderProfile(null); loadRank();
  if (auth && auth.token) {
    try { const d = await api("/api/profile", { headers: authHeaders() }); applyProfile(d.profile); }
    catch (e) { auth = null; try { localStorage.removeItem("skypilot-auth"); } catch (err) {} renderProfile(null); }
  }
}

/* ---------------- Haupt-Schleife ---------------- */
buildMenu();
resetFlight(true);
initAuth();
let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const portrait = isPortrait();
  if (flying && !paused && !portrait) {
    update(dt);
  } else if (!flying) {
    // Demo-Flug hinter dem Menü
    S.distance += dt * 42;
    S.alt = 42 + Math.sin(now / 2400) * 7;
    S.roll = Math.sin(now / 3100) * 0.22;
    S.camera = 0; S.engine = true; S.gear = true; S.lights = true;
    spawnAhead();
  }
  render(now / 1000, dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* Querformat-Erkennung: mehrere Signale, weil manche Handy-Browser falsch melden */
let rotateDismissed = false;
function isPortrait() {
  if (rotateDismissed) return false;
  const vv = window.visualViewport;
  const w = Math.max(window.innerWidth, vv ? vv.width : 0);
  const h = Math.min(window.innerHeight, vv ? vv.height : 1e9);
  if (w >= h) return false;
  const type = screen.orientation && screen.orientation.type;
  if (type && type.startsWith("landscape")) return false;
  return true;
}
function updateRotate() {
  document.getElementById("rotate-overlay").classList.toggle("show", isPortrait());
}
document.getElementById("rotate-continue").addEventListener("click", () => {
  rotateDismissed = true; updateRotate(); resize();
});
window.addEventListener("resize", updateRotate);
window.addEventListener("orientationchange", () => setTimeout(updateRotate, 150));
if (screen.orientation) screen.orientation.addEventListener("change", () => setTimeout(updateRotate, 150));
setInterval(updateRotate, 800);
updateRotate();
