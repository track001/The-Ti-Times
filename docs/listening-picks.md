# Current Rotation

The masthead displays up to three public song picks. After sign-in, an approved newspaper editor can paste a Spotify track or YouTube video URL, edit the automatically retrieved title and artist or channel, and add an optional personal note. The existing database stores provider IDs, titles, artists, notes, and versions. Guests have read-only access. No account credentials, private notes, or raw embed HTML are stored in the public music rows. Personal notes added to this feature are explicitly public.

Song metadata is retrieved only when an approved editor requests it, using the authenticated newspaper-music-metadata edge function with the existing metadata lookup rate limit. The endpoint uses only canonical provider identifiers and fixed public Spotify or YouTube URLs. Spotify oEmbed supplies the title; public track-page metadata can supply artist details. YouTube oEmbed supplies the title and uploader. When providers omit details or reject requests, the editor can enter them manually. Source: supabase/functions/newspaper-music-metadata. The client never downloads provider audio and never loads external scripts into the newspaper itself.

Visitors can open each track directly in the provider, or deliberately open its embedded player. Provider account, region, rights, and browser restrictions can prevent embedded playback. The direct provider link is always visible, with no automatic playback on page load.

Database table newspaper_listening has track_keys, track_labels, track_artists, track_notes, updated_at, and version. The newspaper_music_save_details RPC validates the existing approved editor membership and optimistic version before writing. The earlier RPC remains backward compatible and preserves notes for unchanged tracks.
