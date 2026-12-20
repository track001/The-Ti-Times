# Current rotation

The masthead displays up to three optional public song picks. An approved editor can publish, replace, or remove picks after signing in. Other users have read-only access. Spotify track IDs and YouTube video IDs are validated in both the browser and the existing Supabase database. Optional labels are plain text. The player loads the provider iframe only after a visitor chooses a song. No additional paid service, provider API key, or user credentials are required.

The public table is newspaper_listening. Private newspaper-specific editor membership is managed separately from regular account permissions. The server checks approved verified account identity and row-level security before writes. Version checks prevent stale edits from overwriting newer picks. To authorize another editor, update the private music editor allowlist rather than granting public update privileges.

Provider availability, account restrictions, and permissions determine whether individual tracks or videos can play in an embedded player. Each pick also includes a link to the provider.
