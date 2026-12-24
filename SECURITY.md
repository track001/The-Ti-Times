# Security and privacy

This is a public, static newspaper. Treat its Git history, generated editions, and published Pages artifacts as public, even when a panel is hidden in the interface. Private desk data belongs in authenticated storage, not repository files.

## Implemented controls

- Locked npm dependency resolution and immutable GitHub Actions references. Dependabot opens regular dependency update pull requests.
- Read-only build permissions, with separate privileges for collection and Pages deployment. Collection retains only the permissions needed for the existing feed refresh process.
- A credential and private-export scanner runs before publishing public-bound source and the build output. It never prints matching credential values. It is a targeted guardrail, not comprehensive secret or PII detection.
- The production Content Security Policy restricts script, frame, and network destinations. Inline presentation styles and HTTPS images remain enabled for existing themes and editorial imagery.
- Bearer-token requests to Google and Supabase omit cookies and referrers and reject redirects.
- Supabase desk and gallery tables use ownership-based row-level security. The shared project's internal RLS event-trigger function and desk table have restricted client grants; see `supabase/least-privilege.sql`.

## Operational checks

- Keep OAuth in Testing with explicitly authorized test users; do not publish a production OAuth consent screen without review.
- Never commit service-role keys, OAuth client secrets, refresh tokens, individual booking confirmations, or private health and relationship records.
- Review proposed dependency updates, GitHub security alerts, and the Supabase Security Advisor regularly.
- With two authorized accounts, test sign-in, optional Google Calendar/Tasks connection, sign-out, saved desk items, and cross-account read/write denials.
- Confirm collection, build, and deployment jobs pass after changes. Review the browser Console for CSP violations on both desktop and mobile.

## Remaining limitations

GitHub Pages project paths share an origin. A meta CSP does not provide response-only protections such as `frame-ancestors`, HSTS configuration, or report-only CSP. Independent origins and a host capable of controlling HTTP headers would improve isolation. The existing browser session mechanism is not an HTTP-only cookie/BFF architecture. PKCE S256 now replaces implicit bearer-token callbacks. Browser-accessible sessions remain a limitation; independent origins, HTTP-only server-managed sessions, private-account authorization and server-side request quotas should be evaluated before broadening access.

Report a suspected disclosure privately to the repository owner. Rotate affected credentials and review deployment history; deleting a file alone does not remove it from Git history.


## December 19 follow-up review

- New Google sign-ins use authorization-code exchange with PKCE S256. The verifier is per attempt, short-lived, and cleared after exchange; unsolicited, expired, and legacy token-fragment callbacks are rejected. Optional Google services are tied to the initiating account; the arcade popup exchanges a one-time code rather than broadcasting bearer tokens.
- Private travel vaults use AES-256-GCM with unique random salts/nonces, passphrase-derived PBKDF2-SHA256 keys (600,000 iterations), and authenticated owner/site context. The account cache rejects non-envelope writes to the vault slot. The readable index locks on page exit and sign-out. This mitigates exposure at rest, not an active script or device compromise. Keep actual passwords in a dedicated password manager.
- The live shared database was reviewed using metadata and a read-only simulated nonmember identity. All three public application tables had RLS enabled, anonymous reads were denied, and the simulated identity could see zero private desk, gallery, or shared restaurant rows. This is not a full two-account penetration test.
- The Supabase Security Advisor showed no critical findings in this review. The private membership table intentionally has no direct read policy; membership is checked by the restricted helper. Password breach checking is disabled; Google-only sign-in does not use application passwords. Re-evaluate before enabling password authentication.
- The mobile and desktop layout test suite uses fictional account and itinerary fixtures. No personal information or credentials are added to the source, logs, or fixtures.
- The public JSON scan also rejects non-HTTP(S) destinations, credential-bearing URL parameters, and malformed JSON; reports identify the file and rule, not the value.

## Private diary

- Ti Times Wellbeing and My Desk use one owner-scoped diary. Google sign-in plus a separate passphrase are required. Each entry (including its topic, original timestamp, timezone, edit timestamp, and text) is encrypted locally using a nonextractable AES-256-GCM key derived via PBKDF2-SHA256 (600,000 iterations). A random salt is unique to the diary; a fresh random 96-bit nonce and authenticated owner/record context protect each encryption. The key marker is inserted without upsert, preventing concurrent first-use setup from replacing a diary.
- Only ciphertext envelopes are accepted by the diary persistence client. The diary is not a shared restaurant or calendar record; no note is transmitted to Cameron. Copying a note is an explicit user action that places the original timestamp and text in the operating system clipboard, which may be retained or synced by the device.
- Unlocking is confined to browser memory; sign-out, account changes, page exit, or explicit lock clear the readable interface and in-memory key references. Refreshing requires unlocking again. There is no passphrase recovery. This protects data at rest, not an actively compromised browser, same-origin script, extension, or device. Database row IDs, account association and storage-level change timestamps are still metadata. Deleted ciphertext may remain in database backups.
- Tests use fictional notes and mock account records; no real journal contents, passphrase, or private identifiers are committed.

## December 19: free account and release hardening

- A private approved-account membership table was seeded from the existing approved dining members without exposing email addresses. Restrictive RLS policies are combined with existing owner/member policies on the desk, whiteboard gallery, dining wishlist, and arcade scores. An authenticated, security-invoker membership RPC is checked before loading the desk and during session renewal. The migration is documented in `supabase/account-gate.sql`. The live SQL test accepted the existing approved account and denied a simulated unauthorized identity without reading private content.
- Public privacy notices describe Google Limited Use, optional Calendar/Tasks connection, encryption boundaries, and deletion/revocation options. Disconnecting optional services clears the provider token locally, without revoking Google permissions or deleting desk records.
- Pages build jobs run Python and JS regression tests, high-severity npm audit, local asset checks, responsive browser tests, and production scanning before publishing. Flight Tracker and Whiteboard are loaded on demand; other heavy features are split where applicable.
- Google OAuth consent branding/verification is still an external configuration step; no approval or warning removal is asserted. The account gate protects database access even if Google permits another user to authenticate. The four authenticated Edge Functions also independently check membership and consume database-backed, per-account, per-endpoint minute budgets before returning data or contacting upstream services. The atomic quota is 60 bookmark lookups, 12 alert requests, and 6 each for flight positions and nearby aircraft per minute, in addition to existing in-process limits. The database stores only one quota row per user and endpoint, not requests or locations. A rollback-only SQL test confirmed approval, quota exhaustion, and nonmember denial; mock tests confirmed fail-closed handling. The new function versions were deployed with JWT verification retained. Independent site origins and a full live two-account sign-in and endpoint smoke test remain follow-up items. No paid hosting or subscription was added.


## December 21: account ownership boundaries
- Private desk rows (including journal ciphertext and bookmarks) and gallery snapshots use restrictive owner boundaries plus the approved-account gate. Public listening picks remain readable by any visitor; only the designated owner of each newspaper can modify that site's tracks through direct table updates or the music RPCs. The shared dining collection remains accessible to the two approved members. Private invitations match the current verified recipient account rather than a JWT email claim.
- Apply `supabase/account-ownership-boundaries.sql` once to the common Supabase project, not once per newspaper. The migration resolves the two existing approved accounts without embedding their addresses. The rollback-only `supabase/test-account-ownership-boundaries.sql` checks public reads, owner and nonowner writes, outsider access, shared dining, and recipient scope using database roles and simulated JWT claims. Run only from an administrator SQL session. It never commits fixture data.
- Client requests discard responses from obsolete sessions; unowned legacy browser records are no longer automatically imported into an authenticated account. Legacy data is left untouched for deliberate recovery. The account-keyed React root remounts on account changes.
- Verified: the live SQL role test passed after migration and the seven local OAuth/account tests passed in each repository. A real two-account Google OAuth/HTTPS smoke test still requires the second owner to complete sign-in. The database role test is not an HTTP transport test. No private invitation payload, journal content, or personal account addresses are committed.


## December 21 ownership and refresh review

- Desk, journals, personal saved items and travel vault records are account-owned. Public song picks are readable without authentication but mutations require ownership. Shared dining, competition and grocery records use explicit membership; surprise gifts use separate access controls.
- Shared grocery snapshots use a version check on writes and authenticated reads on focus, an interval, and manual refresh. Consumer Google Keep does not automatically synchronize with this snapshot.
- Optional read-only Google Docs authorization permits a direct request to Google for the configured restricted document. The response is indexed in browser memory; explicitly saving an encrypted travel vault stores ciphertext, not the document's plaintext. A failed refresh does not overwrite the prior encrypted vault.
- Remaining verification: live Google Docs consent and API availability, real two-account browser/API isolation, independent-origin deployment, and independent penetration testing. Database role tests do not substitute for real OAuth sessions.

## December 22, 2026 review

- Password Bank opens the Bitwarden web vault in a new tab with opener and referrer access disabled. The newspaper does not read vault items. Lock Bitwarden separately. Moving an item into a shared vault changes ownership under [Bitwarden’s sharing rules](https://bitwarden.com/help/sharing/).
- The newspaper stores session tokens in tab storage and checks a 12-hour limit. Pages under the same GitHub Pages origin share a browser trust boundary. Different storage keys organize data but cannot isolate scripts on the same origin.
- Recipes Together, grocery items and notes, household bills, and saved meal plans use membership checks. A competition viewer can read permitted calendar details. Private planning remains limited to the pair. Public song picks and public news are separate from private records.
- Pantry checkboxes are temporary. Grocery additions read the current version, normalize common ingredient names, and retry after an optimistic concurrency conflict. Keep updates are manual. A Calendar draft link includes meal details in the URL and may remain in browser history.
- Network Studio stores diagram labels in browser local storage. Use fictional examples, including on a shared device. Private study records use account storage. The journal, travel vault, and address history encrypt contents before upload. Vault reminders are ordinary private labels, so never enter a secret there.
- Technical Overview uses named subsystem paths to illustrate data movement. The diagrams provide no runtime monitoring or permission enforcement.


## December 24, 2026 release review

December 24, 2026 release review: the deployed release passed security and responsive checks at 320, 390, 768 and 1440 CSS pixels; the published pages were separately checked at 390 and 1440. The high-severity npm audit gate, public-source scan and JavaScript/Python CodeQL jobs passed. Read-only database role tests using a fictional unapproved identity returned no rows from six restricted record types. All 31 public-schema tables have row-level security enabled; guests have no direct write grants. Three warning-level advisory findings and a private-table defense-in-depth gap remain under review. This is an internal, non-destructive review, not independent penetration-test certification.

The two papers share a browser origin; browser storage keys are not a security boundary. Device compromise, third-party provider outages, real two-account OAuth isolation, native iPhone Safari, and restoration of production backups require separate verification. No production records or permissions were modified in this review.

- Public pages served HTTPS with HSTS, a meta Content Security Policy and no-referrer policy. Header-based CSP and independent origins remain architecture considerations.
- Public vehicle lookup returned model, recall and complaint records; the fuel-economy endpoint returned a service error. External outages are not proof of access-control failure.
- [Security workflow](https://github.com/track001/The-Ti-Times/actions/runs/51641906832) and [responsive workflow](https://github.com/track001/The-Ti-Times/actions/runs/51641906904). Findings are held for owner review; no new numerical OWASP rating is assigned.

## OWASP Top 10:2025 assessment · December 24, 2026

Assessment dated December 24, 2026: 78/100. This is a new rubric-based baseline, not evidence that the application became less secure. Internal, equal-weight engineering estimate: 0 = no assurance; 5 = partial controls; 8 = implemented controls with some verification and residual gaps; 10 = comprehensive independent verification. The score is not an OWASP-issued rating, certification, probability of safety, or directly comparable with the earlier informal 82/100 estimate.

The latest mail release passed security checks, responsive tests and the deployment workflow. [Security](https://github.com/track001/The-Ti-Times/actions/runs/51647783724) · [Responsive](https://github.com/track001/The-Ti-Times/actions/runs/51647783746) · [Deploy](https://github.com/track001/The-Ti-Times/actions/runs/51647783777).

| Risk | /10 | Evidence | Remaining work |
|---|---:|---|---|
| A01 Broken access control | 8 | Public tables enforce RLS; simulated unauthorized roles returned no restricted rows. | Review privileged functions and test real cross-account access. |
| A02 Security misconfiguration | 7 | HTTPS, restrictive metadata policies and database advisory checks. | Review open advisories and origin/response-header isolation. |
| A03 Software supply chain failures | 9 | Dependency audit, public-source scan and CodeQL passed for both application commits. | Continue scanning and verify build provenance. |
| A04 Cryptographic failures | 8 | HTTPS and encrypted-vault controls are documented. | Verify production recovery, session protection and key handling. |
| A05 Injection | 8 | Source scanning and database policy checks provide partial assurance. | Expand hostile-input and stored-content regression coverage. |
| A06 Insecure design | 8 | Access boundaries and feedback/shared-art quotas are implemented. | Extend abuse prevention and review threat models. |
| A07 Authentication failures | 8 | Google sign-in, allowlists and simulated account tests exist. | Retest live multi-account OAuth and mobile session changes. |
| A08 Software or data integrity failures | 8 | Prepublication gates and stale-write safeguards are implemented. | Strengthen client-submitted score validation and restore testing. |
| A09 Security logging and alerting failures | 7 | Audit records and administrative review are present. | Verify alert delivery; add abuse detection and escalation. |
| A10 Mishandling of exceptional conditions | 7 | Release gates and provider error handling have been exercised. | Test failure modes, recovery and interface regressions more broadly. |

**Total: 78/100.** The shared database was inspected earlier on December 24; this assessment is not an independent penetration test. Three advisory warnings remain open. No database permissions were changed. See [OWASP Top 10:2025](https://top10.owasp.org/2025/).
