# Newspaper disaster recovery preparation

**Status:** preparation only, not an activated production backup. One shared database serves both newspapers. Never store database exports, credentials, recovery private keys, or encrypted production artifacts in either public newspaper repository.

## Setup (owner only)

1. Create a dedicated private GitHub repository with no other collaborators or fork access. Copy this directory to `ops/backup` and the workflow template to `.github/workflows/backup.yml` on its main branch. Do not enable the production workflow until the secure destination and recovery certificate are configured.
2. On a trusted owner-controlled device, create a dedicated RSA recovery key and certificate with OpenSSL. Protect the private key with a strong passphrase, store it in two independent secure locations, and keep the private key off the backup runner. Export the public certificate and SHA-256 fingerprint. Test recovery before relying on the key. The workflow uses CMS authenticated encryption (AES-256-GCM) with an RSA-OAEP SHA-256 encrypted content key.
3. Configure the private repository secrets in its settings: database host, port, user and password, public recovery certificate, and independently verified certificate fingerprint, using the BACKUP_* names in the workflow. Prefer a dedicated minimum-permission backup identity with verified coverage; do not expose a production administrator credential to the public repositories. Supabase's session pooler may be needed for IPv4. Use verified TLS. Check that the runner has an appropriately versioned PostgreSQL client. Restrict access to the private repository and the ability to modify workflows.
4. Run the first backup manually. Confirm the sole artifact contains ciphertext and its SHA-256 digest, not a SQL dump. Download and verify on a trusted device. Keep a separately controlled encrypted offline copy: storage with one provider is not independent redundancy. Enable daily runs only after this succeeds.
5. Review failures in the private Actions dashboard; configure owner notifications in GitHub. The public website must not expose backup identifiers, contents, logs, or credentials. Do not claim that a backup succeeded if no encrypted artifact exists.

## Recovery procedure and limits

A logical snapshot records one database at a consistent point in time. Routine writes continue, although CPU, disk, and network usage can increase and schema changes with exclusive locks can conflict; the dump uses a short lock-wait timeout and the runner has an overall timeout. Daily schedules target 24-hour RPO, not a guarantee; delayed or failed jobs can extend the loss window. Retention is 30 days subject to GitHub quota and policy. No automatic production restore.

The snapshot captures database schema, records, ACLs, and policies visible to the backup credential; it does not capture cluster-wide roles/passwords, Supabase project settings, Edge Function secrets, underlying object storage, or data held only in Google or on an individual device. Preserve migration source, required roles, provider configuration, and secret recovery instructions separately. The script fails when storage objects are present, rather than calling a database-only snapshot complete. A separate encrypted object export and consistency strategy must be implemented before relying on backups of uploaded files. Vault passphrases are still required after restoration.

For a restoration drill, use a separate disposable PostgreSQL/Supabase environment, not the production project. Verify the ciphertext checksum and decrypt into a restricted temporary directory, never streaming unverified plaintext into a database:

```sh
sha256sum --check --strict SHA256SUMS
umask 077
openssl cms -decrypt -binary -inform DER -in newspaper.dump.cms -recip recovery-cert.pem -inkey recovery-key.pem -out recovered.dump
pg_restore --list recovered.dump
```

Stop on any failure, and remove unverified plaintext. Inspect the archive privately. Provision compatible managed schemas/extensions, roles, and restore permissions according to the Supabase CLI recovery guide. A full logical archive may require selective restore into managed schemas; do not run blindly against production. Restore only to a confirmed isolated destination. Disable external jobs, invitations, mail and webhooks; remove/revoke restored authentication sessions, use synthetic identities for tests, and never run real first-login or acceptance flows. Verify representative table counts, encrypted-vault decryptability using synthetic data, ownership/RLS policies, household isolation, anonymous access denial, and source configuration. Record elapsed time and gaps. Do not claim a measured recovery time before a successful drill.

A real production restore can replace newer data, resurrect older records, and cause downtime. Require separate explicit owner approval, preserve a fresh recovery copy first, reconcile deletion requests, and verify authorized sign-in and access before reopening. Deleted records can persist in retained backups until they expire. A checksum detects corruption, not proof of complete restore; an attacker able to replace both files could replace the checksum. CMS authentication and private access are separate layers.

Official references:
- https://www.postgresql.org/docs/current/app-pgdump.html
- https://supabase.com/docs/guides/platform/backups
- https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
