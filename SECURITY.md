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

GitHub Pages project paths share an origin. A meta CSP does not provide response-only protections such as `frame-ancestors`, HSTS configuration, or report-only CSP. Independent origins and a host capable of controlling HTTP headers would improve isolation. The existing browser session mechanism is not an HTTP-only cookie/BFF architecture. A separate tested PKCE migration, private account authorization, and server-side request quotas should be evaluated before broadening access.

Report a suspected disclosure privately to the repository owner. Rotate affected credentials and review deployment history; deleting a file alone does not remove it from Git history.
