# PixelPress

Release candidate v2 (local, not published yet)

Lokales Browser-Tool zur Bildkomprimierung, Formatkonvertierung, ZIP- und PDF-Erstellung.

## Lokal starten

Im Projektordner einen lokalen Webserver starten:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Dann `http://localhost:8765/` (Englisch) bzw. `http://localhost:8765/de/` (Deutsch) aufrufen. Es werden keine Bilder an einen Server übertragen.

## Deployment

Statische Website; kein Build-Schritt auf Vercel und keine zusätzlichen Laufzeit-Abhängigkeiten. `index.html` ist die englische Startseite. Die deutschen Seiten liegen unter `de/`.

## Änderungen

- HTML-Seiten werden aus `scripts/build_pages.py` generiert; nach Textänderungen `python scripts/build_pages.py` ausführen.
- `assets/styles.css`: gemeinsames responsives Design.
- `assets/app.js` und `assets/exports.js`: Browser-Funktionen und Exportlogik.
- `assets/privacy.js` und `assets/config.js`: Datenschutzeinstellungen. Aktuell kein Tracking und keine Consent-Speicherung; kein Analytics-Account oder Script aktivieren.
- Impressum und Datenschutzerklärung sind ausdrücklich Entwürfe. Betreiberangaben, konkrete Hosting- und Datenverarbeitungsdetails sowie rechtliche Prüfung müssen vor dem öffentlichen Release ergänzt werden. Änderungen hierfür im Generator pflegen, danach Seiten neu erzeugen.
- Bei Domainwechsel die Konstante BASE in `scripts/build_pages.py` ändern und Seiten neu generieren (Canonical, hreflang, Sitemap).

## Checks

```powershell
python scripts/build_pages.py
python scripts/check.py
node scripts/check-exports.cjs
```

Vor Produktion: Rechtstexte fertigstellen sowie Funktionstests im echten Browser und auf Mobilgeräten ausführen. Analytics bleibt ausgeschaltet, bis Betreiber und konkrete Verarbeitung rechtlich geprüft sind.
