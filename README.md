# ✈️ SkyPilot – Flugspiel von vincent.code

Ein kostenloses Flugspiel als Webseite: verschiedene Flugzeuge, Maps und
Missionen – im Browser spielbar und als App installierbar (PWA).
Kein Framework, kein Build-Schritt, keine Kosten.

## Starten (lokal testen)

Einfach einen kleinen Webserver im Ordner starten, z. B.:

```bash
cd flugspiel
python3 -m http.server 8000
```

Dann im Browser öffnen: <http://localhost:8000>

> Wichtig: Für „Als App installieren“ (PWA) muss die Seite über
> **HTTPS** oder `localhost` laufen – auf Render ist HTTPS automatisch dabei.

## Auf Render veröffentlichen (kostenlos)

1. Ordner in ein GitHub-Repo hochladen.
2. Auf [render.com](https://render.com) → **New → Static Site** → Repo auswählen.
3. Build Command: leer lassen · Publish Directory: `.` (bzw. der Ordner mit `index.html`).
4. Deployen – fertig. Render gibt dir eine `*.onrender.com`-Adresse mit HTTPS.

## Als App installieren

- **Android/Chrome:** Seite öffnen → Button „📱 Als App installieren“ im Menü
  (oder Browser-Menü → „App installieren“).
- **iPhone/Safari:** Teilen-Symbol → „Zum Home-Bildschirm“.
- Danach läuft SkyPilot wie eine echte App, auch offline.

## So spielt man

1. Im Menü Flugzeug, Map und Mission auswählen.
2. **E** drücken – Motor starten (Checkliste oben rechts abhaken!).
3. **Shift** gedrückt halten – Gas geben, bis das Tempo reicht.
4. **↑ / W** – abheben. **G** – Fahrwerk einfahren.
5. Durch goldene Ringe ⭕ fliegen und Sterne ⭐ sammeln.
6. Landen: Gas weg (**Strg**), Fahrwerk runter (**G**), sanft auf der Bahn aufsetzen.

| Taste | Wirkung |
|---|---|
| E | Motor an/aus |
| Shift / + | Gas geben |
| Strg / − | Gas wegnehmen |
| ↑ ↓ ← → oder WASD | Steuern (hoch/runter/links/rechts) |
| G | Fahrwerk ein-/ausfahren |
| Leertaste | Bremse (am Boden) |
| C | Kamera wechseln (hinten / weit / Cockpit) |
| Esc | Pause / Menü |

Auf dem Handy erscheinen Touch-Buttons für alles.

## Inhalt

- **5 Flugzeuge:** Kleinflugzeug, Sportflugzeug, Doppeldecker,
  Wasserflugzeug (landet auf Wasser), Düsenjet – mit eigenen Werten.
- **4 Maps:** Tropen-Insel 🏝️, Bergwelt 🏔️, Stadt bei Sonnenuntergang 🌆, Wüste 🏜️.
- **8 Missionen + Freier Flug:** Erster Start, Ringe, Sterne, Höhe,
  Landung, Zeitflug, Turbo-Tempo, Große Reise – mit Münzen- und
  Sternen-Belohnung. Fortschritt wird im Browser gespeichert (`localStorage`).
- **HUD** wie im Simulator: Höhe, Tempo, Gas-Balken, Checkliste, Missions-Anzeige.

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Seite und Menüs |
| `style.css` | Design (Handy + PC) |
| `app.js` | Das ganze Spiel (Physik, Grafik, Missionen) |
| `manifest.json` | PWA-Einstellungen (App-Name, Icons) |
| `sw.js` | Service Worker (offline spielen) |
| `icon.svg`, `icon-192.png`, `icon-512.png` | App-Icons |
