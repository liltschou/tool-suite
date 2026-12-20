# Tool Suite

One repository, independent browser-based applications.

| Application | Directory | Local port | Build |
| --- | --- | --- | --- |
| Tools hub | apps/hub | 8767 | static; no dependencies |
| PixelPress | apps/pixelpress | 8765 | npm run build -> dist |
| PaperDesk | apps/paperdesk | 8766 | npm run build -> dist |

Each app owns its own dependencies, page rendering and Vercel configuration. The shared shell in `shared/suite/` owns navigation, design tokens, German/dark defaults, local language and theme preferences, privacy settings and centrally disabled analytics. No tracking is loaded. Changes to shared files must be synchronized into the independently deployed apps with `node scripts/sync-shared.cjs`; commit both the source and generated copies. The check script verifies synchronization.

## Start locally (separate terminals)

Run these commands from the repository root in separate PowerShell windows:

    cd apps/hub
    python -m http.server 8767 --bind 127.0.0.1

    cd apps/pixelpress
    npm install
    npm run build
    python -m http.server 8765 --bind 127.0.0.1 --directory dist

    cd apps/paperdesk
    npm install
    npm run build
    npm start

## Tests

From the repository root:

    node scripts/check.cjs
    node scripts/check.cjs --build

For offline checks when the HEIC decoder is unavailable, use:

    node scripts/check.cjs --build --without-heic

The offline PixelPress build is not a full release build. Node.js 20+ (or a current supported LTS) and Python are recommended.

## Hosting on Vercel

Import the same GitHub repository three times, choosing a distinct Root Directory for each app. For the hub use Other/static, root apps/hub, no install or build, and the static project root. For PixelPress and PaperDesk use their own app directories, npm run build and dist. Their vercel.json files contain install/build settings. No environment variables or backend required. Keep previous deployments until each new production deployment has been verified.

After the public production domains are known, update links from the monorepo root:

    node apps/hub/scripts/sync-network.cjs --hub https://YOUR-HUB.example/ --paperdesk https://YOUR-PAPERDESK.example/ --pixelpress https://YOUR-PIXELPRESS.example/

Use real confirmed public HTTPS URLs, not protected or temporary preview deployments. Review and commit changes together. If PixelPress changes public domain, update BASE in apps/pixelpress/scripts/build_pages.py and regenerate the pages. Complete the legal and privacy drafts before public commercial use or indexing. Analytics remain off.

## Git history

The existing latest branches were imported without squashing, under apps/hub, apps/pixelpress and apps/paperdesk. Their original commits remain ancestors of main. The old repositories and deployments are untouched. Changes are now made in this single repository, using feature branches and preview deployments as appropriate.
