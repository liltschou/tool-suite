# Tools — hub (working title)

Central, independent homepage linking to the user's projects. English/German, dark mode, search, categories, local favorites. No tracking, login or file upload. No runtime dependencies. Add future projects to assets/catalog.js and their verified HTTPS URLs to shared/suite/config.js (repository root; synchronize afterwards).

## Local preview
python -m http.server 8767 --bind 127.0.0.1

Open http://127.0.0.1:8767/.

## GitHub and Vercel
Import the shared tool-suite GitHub repository to Vercel using Other, root apps/hub, no install or build, no environment variables. The hub URL is deliberately empty until a confirmed deployment exists. PaperDesk uses the deployment URL supplied by the owner; replace it with its stable production alias after confirmation. Before a public launch, complete the draft legal notice and actual privacy/controller/hosting details. The current draft has a noindex meta tag; remove it only when ready for public indexing. If a custom domain is chosen, add canonical and sitemap URLs then.

## Configure cross-links
From the apps/hub directory, after confirming the hub's production URL:

    node scripts/sync-network.cjs --hub https://YOUR-CONFIRMED-HUB-URL/ --name "Your chosen name"

Optional --paperdesk and --pixelpress accept the respective stable HTTPS aliases. The command updates ONLY network.js and the link-binding script in the three local projects. Review and commit all changes together from the monorepo root. For offline/local testing the tools link to localhost port 8767 if no public hub URL is configured; on public deployments the missing hub link is hidden. PixelPress and PaperDesk link each other using the confirmed addresses. No runtime remote config fetch.

Keep deploy previews separate from production until checked.

