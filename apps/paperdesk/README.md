# PaperDesk — Private PDF editor

Eigenständiges Browserprojekt (Arbeitstitel PaperDesk), getrennt von PixelPress. Keine Accounts, kein Backend, kein Upload, keine Analytics. Alle Dateien und Bearbeitungen werden im Arbeitsspeicher dieses Browser-Tabs gehalten.

## Starten

Node.js 20 oder neuer empfohlen. Im Projektordner:

```powershell
npm install
npm run build
npm start
```

Danach http://127.0.0.1:8766/ öffnen. Die Vorschau besteht aus statischen Dateien; der Build liefert PDF.js und PDF-Lib einschließlich Worker, Schriftressourcen und CMaps von derselben Origin aus. Keine CDN-Skripte oder Übertragung von Dokumenten.

Wenn die Abhängigkeiten aufgrund einer Netzwerkbeschränkung fehlen, startet `npm start` die Quellcode-Vorschau. Leere Seiten, Layout und Bearbeitungsobjekte lassen sich ausprobieren; PDF-Import und -Export benötigen die Bibliotheken. Für Produktion muss der reguläre Build erfolgreich sein.

## Funktionen

- PDFs öffnen, weitere Dateien hinzufügen (zusammenführen), Drag-and-drop.
- Leere A4-Seiten einfügen, Seiten auswählen, per Drag-and-drop oder Pfeilaktionen umsortieren, duplizieren, um 90° drehen, löschen.
- Auswahl getrennt als PDF exportieren; alle Seiten als neue PDF speichern.
- Texte hinzufügen und bearbeiten (Schriftfamilie, Größe, Fett, Kursiv, Unterstreichung, Ausrichtung, Farbe, Deckkraft).
- Horizontale vorhandene Textläufe aus der PDF-Vorschau auswählen und visuell ersetzen.
- Freihandzeichnung, Markierungen, Rechtecke, Ellipsen, Linien und visuelle Abdeckungen.
- Bilder einfügen, verschieben, skalieren, kopieren; Unterschriften zeichnen, tippen oder als eigenes Bild einfügen.
- Alle eingefügten Elemente auswählen, verschieben, skalieren, löschen, nach vorne bringen, kopieren; Undo/Redo.
- Zoom, Seitenvorschau, mobile Ansicht, englische und deutsche Oberfläche.

## Bewusste Grenzen

- Bestehende PDF-Texte werden bei der Ersetzungsfunktion überdeckt, nicht aus dem PDF-Inhaltsstrom entfernt. **Keine sichere Schwärzung!** Der darunterliegende Text kann weiterhin auffindbar sein. Kein vollständiger Word-artiger Inhaltseditor, kein OCR.
- Neue Textobjekte werden wenn möglich als PDF-Text geschrieben (Standard-PDF-Schriften). Nicht von diesen Fonts unterstützte Zeichen und unterstrichene Texte werden als visuelle Bildobjekte exportiert; Originalseiten selbst bleiben kopierte PDF-Inhalte.
- Sichtbare Unterschriften, keine zertifikatsbasierte digitale Signatur oder Identitätsprüfung. Eine vorhandene digitale Signatur wird durch Bearbeitung/Kopie nicht erhalten.
- Interaktive Formulare, Links, Lesezeichen, Zugänglichkeitstags und andere dokumentweite Metadaten können durch Kopieren von PDF-Seiten verloren gehen. Keine Garantie für perfekte Wiedergabe komplexer PDFs.
- Kein Passwort-/verschlüsselter PDF-Support. Schutz wird nicht umgangen. Maximal 100 MB pro PDF, 250 MB für importierte PDFs pro Arbeitsbereich und 500 Seiten. Speicherbedarf komplexer Dokumente hängt vom Gerät ab.
- Bearbeitungen befinden sich ausschließlich im RAM; vor dem Schließen herunterladen.
- Öffentliche Veröffentlichung: Namen/Markenverfügbarkeit, Lizenzhinweise der Bibliotheken, Impressum und tatsächliche Datenschutzhinweise prüfen. Der Name ist ein Arbeitstitel.
- Falls eine spätere kommerzielle Nutzung vorgesehen ist, Hosting-Tarif separat prüfen.

## Tests

```powershell
npm test
npm run build
```

Automatisierte Modelltests, DOM-ID-Checks und ein Mock-DOM-Ablauftest; bei installierter PDF-Lib zusätzlich ein PDF-Kopier-/Roundtrip-Test. Vor Freigabe mit realen PDFs prüfen: mehrseitiger Import, mehrere PDFs, Seiten mit Drehung und Cropbox, kopierte und extrahierte Seiten, Signatur, Bilder, deutsche Sonderzeichen, Textüberlagerung und exportierte Seiten. Mobil und Desktop prüfen. Die Integration kann erst mit den installierten Abhängigkeiten getestet werden.

## Hosting

`vercel.json` definiert den statischen Build und eine Content Security Policy. Das gemeinsame GitHub-Repository tool-suite in Vercel importieren und apps/paperdesk als Root Directory festlegen. Vercel baut `dist/`. Kein Backend, keine Environment Variables nötig.

## Hub & page tools preview

- Seitenbereiche wie 1,3-5,8 markieren, danach alle bestehenden Auswahlaktionen verwenden.
- Seitennummern und textbasierte Wasserzeichen auf allen oder ausgewählten Seiten in einem einzigen Undo-Schritt einfügen. Sie sind normale bearbeitbare Textobjekte; rotierte Textmarkierungen werden visuell exportiert. Keine sichere Schwärzung oder Kopierschutz.
- Link zu PixelPress in der Statusleiste; Hub-Link nach bestätigter Hub-URL.

## PDF-Formulare

Interaktive AcroForm-Felder werden erkannt; Textfelder, Checkboxen, Radio-Buttons und Auswahllisten können über den Formular-Dialog lokal bearbeitet werden. Bei Export eines vollständigen Dokuments in Originalreihenfolge bleibt das Formular interaktiv. Beim Zusammenführen, Extrahieren oder Umsortieren werden Formulare vor dem Kopieren der Seiten flach gerendert. XFA, Formular-OCR, digitale Zertifikatssignaturen und komplexe PDF-Spezialfälle sind nicht Teil dieser Funktion.
