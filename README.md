# ✈️ SkyPilot – Flugspiel von vincent.code

Kostenloses Flugspiel als Webseite, **im Querformat** fast wie ein großer
Flugsimulator: Weltkarte mit Flugplanung (Start/Ziel, Route, Entfernung),
Wetter und Tageszeit, Glas-Cockpit mit PFD/MFD, Autopilot (AP/HDG/ALT/VS),
Funk/ATC, Karriere mit XP, Level und Lizenzen, 7 Flugzeuge, Maps,
Missionen, **Profile mit Passwort und Rangliste**. Realistische prozedurale
Grafik mit Satelliten-Boden, Wäldern, Stadt, Bergen, Wasser, Wolken,
Regen auf der Scheibe und Kondensstreifen. Als App installierbar (PWA).

## Starten (lokal testen)

```bash
cd flugspiel
npm install   # nur für die Postgres-Anbindung (pg)
npm start     # = node server.js, Port aus process.env.PORT (Standard 3000)
```

Dann im Browser öffnen: <http://localhost:3000>

## Auf Render veröffentlichen (kostenlos)

SkyPilot braucht wegen der Konten einen **Web Service** (keine Static Site):

1. Repo auf GitHub: `Your-Death-cmd/SkyPilot`
2. Auf [render.com](https://render.com) → **New → Web Service** → Repo auswählen.
3. Runtime: Node · Build Command: `npm install` · **Start Command: `node server.js`**
4. Optional, aber empfohlen: Umgebungsvariable **`DATABASE_URL`** mit der
   Neon-Postgres-Adresse setzen (kostenloser Plan). Dann liegen Konten und
   Rangliste dauerhaft in der Tabelle `skypilot_state` (JSONB).
   Ohne `DATABASE_URL` speichert der Server in `data.json` (auf Render
   nicht dauerhaft – Konten wären nach Neustarts weg).
5. Deployen – Render gibt eine `*.onrender.com`-Adresse mit HTTPS.

> Wichtig: Für „Als App installieren“ (PWA) muss die Seite über **HTTPS**
> oder `localhost` laufen – auf Render ist HTTPS automatisch dabei.

## Profile & Rangliste

- **Registrieren/Anmelden** mit Spielername + Passwort im Hauptmenü.
  Passwörter werden nur gehasht gespeichert (**scrypt mit Salt**), nie im
  Klartext und nie im Frontend angezeigt.
- **Profil:** Name, Punkte, Münzen, Sterne, Missionen, Flüge, beste Höhe –
  Fortschritt wird pro Konto auf dem Server gespeichert.
- **Rangliste:** Top 20 aller Spieler nach Punkten, eigenes Profil markiert.
- **Gast-Spielen** ohne Konto geht immer (Fortschritt dann nur im Browser).
- API: `POST /api/register`, `POST /api/login`, `GET /api/profile`,
  `POST /api/score`, `GET /api/rank` (Anmeldung per Bearer-Token).

## Als App installieren

- **Android/Chrome:** Seite öffnen → „📱 Als App installieren“ im Menü.
- **iPhone/Safari:** Teilen-Symbol → „Zum Home-Bildschirm“.
- Die App startet im **Querformat** (Landscape). Im Hochformat zeigt das
  Spiel „Bitte Handy quer drehen“ und pausiert.

## So spielt man

1. Optional anmelden, dann Flugzeug, Map und Mission auswählen.
2. **Checkliste** (unten rechts): Türen schließen, Gurte anlegen –
   Schalter im Cockpit links umlegen.
3. Roten **MOTOR STARTEN**-Knopf drücken (oder Taste **E**).
4. **Throttle** geben: Schieber ziehen oder **Fn+↑** (Page Up).
5. Bei genug Tempo **Pfeil ↓** – Nase hoch, abheben! **G** = Fahrwerk rein.
6. Durch goldene Ringe ⭕ fliegen, Sterne ⭐ sammeln, Mission schaffen.
7. Landen: Throttle weg (**Fn+↓**), Fahrwerk runter (**G**), sanft aufsetzen.

### PC-Steuerung wie Google Earth Pro Flight Simulator

| Taste | Wirkung |
|---|---|
| Fn+↑ / Page Up | Throttle stärker |
| Fn+↓ / Page Down | Throttle schwächer |
| Pfeil ↓ | Nase hoch / steigen |
| Pfeil ↑ | Nase runter / sinken |
| Pfeil ← → | Rollen / lenken |
| G | Fahrwerk ein-/ausfahren |
| F | Klappen raus/rein |
| , und . | Bremse (am Boden) |
| Leertaste / Esc | Pause |
| E | Motor an/aus |
| L | Lichter an/aus |
| C | Kamera (Cockpit / hinter Flugzeug / weit weg) |

Alle Cockpit-Knöpfe, Schalter, der Throttle-Schieber und das Steuerhorn
lassen sich auch mit Maus oder Finger bedienen. Auf dem Handy gibt es
zusätzlich Touch-Buttons rechts (Cockpit bleibt frei).

## Inhalt

- **Cockpit-Ansicht als Standard** wie im Simulator-Screenshot: Panel links,
  Flugzeug/Startbahn/Tower/Hangar rechts, Checkliste unten rechts.
- **5 Flugzeuge:** Kleinflugzeug, Sportflugzeug, Doppeldecker,
  Wasserflugzeug (landet auf Wasser), Düsenjet.
- **4 Maps:** Tropen-Insel 🏝️, Bergwelt 🏔️, Stadt bei Sonnenuntergang 🌆, Wüste 🏜️.
- **8 Missionen + Freier Flug** mit Münzen- und Sternen-Belohnung.
- Instrumente wie echt: künstlicher Horizont, analoge Tempo-/Höhenanzeige,
  grüne Digitalanzeigen, Statuslampen (grün/rot).

## Dateien

| Datei | Zweck |
|---|---|
| `server.js` | Node-Server ohne Framework: API + statische Dateien |
| `package.json` | Start-Skript (`node server.js`), Abhängigkeit `pg` |
| `index.html` | Seite, Cockpit-Panel, Menüs, Profil/Rangliste |
| `style.css` | Design Querformat, Cockpit, Instrumente |
| `app.js` | Spiel (Physik, Grafik, Missionen, Konto-Anbindung) |
| `manifest.json` | PWA (Querformat, App-Name, Icons) |
| `sw.js` | Service Worker (offline spielen, API wird nicht gecacht) |
| `icon.svg`, `icon-192.png`, `icon-512.png` | App-Icons |
| `data.json` | Nur Fallback-Speicherung ohne `DATABASE_URL` (nicht ins Repo) |
