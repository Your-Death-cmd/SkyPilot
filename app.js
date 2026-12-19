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
  { id:"klein", emoji:"🛩️", name:"Kleinflugzeug", desc:"Leicht zu fliegen – perfekt für den ersten Start.", color:"#f8fafc", accent:"#ef4444", maxSpeed:230, accel:0.55, handling:1.0, takeoff:80, prop:true },
  { id:"sport", emoji:"✈️", name:"Sportflugzeug", desc:"Schnell und wendig für Ringe und Sterne.", color:"#fb923c", accent:"#1e3a8a", maxSpeed:380, accel:0.85, handling:1.4, takeoff:105, prop:true },
  { id:"doppel", emoji:"🛫", name:"Doppeldecker", desc:"Klassiker mit zwei Flügeln, super Kurven.", color:"#facc15", accent:"#b91c1c", maxSpeed:270, accel:0.65, handling:1.55, takeoff:75, prop:true, biplane:true },
  { id:"wasser", emoji:"🦆", name:"Wasserflugzeug", desc:"Mit Schwimmern – landet sogar auf Wasser.", color:"#2dd4bf", accent:"#0f766e", maxSpeed:290, accel:0.7, handling:0.95, takeoff:90, prop:true, floats:true },
  { id:"jet", emoji:"🚀", name:"Düsenjet", desc:"Extrem schnell! Braucht eine lange Startbahn.", color:"#334155", accent:"#38bdf8", maxSpeed:760, accel:1.25, handling:0.8, takeoff:185, prop:false },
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
let save = { plane:"klein", map:"insel", mission:"start", coins:0, stars:0, completed:[] };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && typeof s === "object") save = Object.assign(save, s); } catch (e) {}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
const plane = () => PLANES.find(p => p.id === save.plane) || PLANES[0];
const map = () => MAPS.find(m => m.id === save.map) || MAPS[0];
const mission = () => MISSIONS.find(m => m.id === save.mission) || MISSIONS[0];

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
  $("menu-stats").textContent = `⭐ ${save.stars} Sterne  ·  🪙 ${save.coins} Münzen  ·  🎯 ${done}/${total} Missionen`;
  $("hud-stars").textContent = `⭐ ${save.stars}   🪙 ${save.coins}`;
}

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
    missionDone:false, camera:0, flaps:false, shake:0, gearCycled:false, tookOff:false,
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
      if (Math.random() < 0.85) objects.push({ type:"scenery", z: z + Math.random()*50, x: side*(42 + Math.random()*95), seed: Math.random(), taken:false });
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

/* ---------------- Eingaben ---------------- */
const keys = {};
function toggleEngine() {
  if (!flying || paused) return;
  S.engine = !S.engine;
  toast(S.engine ? "🟢 Motor läuft! Jetzt Throttle geben (Shift / Throttle +)" : "🔴 Motor aus");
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
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (["arrowup","arrowdown","arrowleft","arrowright"," ","pageup","pagedown"].includes(k)) e.preventDefault();
  keys[k] = true;
  if (e.repeat) return;
  if (k === "e") toggleEngine();
  if (k === "g") toggleGear();
  if (k === "c") cycleCamera();
  if ((k === "escape" || k === " ") && flying) setPaused(!paused);
  if (k === "f" && flying && !paused) { S.flaps = !S.flaps; toast(S.flaps ? "🪽 Klappen raus – langsamer fliegen" : "🪽 Klappen rein"); }
  if (k === "enter" && !flying) startFlight();
});
window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
function cycleCamera() {
  if (!flying) return;
  S.camera = (S.camera + 1) % 3;
  toast(["📷 Kamera: Hinter dem Flugzeug","📷 Kamera: Weit weg","📷 Kamera: Cockpit"][S.camera], 1500);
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
$("touch-engine").addEventListener("click", toggleEngine);
$("touch-gear").addEventListener("click", toggleGear);
const brakeBtn = $("touch-brake");
brakeBtn.addEventListener("pointerdown", e => { e.preventDefault(); keys["brake"] = true; brakeBtn.classList.add("active"); });
["pointerup","pointerleave","pointercancel"].forEach(ev =>
  brakeBtn.addEventListener(ev, () => { keys["brake"] = false; brakeBtn.classList.remove("active"); }));
function input(name) {
  switch (name) {
    case "up": return keys["arrowdown"] || keys["w"] || keys["up"]; // Google Earth Pro: Pfeil runter = Nase hoch
    case "down": return keys["arrowup"] || keys["s"] || keys["down"]; // Google Earth Pro: Pfeil hoch = Nase runter
    case "left": return keys["arrowleft"] || keys["a"] || keys["left"];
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
  setCheck("check-doors", true);
  setCheck("check-engine", S.engine);
  setCheck("check-throttle", S.throttle > 0.45);
  setCheck("check-takeoff", S.tookOff);
  setCheck("check-gear", S.gearCycled);
}
function missionProgress() {
  const m = mission();
  switch (m.id) {
    case "start": return [S.tookOff ? 1 : 0, m.target, S.tookOff ? "Abgehoben!" : "Motor an (E), Voll-Throttle, dann ↑"];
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
      save.stars += 3;
    } else {
      save.coins += Math.round(m.reward / 4);
      save.stars += 1;
    }
    persist(); buildMenu();
    bigMessage(`🎉 Mission geschafft!<br><span style="font-size:.55em">${m.emoji} ${m.name} · +🪙 ${firstTime ? m.reward : Math.round(m.reward/4)} · +⭐ ${firstTime ? 3 : 1}</span>`);
    launchConfetti();
  }
  updateMissionBox();
}

/* ---------------- Physik ---------------- */
function update(dt) {
  const p = plane();
  S.flightTime += dt;
  // Throttle
  if (input("throttleUp")) S.throttle = Math.min(1, S.throttle + dt * 0.55);
  if (input("throttleDown")) S.throttle = Math.max(0, S.throttle - dt * 0.55);
  if (!S.engine && S.throttle > 0 && S.speed < 1) { /* Throttle ohne Motor bringt nichts */ }
  // Tempo
  // In der Luft gleitet das Flugzeug weiter (wird nie komplett langsam)
  const target = Math.max(S.engine ? S.throttle * p.maxSpeed : 0, S.airborne ? p.takeoff * 0.85 : 0);
  const rate = (target > S.speed ? 42 * p.accel + 18 : 30) ;
  S.speed += Math.max(-rate * dt, Math.min(rate * dt, target - S.speed));
  if (input("brake") && !S.airborne) S.speed = Math.max(0, S.speed - 75 * dt);
  if (!S.airborne && Math.abs(S.x) > 26) S.speed = Math.max(0, S.speed - 14 * dt); // Gras bremst
  S.speed = Math.max(0, S.speed);
  S.maxSpeed = Math.max(S.maxSpeed, S.speed);
  // Steuern
  const pitchIn = (input("up") ? 1 : 0) - (input("down") ? 1 : 0);
  const rollIn = (input("right") ? 1 : 0) - (input("left") ? 1 : 0);
  S.pitch += (pitchIn - S.pitch) * Math.min(1, dt * 5);
  S.roll += (rollIn - S.roll) * Math.min(1, dt * 5);
  const steerPower = p.handling * (S.airborne ? 26 + S.speed * 0.10 : Math.min(S.speed * 0.35, 16));
  S.x += S.roll * steerPower * dt;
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
    if (lift < 0) vy += lift * 0.22; // zu langsam = sinken (Strömungsabriss)
    if (!S.gear) vy += 1.2;
    S.vy += (vy - S.vy) * Math.min(1, dt * 3.5);
    S.vy = Math.max(-32, Math.min(34, S.vy));
    S.alt += S.vy * dt;
    S.maxAlt = Math.max(S.maxAlt, S.alt);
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
        else { S.starsGot++; save.stars += 1; save.coins += 3; toast(`⭐ Stern! (${S.starsGot}) +🪙3`, 1600); }
        persist(); $("hud-stars").textContent = `⭐ ${save.stars}   🪙 ${save.coins}`;
      }
    }
  }
  S.shake = Math.max(0, S.shake - dt * 2);
  if (S.airborne && S.speed < p.takeoff * 0.82 && S.alt > 12) toast("⚠️ Zu langsam! Mehr Throttle geben!", 900);
  updateHUD(); updateChecklist(); checkMission();
}
function touchDown() {
  const p = plane();
  const onRunway = Math.abs(S.x) < 26;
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
    bigMessage("🛬 Sanfte Landung!<br><span style='font-size:.5em'>Gut gemacht, Pilot!</span>", 2800);
    save.coins += 20; persist(); buildMenu();
  } else if (!onRunway) {
    toast(p.floats ? "🌊 Wasserlandung! Das geht mit Schwimmern." : "🌿 Landung im Gras – Bahn ist in der Mitte.");
    if (p.floats && map().id === "insel") { S.landed = true; }
  }
  updateChecklist();
}
function updateHUD() {
  $("hud-alt").textContent = Math.round(S.alt) + " m";
  $("hud-speed").textContent = Math.round(S.speed) + " km/h";
  $("throttle-fill").style.width = Math.round(S.throttle * 100) + "%";
  $("hud-engine").textContent = S.engine ? "🟢 Motor läuft" : "🔴 Motor aus (E)";
  $("hud-gear").textContent = S.gear ? "🛬 Fahrwerk unten" : "✈️ Fahrwerk oben (G)";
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
function project(worldX, worldY, dz, horizon) {
  const focal = H * 1.05;
  const scale = focal / (dz + 45);
  return {
    x: W/2 + (worldX - S.x * 0.72) * scale,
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
  const hgt = (m.object === "building" ? 34 + o.seed * 55 : 13 + o.seed * 10) * s;
  if (hgt < 2) return;
  ctx.save(); ctx.translate(base.x, base.y);
  if (m.object === "building") {
    const wdt = 17 * s;
    ctx.fillStyle = ["#475569","#64748b","#7c5c4c","#546e7a"][Math.floor(o.seed*4)%4];
    ctx.fillRect(-wdt/2, -hgt, wdt, hgt);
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
  // Leitwerk
  ctx.fillStyle = p.accent;
  ctx.beginPath(); ctx.moveTo(-5*u, 24*u); ctx.lineTo(0, -2*u); ctx.lineTo(5*u, 24*u); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-52*u, 40*u); ctx.lineTo(-8*u, 30*u); ctx.lineTo(8*u, 30*u); ctx.lineTo(52*u, 40*u);
  ctx.lineTo(48*u, 48*u); ctx.lineTo(-48*u, 48*u); ctx.closePath(); ctx.fill();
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
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
function render(t, dt) {
  const m = map();
  const horizon = H * 0.44 + S.pitch * H * 0.045 + Math.min(S.alt * 0.05, 55);
  const shakeX = S.shake ? (Math.random()-0.5) * 16 * S.shake : 0;
  const shakeY = S.shake ? (Math.random()-0.5) * 12 * S.shake : 0;
  ctx.save(); ctx.translate(shakeX, shakeY);
  // Himmel
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 2);
  sky.addColorStop(0, m.skyTop); sky.addColorStop(1, m.skyBot);
  ctx.fillStyle = sky; ctx.fillRect(-20, -20, W + 40, horizon + 22);
  // Sonne
  const sunX = W * 0.8 - S.x * 1.2, sunY = H * 0.15;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 110);
  sunGlow.addColorStop(0, m.sun); sunGlow.addColorStop(0.35, "rgba(255,240,180,.55)"); sunGlow.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = sunGlow; ctx.beginPath(); ctx.arc(sunX, sunY, 110, 0, 7); ctx.fill();
  ctx.fillStyle = m.sun; ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, 7); ctx.fill();
  // Wolken
  ctx.fillStyle = "rgba(255,255,255,.88)";
  for (const c of clouds) {
    let dz = (c.z - (S.distance % 3000) + 3000) % 3000;
    const scale = 900 / (dz + 260);
    const cx = W/2 + c.x * W * 0.75 - S.x * scale * 2;
    const cy = horizon - 40 - c.y * H * 0.75 + S.alt * scale * 0.35;
    const r = 26 * c.s * scale;
    if (r < 2 || cy > horizon) continue;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.7, r * 0.62, 0, 0, 7);
    ctx.ellipse(cx - r, cy + r*0.15, r, r * 0.5, 0, 0, 7);
    ctx.ellipse(cx + r, cy + r*0.12, r * 1.1, r * 0.55, 0, 0, 7);
    ctx.fill();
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
  // Boden / Wasser
  ctx.fillStyle = m.id === "insel" ? m.water : m.ground;
  ctx.fillRect(-20, horizon, W + 40, H - horizon + 20);
  // Bodenstreifen (Bewegungsgefühl)
  const segLen = 90, segOff = S.distance % (segLen * 2);
  for (let i = 0; i < 34; i++) {
    const dz1 = i * segLen - segOff, dz2 = dz1 + segLen;
    if (dz2 < 0) continue;
    const y1 = project(0, 0, Math.max(dz1, 0), horizon).y;
    const y2 = project(0, 0, dz2, horizon).y;
    if (y2 > H + 80) continue;
    ctx.fillStyle = i % 2 ? m.ground : m.groundAlt;
    if (m.id === "insel") {
      // Landstreifen in der Mitte, Wasser an den Seiten
      const l1 = project(-150, 0, Math.max(dz1,0), horizon), r1 = project(150, 0, Math.max(dz1,0), horizon);
      const l2 = project(-150, 0, dz2, horizon), r2 = project(150, 0, dz2, horizon);
      ctx.beginPath(); ctx.moveTo(l1.x, y1); ctx.lineTo(r1.x, y1); ctx.lineTo(r2.x, y2); ctx.lineTo(l2.x, y2); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillRect(-20, Math.min(y1, y2), W + 40, Math.abs(y1 - y2) + 1);
    }
  }
  // Startbahn
  const nearL = project(-17, 0, -6, horizon), nearR = project(17, 0, -6, horizon);
  const farL = project(-17, 0, 2800, horizon), farR = project(17, 0, 2800, horizon);
  ctx.fillStyle = "#3f4756";
  ctx.beginPath(); ctx.moveTo(nearL.x, nearL.y); ctx.lineTo(nearR.x, nearR.y);
  ctx.lineTo(farR.x, farR.y); ctx.lineTo(farL.x, farL.y); ctx.closePath(); ctx.fill();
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
    ctx.beginPath(); ctx.ellipse(W/2, Math.min(g.y, H - 26), 92 - S.alt*0.35, 15, 0, 0, 7); ctx.fill();
  }
  // Flugzeug
  if (S.camera !== 2) {
    const size = S.camera === 1 ? Math.min(W, H) * 0.30 : Math.min(W, H) * 0.46;
    const bob = S.airborne ? Math.sin(t * 2.2) * 4 : (S.speed > 5 ? Math.sin(t * 26) * Math.min(3, S.speed/60) : 0);
    drawPlane(W/2 + S.roll * 14, H * 0.74 - S.pitch * 20 + bob, size, t);
  } else {
    // Cockpit-Rahmen
    ctx.strokeStyle = "rgba(15,23,42,.9)"; ctx.lineWidth = Math.max(14, W * 0.035);
    ctx.beginPath(); ctx.ellipse(W/2, H * 1.08, W * 0.62, H * 0.62, 0, Math.PI, 2 * Math.PI); ctx.stroke();
    ctx.fillStyle = "rgba(8,20,40,.92)";
    ctx.beginPath(); ctx.ellipse(W/2, H * 1.16, W * 0.58, H * 0.42, 0, Math.PI, 2 * Math.PI); ctx.fill();
  }
  // Tempo-Linien
  if (S.speed > 300) {
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + t * 0.7;
      const r1 = Math.min(W,H) * (0.34 + ((i*37 + Math.floor(t*9)) % 10) / 55);
      ctx.beginPath();
      ctx.moveTo(W/2 + Math.cos(a)*r1, H/2 + Math.sin(a)*r1);
      ctx.lineTo(W/2 + Math.cos(a)*(r1+42), H/2 + Math.sin(a)*(r1+42));
      ctx.stroke();
    }
  }
  ctx.restore();
  drawConfetti(dt);
}

/* ---------------- Ablauf ---------------- */
function startFlight() {
  resetFlight(false);
  flying = true; paused = false;
  $("menu").classList.add("hidden");
  $("pause").classList.add("hidden");
  $("hud").classList.remove("hidden");
  $("touch-controls").classList.remove("hidden");
  updateHUD(); updateMissionBox();
  bigMessage(`🛫 ${plane().name} auf ${map().name}<br><span style="font-size:.48em">E drücken: Motor starten!</span>`, 2600);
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
  $("touch-controls").classList.add("hidden");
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

/* ---------------- Haupt-Schleife ---------------- */
buildMenu();
resetFlight(true);
let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (flying && !paused) {
    update(dt);
  } else if (!flying) {
    // Demo-Flug hinter dem Menü
    S.distance += dt * 42;
    S.alt = 55 + Math.sin(now / 2400) * 9;
    S.roll = Math.sin(now / 3100) * 0.35;
    spawnAhead();
  }
  render(now / 1000, dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
