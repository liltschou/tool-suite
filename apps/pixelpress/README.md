# PixelPress

Release candidate v2.1 – lokales Browser-Tool für Bildkomprimierung, Formatkonvertierung, Größenänderung, Umbenennung sowie ZIP- und PDF-Export.

## Lokal starten

In PowerShell im Projektordner:

```powershell
npm install
npm run build
python -m http.server 8765 --bind 127.0.0.1 --directory dist
```

http://localhost:8765/ ist Englisch, /de/, /fr/ und /es/ sind weitere Sprachversionen. Die Originaldateien bleiben auf dem Gerät. Wenn npm nicht verfügbar ist, ermöglicht `node scripts/build.cjs --without-heic` einen lokalen Testbuild ohne HEIC-Bibliothek. HEIC ist dann nur in Browsern mit nativem Decoder verfügbar.

## Deployment

- Vercel erhält die statische Ausgabe aus `dist/`. `vercel.json` definiert Installation, Build und Ausgabeordner. Die einzige npm-Abhängigkeit ist die fest versionierte HEIC-Bibliothek `heic-to`, die lokal mit ausgeliefert wird. Sie wird erst bei Bedarf geladen.
- Der Feature-Branch erzeugt eine Preview, die Produktion bleibt bis zum Merge unverändert.
- Webseiten werden aus `scripts/build_pages.py` generiert; nach Textänderungen `python scripts/build_pages.py` ausführen und die erzeugten HTML-Dateien committen.
- Bei Domainwechsel BASE im Generator ändern (Canonical, hreflang, Sitemap) und Seiten neu generieren.
- Die PWA speichert öffentliche App-Ressourcen für Offline-Nutzung. Bei Änderung der App die Cache-Version in sw.js erhöhen. Kein Bild, Dateiname oder Export wird gecacht.
- Analytics bleibt deaktiviert. `assets/config.js` und `assets/privacy.js` bereiten eine optionale, zustimmungsbasierte Integration vor; vor Aktivierung Anbieter, Datenverarbeitung und Einwilligung prüfen.
- Impressum und Datenschutzerklärung sind Entwürfe. Betreiberangaben, konkrete Hosting- und Datenverarbeitungsdetails sowie rechtliche Prüfung müssen vor Veröffentlichung ergänzt werden.

## Prüfungen

```powershell
python scripts/build_pages.py
python scripts/check.py
npm test
npm run build
```

Manuelle Release-Prüfung: verschiedene Bilder, Zielgröße mit und ohne Größenreduktion, HEIC eines Smartphones, Stapelumbenennung mit ZIP, PDF (inkl. HEIC), Desktop- und Mobilansicht, Theme, alle Sprachen, PWA-Installation und Offline-Start. Rechtsangaben vervollständigen. Kein Bild-Upload, kein Tracking. 

Für kommerzielle Nutzung Hosting-Tarif und rechtliche Anforderungen gesondert prüfen.

## v2.2 Preview

- Schnellprofile Web, E-Mail, hohe JPG-Qualität und PNG-Transparenz.
- Drehung/Spiegelung und JPG-Hintergrundfarbe für konvertierte Dateien; Original-PDF-Export bleibt aus Originalen.
- ZIP nur mit konvertierten Dateien; CSV-Bericht mit tatsächlichen Größen, Einsparung, Maße und Zielerreichung (keine Ziel-Erfolgsmeldung ohne Ziel).
- Links zu den anderen Tools über assets/network.js und network-links.js. Die bestätigte Hub-URL wird nach dessen Deployment mit apps/hub/scripts/sync-network.cjs (vom Monorepo-Stammordner) gesetzt.
