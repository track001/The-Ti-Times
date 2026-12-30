# The Ti Times

**Your world, before the world gets loud.**

## Why I Built This

I started this newspaper because I wanted one place to keep up with the things I care about, save what I want to revisit, and learn something new every day. I also wanted the tools I use regularly to be easy to find without opening a dozen different tabs.

## Architecture and Features

- Ti Times: cyber and DoD space/cyber awareness, AI and space/aviation, climbing, entertainment, finance, daily systems engineering and Security+ learning, art history, NIV daily verse, ADHD resources, recipes, recharge check-ins, and career rankings by location or specialty (including remote).
- Appearance: Monet artwork, shooting stars, snowfall, lamppost, and grazing sheep.
- Signed-in collections: saved articles, job URLs, artwork, verse notes, Substack, recipes, learning progress, drawings, and private desk records.

Both newspapers offer Current Events with at most three distinct reports, a US policy slot when available, and calm Why it matters context. Flight Tracker supports selected trips and flights, route visualization, official status information, international travel checklists, and a copyable flight summary. The whiteboard has adjustable drawing tools and a private dated gallery. A collapsible shared grocery panel links to Google Keep and shows a dated, read-only snapshot.

| Component | Implementation |
| --- | --- |
| Interface | React, Vite, CSS, Lucide icons |
| Public content | Python collection, RSS, public APIs, JSON |
| Automation | GitHub Actions, twice daily at 01:00 and 13:00 UTC |
| Hosting | GitHub Pages over HTTPS |
| Identity | Supabase Auth and Google OAuth |
| Session | Tab-scoped session storage, automatic Supabase renewal |
| Account data | PostgreSQL, PostgREST, row-level ownership policies |
| Personal workspace | Optional Calendar read, Tasks, and read-only travel Docs access |
| Flight services | Authenticated Supabase Edge Functions, public flight/airport sources |
| Whiteboard | Canvas and owner-scoped gallery records |

## Account privacy

See the [privacy notice](public/privacy.html) and [security notes](SECURITY.md). Password Bank opens Bitwarden in a separate tab. It does not sync vault contents. Recipes Together, meal plans, and shared groceries are visible to the authorized pair. Pantry checks are temporary.

Anyone can read the public newspaper without signing in. Google confirms who you are, but connecting Calendar or Tasks is a separate choice. A canceled connection does not intentionally invalidate an existing newspaper session. Account-owned records are saved through authenticated requests, not public feed files. The approved-account gate and row ownership policies restrict private desk access. Never commit private travel data, confidential work, credentials, or personal account records into GitHub Pages assets. Google service access may expire independently of the newspaper session. Supabase keys used in the client are public/publishable, not service-role secrets.

## Build and maintenance

Run `npm install`, `npm run build`, and the repository's Node and Python tests. See GitHub Actions for collection and deployment status. Public data is dated and may be retained when upstream sources are unavailable. The Technical Overview explains how the system works and where its privacy boundaries are. It is not a live status page. Real Google sign-in and third-party permissions still need their own account tests.

### Career sources and priority lists

Career displays up to ten individual postings independently for each geography (Colorado Springs, Denver Metro, Seattle/Bellevue, Chicago Metro, remote US), or for each specialty using **By specialty**. The collector maintains separate specialty pools per geography, ranks practical fit before stretch roles, and retains posting deadlines and original sources. Technical documentation and cyber assurance are direct-experience pathways; systems/test and junior front-end development are distinct transition pathways. Portfolio skills are not counted as professional software development tenure. Missing pay is shown only with an explicitly labeled occupational wage reference when one applies. The briefing selects local roles at distinct employers when possible. It does not pad ranked lists with job-search URLs.

The collection includes public employer ATS boards (Greenhouse, Lever, Ashby, Workday), direct employer job pages, public Climbing Business Journal and gym job boards, and Remotive's public API with attribution. The Climbing news feed also searches CBJ, Access Fund, local gym sites, Climbing.com, 8a.nu, and regional gym news. LinkedIn, Indeed, Glassdoor, Handshake, ClearanceJobs and ZipRecruiter have separate targeted search links; restricted or authenticated sites are not automatically scraped.

Optional GitHub Actions repository secrets enable broader documented APIs: `ADZUNA_APP_ID` + `ADZUNA_APP_KEY`, and `USAJOBS_EMAIL` + `USAJOBS_API_KEY`. Leave them unset if no account/API key is available. No secrets or resume data are published. Listings and pay must be confirmed with the employer; expired or ineligible roles do not become recommendations merely to fill a slot.


### My Desk Toolbelt

The signed-in Toolbelt contains 17 quick workspaces plus the Craft suite: PDF annotation, drawn signatures, form filling, page management and merging; basic Word/DOCX editing; file conversions; local English OCR and searchable PDF generation; image conversion, resizing and color removal; document text comparison; PDF sharing and QR generation; word discovery; authorized open-access article discovery; Markdown; LaTeX math; JSON; password generation; unit conversion; job watch; recipe extraction; and public television.

- Files stay in browser memory unless the user explicitly uploads a PDF for a share link. The private PDF bucket has a 5 MB per-file limit, up to ten files per approved account, and owner-only list, upload, sign, and delete permissions. Links expire in one hour, one day, or seven days. Expiration does not delete the file; delete it to invalidate links.
- The public recipe import Edge Function is authenticated, rate-limited by the shared metadata quota, limited to trusted recipe publishers, and rejects redirects outside the allowlist. Unsupported sources can be imported from pasted structured data or recipe text. No general-purpose proxy.
- Datamuse, Europe PMC, and Greenhouse use public read-only endpoints. Job Watch checks listings while open and supports optional background notifications. Television uses selected public broadcaster CDN streams from the [IPTV-org collection](https://github.com/iptv-org/iptv), not unauthorized mirrors or geo-restriction bypasses.
- PDF edits overlay existing page content; PDF/DOCX conversion reflows text rather than guaranteeing Word layout fidelity. OCR is English, and color-key background removal works best for solid backgrounds. File processing needs modern browser canvas, WebAssembly, and file APIs.
- Dependencies are version-pinned and bundled, including the OCR worker, core, and English model. Browser tests exercise actual file downloads, local OCR, and isolated provider fixtures. Deployment checks scan source and assets and audit dependencies.

### Background Job Watch notifications
Job Watch offers optional, device-specific Web Push alerts every 15 minutes via the shared Supabase Cron and Edge Function. On iPhone/iPad, add the newspaper to the Home Screen and open it as a web app before subscribing. Each user chooses filters, enables notifications, and can send a test or disable the current device. The first check of each source establishes a silent baseline. Job alerts contain match counts rather than search preferences. A service worker handles notification delivery only and does not cache private pages. The shared backend is installed once, with server-only subscription storage and VAPID/cron secrets in Vault. Do not commit or regenerate those secrets during normal deploys. Free-tier availability and push-provider delivery are not guaranteed.

Job Watch alert preferences are now independent from the browsing search. A device can choose multiple job title phrases, multiple geographic targets (including defined metro areas), excluded title phrases, and a digest interval. The scheduler applies the same pure matching module used by the local preview, preserves pending digests across source outages, and silently resets matching baselines when role or location rules change. This uses the additive shared jobwatch-alert-preferences.sql migration, with the existing free scheduler and notification service.

### Craft suite in Toolbelt

Verified newspaper accounts can open ten official open-source Craft WebAssembly releases from the Craft suite category: PhotoCraft, VectorCraft, FilmCraft, PdfCraft, WordCraft, DeckCraft, GridCraft, FigCraft, SoundCraft, and CADCraft. The original quick PDF, Word, and image editors remain available. Each release is pinned by version, byte length, and SHA-256 in `src/toolbelt/craftReleases.json`; the deployment installer preserves upstream license and attribution files. PhotoCraft 0.24.6 needs an unchanged bundled snippet copied into the split loader's expected directory. The apps load only when opened.

The editor is framed with scripts and downloads permitted but no same-origin permission. Its entry point starts only after a handshake from the signed-in Toolbelt. The frame cannot read the newspaper session, account storage, or private desk; no Google token or identity is passed to it. GitHub Pages is public static hosting, so these free program binaries are not server-side access-controlled. Files live on the device; export before closing. Editor preferences, persistent autosave, some clipboard and audio functions, and some file formats may be limited by browser and sandbox support. Phone users can expand the editor or choose the existing touch-friendly quick editors. Neither Craft nor the newspaper is an Adobe product. See [upstream documentation](https://craft.wiki/).

For local repeat builds, set `CRAFT_CACHE_DIR` to a folder containing the exact pinned ZIPs. Cached bytes are verified again before installation.

### Public development notes

The Help bar displays reader-facing announcements from `src/developmentNotes.js`. Add a short, dated entry for major changes only; routine fixes and private feedback stay in Admin/Dev. Keep the two newspapers’ shared announcements consistent. The initial feature-freeze announcement is the only entry. The notes are public, require no sign-in, and never query the private feedback table.
