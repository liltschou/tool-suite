"""Generate crawlable English/German static pages. No runtime framework."""
from pathlib import Path
from html import escape
import json

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://pixelpress-ebon.vercel.app"
BRAND = "PixelPress"
TOOLS = {'compress': [['Compress images online', 'Bilder online komprimieren', 'Compresser des images en ligne', 'Comprimir imágenes en línea'], ['Set a maximum file size, for example 500 KB. PixelPress adjusts quality and optionally dimensions, then checks the actual result.', 'Lege eine maximale Dateigröße fest, etwa 500 KB. PixelPress passt Qualität und bei Bedarf Abmessungen an und prüft das tatsächliche Ergebnis.', 'Fixez une taille maximale, par exemple 500 Ko. PixelPress ajuste la qualité et les dimensions si nécessaire, puis vérifie la taille réelle.', 'Fija un tamaño máximo, por ejemplo 500 KB. PixelPress ajusta calidad y dimensiones si hace falta y comprueba el resultado.']], 'resize': [['Resize images online', 'Bilder online verkleinern', 'Redimensionner des images en ligne', 'Redimensionar imágenes en línea'], ['Specify a width, height or both. Preserve aspect ratio by default, or explicitly allow stretching and upscaling.', 'Gib Breite, Höhe oder beides an. Standardmäßig bleiben die Proportionen erhalten; Verzerren und Hochskalieren sind optional.', 'Indiquez une largeur, une hauteur ou les deux. Les proportions sont conservées par défaut ; l’étirement et l’agrandissement sont facultatifs.', 'Indica ancho, alto o ambos. Por defecto se conservan las proporciones; puedes permitir deformación y ampliación.']], 'heic-to-jpg': [['Convert HEIC to JPG', 'HEIC in JPG umwandeln', 'Convertir HEIC en JPG', 'Convertir HEIC a JPG'], ['Select HEIC or HEIF photos and convert them into broadly compatible JPG files directly on your device. Unsupported HEIC variants may fail.', 'Wähle HEIC- oder HEIF-Fotos und konvertiere sie direkt auf deinem Gerät in kompatible JPG-Dateien. Nicht unterstützte HEIC-Varianten können fehlschlagen.', 'Sélectionnez des photos HEIC ou HEIF et convertissez-les en JPG sur votre appareil. Certaines variantes HEIC peuvent échouer.', 'Selecciona fotos HEIC o HEIF y conviértelas a JPG en tu dispositivo. Algunas variantes HEIC pueden fallar.']], 'jpg-to-webp': [['Convert JPG to WebP', 'JPG in WebP umwandeln', 'Convertir JPG en WebP', 'Convertir JPG a WebP'], ['Convert JPEG photos into WebP, adjusting quality for smaller files suitable for websites. Compare before downloading.', 'Konvertiere JPEG-Fotos in WebP und passe die Qualität für kleinere Webdateien an. Vergleiche vor dem Download.', 'Convertissez les photos JPEG en WebP et ajustez la qualité pour des fichiers web plus petits. Comparez avant de télécharger.', 'Convierte fotos JPEG a WebP y ajusta la calidad para archivos web más pequeños. Compara antes de descargar.']], 'webp-to-jpg': [['Convert WebP to JPG', 'WebP in JPG umwandeln', 'Convertir WebP en JPG', 'Convertir WebP a JPG'], ['Convert WebP images to JPEG for compatibility with other software. Transparent pixels become white.', 'Konvertiere WebP-Bilder für kompatiblere Dateien in JPEG. Transparente Pixel werden weiß.', 'Convertissez les images WebP en JPEG pour la compatibilité. Les pixels transparents deviennent blancs.', 'Convierte imágenes WebP a JPEG para mejorar la compatibilidad. Los píxeles transparentes se vuelven blancos.']], 'images-to-pdf': [['Convert images to PDF', 'Bilder als PDF speichern', 'Convertir des images en PDF', 'Convertir imágenes a PDF'], ['Load and reorder your images, then choose the number of images per A4 page and download a PDF. Select one PDF per folder if needed.', 'Lade und sortiere deine Bilder, wähle Bilder pro A4-Seite und lade eine PDF herunter. Optional erhält jeder Ordner eine eigene PDF.', 'Chargez et réorganisez les images, choisissez le nombre par page A4 puis téléchargez un PDF. Un PDF par dossier est possible.', 'Carga y ordena las imágenes, elige cuántas por página A4 y descarga un PDF. Puedes crear un PDF por carpeta.']]}
LANGUAGES = ("en", "de", "fr", "es")
KEYS = json.loads((ROOT/"scripts/legacy_keys.json").read_text(encoding="utf-8"))
ROWS = [line.split("\t") for line in (ROOT/"scripts/legacy_translations.tsv").read_text(encoding="utf-8").splitlines()]
assert len(KEYS) == len(ROWS) and all(len(row)==2 for row in ROWS)
TRANSLATIONS = dict(zip(KEYS, ROWS))
def prefix(lang):
    return "/" if lang == "en" else f"/{lang}/"

def build(lang):
    de = lang == "de"
    def t(en, german, french=None, spanish=None):
        pair = TRANSLATIONS.get(en, (french or en, spanish or en))
        return escape({"en":en,"de":german,"fr":french or pair[0],"es":spanish or pair[1]}[lang], quote=True)
    home = prefix(lang)
    title = t("PixelPress – Free Online Image Compressor & Converter", "PixelPress – Bilder online komprimieren & konvertieren")
    description = t("Compress, resize and convert JPG, PNG and WebP images, export image folders as ZIP or PDF, privately in your browser.", "JPG, PNG und WebP komprimieren, verkleinern und konvertieren. Bilder und Ordner als ZIP oder PDF exportieren – lokal im Browser.")
    def head(page_title, desc, path, legal=False):
        alternate_en = "/" + path[len(home):]
        alternates = "\n".join(f'<link rel="alternate" hreflang="{locale}" href="{BASE}{prefix(locale)}{alternate_en[1:]}">' for locale in LANGUAGES)
        return f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{page_title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#f6f7fb">
<meta name="robots" content="{'noindex,follow' if legal else 'index,follow'}">
<link rel="canonical" href="{BASE}{path}">
{alternates}
<link rel="alternate" hreflang="x-default" href="{BASE}{alternate_en}">
<meta property="og:type" content="website">
<meta property="og:title" content="{page_title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{BASE}{path}">
<meta property="og:site_name" content="{BRAND}">
<meta property="og:locale" content="{dict(en='en_US',de='de_DE',fr='fr_FR',es='es_ES')[lang]}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/styles.css">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/assets/icon-192.png">
<script src="/assets/theme.js"></script>
<script defer src="/assets/pwa.js"></script>
<script defer src="/assets/config.js"></script>
<script defer src="/assets/privacy.js"></script>
<script defer src="/assets/network.js"></script><script defer src="/assets/network-links.js"></script>
</head>'''
    def header(page=""):
        suffix = page
        return f'''
<body>
<a href="#main" class="skip">{t("Skip to content","Zum Inhalt springen")}</a>
<header class="site-header"><div class="header-inner">
<a class="brand" href="{home}"><span class="logo" aria-hidden="true">p</span><span>pixelpress</span></a>
<div class="header-actions"><span class="private-badge"><span aria-hidden="true">●</span> {t("Local processing","Lokale Verarbeitung")}</span>
<button id="themeToggle" class="theme-toggle" type="button" aria-label="{t("Toggle dark mode","Dunkelmodus umschalten","Changer le thème sombre","Cambiar modo oscuro")}" aria-pressed="false">☾</button>
<nav class="language" aria-label="{t("Language","Sprache")}">{''.join(f'<a href="{prefix(locale)}{suffix}" lang="{locale}" hreflang="{locale}" {"aria-current=page" if locale==lang else ""}>{locale.upper()}</a>' for locale in LANGUAGES)}</nav></div>
</div></header>'''
    def footer():
        return f'''
<footer class="footer"><div><strong>pixelpress</strong><span>{t("Private image tools.","Private Bildwerkzeuge.")}</span></div><nav aria-label="{t("Legal","Rechtliches")}"><a data-network-link="hub" hidden>Tools</a><a data-network-link="paperdesk" hidden>PaperDesk</a><a href="{home}privacy.html">{t("Privacy","Datenschutz")}</a><a href="{home}imprint.html">{t("Legal notice","Impressum")}</a><button type="button" class="text-button" data-privacy-settings>{t("Privacy settings","Datenschutzeinstellungen")}</button><button type="button" class="text-button" id="installApp" hidden>{t("Install app","App installieren","Installer l’application","Instalar aplicación")}</button></nav></footer>
<dialog id="privacyDialog" class="privacy-dialog" aria-labelledby="privacyTitle">
<h2 id="privacyTitle">{t("Privacy settings","Datenschutzeinstellungen")}</h2><p id="privacyDescription"></p>
<div class="privacy-actions"><button type="button" class="secondary" id="rejectAnalytics">{t("Reject optional analytics","Optionale Analyse ablehnen")}</button><button type="button" class="secondary" id="allowAnalytics">{t("Allow optional analytics","Optionale Analyse erlauben")}</button><button type="button" class="text-button" id="closePrivacy">{t("Close","Schließen")}</button></div>
<a href="{home}privacy.html">{t("Read our privacy notice","Datenschutzhinweise lesen")}</a></dialog>
<section id="consentBanner" class="consent-banner" hidden aria-labelledby="consentTitle"><div><h2 id="consentTitle">{t("Optional web analytics","Optionale Webanalyse")}</h2><p>{t("We would like to measure visits to improve this site. No image contents or filenames are sent. You can refuse and still use all tools.","Wir möchten Besuche messen, um die Website zu verbessern. Bildinhalte und Dateinamen werden nicht übertragen. Alle Werkzeuge bleiben auch bei Ablehnung verfügbar.")}</p><a href="{home}privacy.html">{t("Privacy details","Datenschutzhinweise")}</a></div><div class="consent-actions"><button class="secondary" id="bannerReject">{t("Reject","Ablehnen")}</button><button class="secondary" id="bannerAccept">{t("Allow analytics","Analyse erlauben")}</button></div></section>
</body></html>'''
    page = head(title, description, home) + header() + f'''
<main id="main" class="main">
<section class="intro"><h1>{t("Image tools,","Bildwerkzeuge,")} <span>{t("made simple.","einfach gemacht.")}</span></h1><p>{t("Compress, convert and resize images. Create ZIP archives and PDFs without uploading your files.","Bilder komprimieren, konvertieren und verkleinern. ZIP-Archive und PDFs erstellen – ohne Datei-Upload.")}</p></section>
<div class="workspace">
<section class="drop card" id="drop" aria-labelledby="dropTitle">
<div class="upload-mark" aria-hidden="true">↑</div><h2 id="dropTitle">{t("Drop your images here","Bilder hier ablegen")}</h2>
<p>{t("Drag and drop, choose files or import a folder.","Dateien hineinziehen, auswählen oder einen Ordner importieren.")}</p>
<div class="upload-buttons"><button class="primary" id="choose" type="button">{t("Choose images","Bilder auswählen")}</button><button class="secondary" id="chooseFolder" type="button">{t("Choose folder","Ordner auswählen")}</button></div>
<input id="files" type="file" accept=".jpg,.jpeg,.png,.webp,.avif,.bmp,.heic,.heif,image/*" multiple hidden><input id="folderFiles" type="file" webkitdirectory multiple hidden>
<small>JPG · PNG · WebP · AVIF · BMP · HEIC · {t("up to 40 MB per image","bis 40 MB pro Bild")}</small>
<p class="note">{t("Folder import includes subfolders. Only supported images are included in exports.","Der Ordnerimport umfasst Unterordner. Exporte enthalten nur unterstützte Bilder.")}</p>
</section>
<section class="settings card" aria-labelledby="settingsTitle"><h2 id="settingsTitle">{t("Compression & conversion","Komprimierung & Konvertierung")}</h2>
<div class="field"><label for="quickPreset">{t("Quick settings","Schnelleinstellungen","Réglages rapides","Ajustes rápidos")}</label><select id="quickPreset"><option value="">{t("Custom settings","Eigene Einstellungen","Réglages personnalisés","Ajustes personalizados")}</option><option value="web">{t("Web · WebP, 1280 px","Web · WebP, 1280 px","Web · WebP, 1280 px","Web · WebP, 1280 px")}</option><option value="email">{t("Email · JPG, max. 500 KB","E-Mail · JPG, max. 500 KB","E-mail · JPG, max. 500 Ko","Correo · JPG, máx. 500 KB")}</option><option value="detail">{t("High quality · JPG, original size","Hohe Qualität · JPG, Originalgröße","Haute qualité · JPG, taille originale","Alta calidad · JPG, tamaño original")}</option><option value="alpha">{t("Transparency · PNG","Transparenz · PNG","Transparence · PNG","Transparencia · PNG")}</option></select></div>
<div class="field"><label for="format">{t("Output format","Ausgabeformat")}</label><select id="format"><option value="image/webp">{t("WebP · recommended","WebP · empfohlen")}</option><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select></div>
<div class="field"><label for="quality">{t("Quality","Qualität")} <output id="qvalue" for="quality">80%</output></label><input id="quality" type="range" min="10" max="100" value="80"><small id="qhint"></small></div>
<div class="field" id="presetDimensions"><label for="size">{t("Maximum edge length","Maximale Kantenlänge")}</label><select id="size"><option value="0">{t("Keep original size","Originalgröße behalten")}</option><option value="2560">2560 px</option><option value="1920">1920 px · Full HD</option><option value="1280">1280 px</option><option value="800">800 px</option></select><small>{t("Aspect ratio is preserved. No upscaling.","Seitenverhältnis bleibt erhalten. Kein Hochskalieren.")}</small></div>
<div class="field"><label for="dimensionMode">{t("Dimensions","Bildabmessungen","Dimensions","Dimensiones")}</label><select id="dimensionMode"><option value="preset">{t("Maximum edge","Maximale Kante","Côté maximal","Lado máximo")}</option><option value="custom">{t("Custom width / height","Eigene Breite / Höhe","Largeur / hauteur personnalisées","Ancho / alto personalizados")}</option></select></div>
<div id="customDimensions" hidden><div class="field-grid"><div class="field"><label for="customWidth">{t("Width (px)","Breite (px)","Largeur (px)","Ancho (px)")}</label><input id="customWidth" type="number" min="1" max="12000" placeholder="Auto"></div><div class="field"><label for="customHeight">{t("Height (px)","Höhe (px)","Hauteur (px)","Alto (px)")}</label><input id="customHeight" type="number" min="1" max="12000" placeholder="Auto"></div></div><label class="check-line"><input id="keepRatio" type="checkbox" checked>{t("Keep aspect ratio (fit within bounds)","Seitenverhältnis erhalten (in Maße einpassen)","Conserver les proportions","Conservar proporciones")}</label><label class="check-line"><input id="allowUpscale" type="checkbox">{t("Allow upscaling","Hochskalieren erlauben","Autoriser l’agrandissement","Permitir ampliación")}</label></div>
<div class="field"><label for="targetKB">{t("Maximum file size (KB)","Maximale Dateigröße (KB)","Taille maximale (Ko)","Tamaño máximo (KB)")}</label><input id="targetKB" type="number" min="1" max="40960" placeholder="{t("Optional, e.g. 500","Optional, z. B. 500","Facultatif, ex. 500","Opcional, p. ej. 500")}"><small>{t("Quality is reduced first. Results are checked against the actual byte limit.","Zuerst wird die Qualität reduziert. Ergebnisse werden gegen die tatsächliche Dateigröße geprüft.","La qualité est réduite d’abord. La taille réelle est vérifiée.","Primero se reduce la calidad. Se comprueba el tamaño real.")}</small><label class="check-line"><input id="targetShrink" type="checkbox" checked>{t("Allow smaller dimensions if needed","Bei Bedarf Maße verkleinern","Autoriser la réduction des dimensions","Permitir dimensiones menores")}</label></div>
<details class="transform-panel"><summary>{t("Rotate, mirror & background","Drehen, spiegeln & Hintergrund","Rotation, miroir et fond","Giro, espejo y fondo")}</summary><div class="field-grid"><div class="field"><label for="rotation">{t("Rotate clockwise","Im Uhrzeigersinn drehen","Rotation horaire","Giro horario")}</label><select id="rotation"><option value="0">0°</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></div><div class="field"><label for="jpgBackground">{t("JPG background","JPG-Hintergrund","Fond JPG","Fondo JPG")}</label><input id="jpgBackground" type="color" value="#ffffff"></div></div><label class="check-line"><input id="flipX" type="checkbox">{t("Mirror horizontally","Horizontal spiegeln","Miroir horizontal","Espejo horizontal")}</label><label class="check-line"><input id="flipY" type="checkbox">{t("Mirror vertically","Vertikal spiegeln","Miroir vertical","Espejo vertical")}</label><small>{t("Applies to converted images, not original-image PDFs.","Gilt für konvertierte Bilder, nicht für PDFs aus Originalbildern.","S'applique aux images converties, pas aux PDF d'originaux.","Se aplica a imágenes convertidas, no a PDF de originales.")}</small></details>
<button id="run" class="primary wide" disabled>{t("Compress images","Bilder komprimieren")} →</button>
<p class="note">{t("Images stay on your device. No uploads.","Bilder bleiben auf deinem Gerät. Keine Uploads.")}</p></section>
<section class="queue" aria-labelledby="queueTitle"><div class="section-title"><h2 id="queueTitle">{t("Your images","Deine Bilder")} <span class="count" id="count">0</span></h2><button id="clear" class="text-button">{t("Clear all","Alle entfernen")}</button></div>
<div class="queue-actions"><button id="selectAll" class="text-button">{t("Select all","Alle markieren")}</button><button id="selectNone" class="text-button">{t("Select none","Keine markieren")}</button><button id="sortNames" class="text-button">{t("Sort by name","Nach Name sortieren")}</button></div>
<details class="rename-panel card"><summary>{t("Batch rename","Stapelweise umbenennen","Renommer en lot","Renombrar en lote")}</summary><div class="field"><label for="renameMode">{t("Naming pattern","Namensmuster","Modèle de nom","Patrón de nombre")}</label><select id="renameMode"><option value="keep">{t("Keep original names","Originalnamen behalten","Conserver les noms","Mantener nombres")}</option><option value="prefix">{t("Prefix + original name","Präfix + Originalname","Préfixe + nom original","Prefijo + nombre original")}</option><option value="sequence">{t("Prefix + sequential number","Präfix + laufende Nummer","Préfixe + numéro","Prefijo + número secuencial")}</option></select></div><div class="field-grid"><div class="field"><label for="renamePrefix">{t("Prefix","Präfix","Préfixe","Prefijo")}</label><input id="renamePrefix" value="image" maxlength="100"></div><div class="field"><label for="renameStart">{t("Start number","Startnummer","Numéro initial","Número inicial")}</label><input type="number" id="renameStart" min="0" max="999999" value="1"></div></div><button id="applyRename" class="secondary wide">{t("Apply names","Namen anwenden","Appliquer les noms","Aplicar nombres")}</button><small>{t("Names change only in downloads; original files and folder structure are preserved. Drag rows by the handle to reorder.","Namen ändern sich nur beim Download; Originaldateien und Ordnerstruktur bleiben erhalten. Zeilen am Griff ziehen, um sie zu sortieren.","Les noms changent uniquement au téléchargement ; originaux et dossiers sont conservés. Faites glisser les lignes par la poignée.","Los nombres cambian solo al descargar; se conservan originales y carpetas. Arrastra las filas por el asa.")}</small></details>
<div id="list"></div><div id="summary" class="notice" hidden></div><div id="message" role="status" aria-live="polite"></div><section id="downloadReady" class="notice" hidden></section>
</section>
<section class="exports card" aria-labelledby="exportTitle"><h2 id="exportTitle">{t("Export & download","Export & Download")}</h2>
<h3>ZIP</h3><div class="field"><label for="zipMode">{t("Archive contents","ZIP-Inhalt")}</label><select id="zipMode"><option value="results">{t("Results, otherwise original images","Ergebnisse, sonst Originalbilder")}</option><option value="completed">{t("Converted images only","Nur konvertierte Bilder","Images converties uniquement","Solo imágenes convertidas")}</option><option value="originals">{t("Original images only","Nur Originalbilder")}</option><option value="renamed">{t("Original images with applied names","Originalbilder mit neuen Namen","Originaux renommés","Originales con nombres nuevos")}</option></select><small>{t("All loaded images; keeps folder structure and names.","Alle geladenen Bilder; Ordnerstruktur und Namen bleiben erhalten.")}</small></div>
<button id="zip" class="secondary wide" disabled>{t("Download ZIP","ZIP herunterladen")}</button><button id="report" class="secondary wide" disabled>{t("Download CSV report","CSV-Bericht herunterladen","Télécharger le rapport CSV","Descargar informe CSV")}</button>
<hr><h3>PDF</h3><div class="pdf-fields"><div class="field"><label for="pdfLayout">{t("Images per A4 page","Bilder pro A4-Seite")}</label><select id="pdfLayout"><option>1</option><option>2</option><option>4</option><option>6</option><option>9</option></select></div><div class="field"><label for="pdfOrientation">{t("Orientation","Ausrichtung")}</label><select id="pdfOrientation"><option value="portrait">{t("Portrait","Hochformat")}</option><option value="landscape">{t("Landscape","Querformat")}</option></select></div><div class="field"><label for="pdfResolution">{t("Resolution","Auflösung")}</label><select id="pdfResolution"><option value="150">150 dpi</option><option value="300">300 dpi</option></select></div></div>
<small>{t("Uses selected original images, in list order, with white A4 pages and 10 mm margins.","Verwendet markierte Originalbilder in Listenreihenfolge auf weißen A4-Seiten mit 10 mm Rand.")}</small>
<p id="pdfCount" class="note" aria-live="polite"></p><button class="primary wide" id="pdf" disabled>{t("Download PDF","PDF herunterladen")}</button><button class="secondary wide" id="folderPDF" disabled>{t("PDF per folder as ZIP","PDF je Ordner als ZIP")}</button><small>{t("Each folder gets a PDF of its directly contained, selected images.","Jeder Ordner erhält eine PDF seiner direkt enthaltenen, markierten Bilder.")}</small></section>
</div>
<section class="explainer" aria-labelledby="howTitle"><h2 id="howTitle">{t("How to optimize images","So optimierst du Bilder")}</h2><div class="feature-grid"><article><h3>{t("Compress & resize","Komprimieren & verkleinern")}</h3><p>{t("Choose WebP or JPG for adjustable compression, or reduce the edge length. PNG uses lossless encoding and may not become smaller.","Wähle WebP oder JPG für einstellbare Kompression oder reduziere die Kantenlänge. PNG wird verlustfrei kodiert und kann größer werden.")}</p></article><article><h3>{t("Convert image formats","Bildformate konvertieren")}</h3><p>{t("Convert compatible JPG, PNG, WebP, AVIF or BMP inputs to WebP, JPG or PNG. AVIF decoding depends on your browser. JPG uses a white background.","Konvertiere kompatible JPG-, PNG-, WebP-, AVIF- oder BMP-Dateien zu WebP, JPG oder PNG. AVIF ist browserabhängig. JPG erhält einen weißen Hintergrund.")}</p></article><article><h3>{t("Organize and export in bulk","Stapelweise organisieren und exportieren")}</h3><p>{t("Import folders, reorder or select images, compare results, and export a ZIP archive or PDF. Metadata is removed when re-encoding; originals remain unchanged.","Ordner importieren, Bilder sortieren oder markieren, Ergebnisse vergleichen und als ZIP oder PDF exportieren. Beim Neukodieren werden Metadaten entfernt; Originale bleiben unverändert.")}</p></article></div>
<p class="note">{t("HEIC is decoded locally with an optional decoder. Animated images are not supported; large batches depend on device memory.","HEIC wird lokal mit einem optionalen Decoder gelesen. Animierte Bilder werden nicht unterstützt; große Stapel hängen vom Gerätespeicher ab.","HEIC est décodé localement avec un décodeur facultatif. Les animations ne sont pas prises en charge ; les grands lots dépendent de la mémoire.","HEIC se decodifica localmente con un decodificador opcional. No se admiten animaciones; los lotes grandes dependen de la memoria.")}</p></section>
</main>
<dialog id="preview" aria-labelledby="compareTitle"><div class="dialog-title"><h2 id="compareTitle">{t("Compare images","Bilder vergleichen")}</h2><button class="secondary" id="close">{t("Close","Schließen")}</button></div><div class="compare"><figure><figcaption>{t("Original","Original")}</figcaption><img id="before" alt="{t("Original image","Originalbild")}"></figure><figure><figcaption>{t("Result","Ergebnis")}</figcaption><img id="after" alt="{t("Converted image","Konvertiertes Bild")}"></figure></div></dialog>
<script defer src="/assets/image-tools.js"></script><script defer src="/assets/heic.js"></script><script defer src="/assets/exports.js"></script><script defer src="/assets/app.js"></script>
''' + footer()
    # Independent desktop columns avoid a large gap below the upload area.
    start=page.index('<div class="workspace">')+len('<div class="workspace">')
    settings=page.index('<section class="settings card"',start)
    queue=page.index('<section class="queue"',settings)
    exports=page.index('<section class="exports card"',queue)
    end=page.index('</div>\n<section class="explainer"',exports)
    page=page[:start]+'<div class="workspace-left">'+page[start:settings]+page[queue:exports]+'</div><div class="workspace-right">'+page[settings:queue]+page[exports:end]+'</div>'+page[end:]
    tool_links = '<section class="explainer"><h2>'+t("Image tools","Bildwerkzeuge","Outils d’image","Herramientas de imagen")+'</h2><nav class="tool-links">'+''.join(f'<a href="{home}tools/{slug}/">{t(*labels)}</a>' for slug,(labels,desc) in TOOLS.items())+'</nav></section>'
    page = page.replace("</main>",tool_links+"</main>",1)
    folder = ROOT / (lang if lang != "en" else "")
    folder.mkdir(exist_ok=True)
    (folder / "index.html").write_text(page, encoding="utf-8")
    import re
    for slug,(labels,details) in TOOLS.items():
        tool_title = t(*labels)
        tool_desc = t(*details)
        route = f"tools/{slug}/"
        landing = page.replace(head(title, description, home),head(tool_title+" - "+BRAND,tool_desc,home+route),1).replace(header(),header(route),1)
        landing = landing.replace('<main id="main" class="main">',f'<main id="main" class="main" data-preset="{slug}">',1)
        landing = re.sub(r'<section class="intro">.*?</section>',lambda _:f'<section class="intro"><h1>{tool_title}</h1><p>{tool_desc}</p></section>',landing,count=1,flags=re.S)
        dest = folder / "tools" / slug
        dest.mkdir(parents=True,exist_ok=True)
        (dest / "index.html").write_text(landing,encoding="utf-8")
    for kind in ("imprint", "privacy"):
        label = t("Legal notice","Impressum") if kind == "imprint" else t("Privacy notice","Datenschutzerklärung")
        if kind == "imprint":
            content = f'''<h2>{t("Service provider","Diensteanbieter")}</h2><p>[{t("Full name or company name","Vollständiger Name oder Firmenname")}]<br>[{t("Street and house number","Straße und Hausnummer")}]<br>[{t("Postal code, city and country","PLZ, Ort und Land")}]</p><p>{t("Email","E-Mail")}: [{t("Public contact email","Öffentliche Kontakt-E-Mail")}]</p><p>{t("Add applicable legal form, representation, register and VAT details, if required.","Gegebenenfalls Rechtsform, Vertretung, Register- und Umsatzsteuerangaben ergänzen.")}</p>'''
        else:
            content = f'''<h2>{t("Controller and contact","Verantwortlicher und Kontakt")}</h2><p>[{t("Operator name, address, email","Name, Anschrift, E-Mail des Betreibers")}]</p>
<h2>{t("Local file processing","Lokale Dateiverarbeitung")}</h2><p>{t("Files you select are processed in your browser; the app does not upload image contents or filenames. Processing results are held in browser memory until cleared or the page is closed.","Ausgewählte Dateien werden im Browser verarbeitet. Die Anwendung lädt weder Bildinhalte noch Dateinamen hoch. Ergebnisse liegen bis zum Entfernen oder Schließen der Seite im Browserspeicher.")}</p>
<h2>Hosting</h2><p>{t("The site is delivered through Vercel. Connection data such as IP addresses, request times and device/browser details may be processed for delivery and security. Confirm the applicable provider details, retention, legal basis, recipients and safeguards for international transfers before publication.","Die Website wird über Vercel ausgeliefert. Verbindungsdaten wie IP-Adresse, Anfragezeitpunkt und Geräte-/Browserinformationen können für Bereitstellung und Sicherheit verarbeitet werden. Vor Veröffentlichung Anbieterangaben, Speicherdauer, Rechtsgrundlage, Empfänger und Schutzmaßnahmen für Drittlandtransfers konkret prüfen.")}</p>
<h2>{t("Cookies and browser storage","Cookies und Browserspeicher")}</h2><p>{t("The tools do not require tracking cookies. Language versions have separate URLs. If optional analytics is configured, your choice is stored locally so it can be respected; you can change or withdraw it using Privacy settings.","Die Werkzeuge benötigen keine Tracking-Cookies. Sprachversionen haben eigene URLs. Wenn optionale Analyse eingerichtet ist, wird deine Auswahl lokal gespeichert und kann über Datenschutzeinstellungen geändert oder widerrufen werden.")}</p>
<h2>{t("Display and offline use","Darstellung und Offline-Nutzung","Affichage et mode hors ligne","Tema y uso sin conexión")}</h2><p>{t("An explicitly chosen theme is remembered on this device. The installed app may store public application files for offline use, never images, filenames or exported documents.","Ein ausdrücklich gewähltes Design wird auf diesem Gerät gespeichert. Die installierte App kann öffentliche Anwendungsdateien offline speichern, niemals Bilder, Dateinamen oder exportierte Dokumente.","Le thème choisi est mémorisé sur cet appareil. L’application installée peut conserver les fichiers publics hors ligne, jamais les images, noms ou documents exportés.","El tema elegido se recuerda en el dispositivo. La aplicación instalada puede almacenar archivos públicos sin conexión, nunca imágenes, nombres ni documentos exportados.")}</p>
<h2>{t("Optional analytics","Optionale Webanalyse")}</h2><p>{t("Analytics is disabled in this draft configuration. If Vercel Web Analytics is activated, it must only load after consent. It measures page views and technical visit information; image files and filenames are not included. Complete the provider and data processing details before activation.","Analytics ist in dieser Entwurfskonfiguration deaktiviert. Bei Aktivierung von Vercel Web Analytics darf das Skript erst nach Einwilligung laden. Es misst Seitenaufrufe und technische Besuchsinformationen; Bilddateien und Dateinamen werden nicht übermittelt. Vor Aktivierung Anbieter- und Verarbeitungsdetails ergänzen.")}</p>
<h2>{t("Your rights","Deine Rechte")}</h2><p>{t("Depending on the circumstances, GDPR rights include access, correction, erasure, restriction, portability, objection, withdrawal of consent and a complaint to a competent supervisory authority. Add the controller contact and relevant authority details.","Je nach Voraussetzungen bestehen nach DSGVO Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit, Widerspruch, Widerruf von Einwilligungen und Beschwerde bei einer zuständigen Aufsichtsbehörde. Kontaktdaten und zuständige Behörde ergänzen.")}</p>'''
        legal = head(f"{label} – {BRAND}", label, home + kind + ".html", True) + header(kind+".html") + f'''<main class="main legal" id="main"><h1>{label}</h1><p class="draft">{t("Draft, not a final legal notice. Missing details must be completed and reviewed before release.","Entwurf, kein fertiger Rechtstext. Fehlende Angaben müssen vor Veröffentlichung ergänzt und geprüft werden.")}</p>{content}<a href="{home}">{t("Back to the tool","Zurück zum Werkzeug")}</a></main>''' + footer()
        (folder / (kind+".html")).write_text(legal, encoding="utf-8")

for language in LANGUAGES:
    build(language)

(ROOT/"robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n",encoding="utf-8")
urls = [BASE+prefix(lang)+route for lang in LANGUAGES for route in [""]+[f"tools/{slug}/" for slug in TOOLS]]
(ROOT/"sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(f"<url><loc>{url}</loc></url>" for url in urls)+'</urlset>\n',encoding="utf-8")
