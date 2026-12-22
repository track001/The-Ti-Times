"""Read-only PostgreSQL snapshot packaging. Run only on a trusted private runner."""
import hashlib
import os
from pathlib import Path
import re
import subprocess
import tempfile
import sys

def run(args, *, env=None, timeout=600):
    # Do not print command output, credentials, or database errors to CI logs.
    result = subprocess.run(args, env=env, capture_output=True, timeout=timeout)
    if result.returncode:
        raise RuntimeError(f"{args[0]} failed (exit {result.returncode}); inspect privately")
    return result.stdout

def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def encrypt_archive(archive, dest, public_key, fingerprint):
    fingerprint = fingerprint.replace(":", "").upper()
    if not re.fullmatch(r"[A-F0-9]{64}", fingerprint):
        raise ValueError("Expected a full SHA-256 recovery certificate fingerprint")
    with tempfile.TemporaryDirectory(prefix="recovery-cert-") as home:
        cert = Path(home) / "recipient.pem"
        cert.write_text(public_key, encoding="utf-8")
        der = run(["openssl", "x509", "-in", str(cert), "-outform", "DER"])
        if hashlib.sha256(der).hexdigest().upper() != fingerprint:
            raise ValueError("Recovery certificate fingerprint mismatch")
        cert.write_bytes(run(["openssl", "x509", "-in", str(cert), "-outform", "PEM"]))
        # Require an RSA public key and use OAEP with SHA-256 for the content key.
        run(["openssl", "cms", "-encrypt", "-binary", "-aes-256-gcm", "-in", str(archive),
             "-out", str(dest), "-outform", "DER", "-recip", str(cert),
             "-keyopt", "rsa_padding_mode:oaep", "-keyopt", "rsa_oaep_md:sha256"])
    if not dest.is_file() or not dest.stat().st_size:
        raise RuntimeError("Encryption did not create an archive")

def backup():
    # Prevent accidental runs in either public newspaper repo.
    if os.environ.get("BACKUP_PRIVATE_RUNNER") != "true":
        raise RuntimeError("Private runner confirmation required")
    if os.environ.get("GITHUB_ACTIONS") == "true" and os.environ.get("BACKUP_REPOSITORY_PRIVATE") != "true":
        raise RuntimeError("Public repository execution forbidden")
    for name in ("PGHOST", "PGUSER", "PGPASSWORD", "BACKUP_PUBLIC_KEY", "BACKUP_KEY_FINGERPRINT"):
        if not os.environ.get(name):
            raise RuntimeError(f"Missing {name}")
    env = dict(os.environ, PGSSLMODE="verify-full", PGSSLROOTCERT=os.environ.get("PGSSLROOTCERT") or "system", PGOPTIONS="-c default_transaction_read_only=on", PGCONNECT_TIMEOUT="15", PGDATABASE=os.environ.get("PGDATABASE", "postgres"))
    # Refuse to describe a database-only snapshot as complete if Storage holds files.
    count = run(["psql", "-X", "-Atq", "-v", "ON_ERROR_STOP=1", "-c", "SELECT count(*) FROM storage.objects"], env=env, timeout=30).strip()
    if count != b"0":
        raise RuntimeError("Storage objects present or inventory unavailable; separate object backup required")
    out = Path(os.environ.get("BACKUP_OUTPUT", "encrypted-output")).resolve()
    out.mkdir(mode=0o700, parents=True, exist_ok=True)
    if any(out.iterdir()):
        raise RuntimeError("Output directory must be empty")
    with tempfile.TemporaryDirectory(prefix="newspaper-dump-") as tmp:
        archive = Path(tmp) / "snapshot.dump"
        cipher = Path(tmp) / "newspaper.dump.cms"
        run(["pg_dump", "--no-password", "--format=custom", "--lock-wait-timeout=5s", "--file", str(archive)], env=env)
        entries = run(["pg_restore", "--list", str(archive)])
        if b"TABLE DATA" not in entries:
            raise RuntimeError("Snapshot does not contain table data")
        encrypt_archive(archive, cipher, os.environ["BACKUP_PUBLIC_KEY"], os.environ["BACKUP_KEY_FINGERPRINT"])
        # Recheck storage; this is a guard, not a cross-service atomic snapshot.
        count = run(["psql", "-X", "-Atq", "-v", "ON_ERROR_STOP=1", "-c", "SELECT count(*) FROM storage.objects"], env=env, timeout=30).strip()
        if count != b"0":
            raise RuntimeError("Storage objects appeared during backup; separate object backup required")
        final = out / cipher.name
        # Private runner output only; no raw database files leave temporary storage.
        with final.open("xb") as target, cipher.open("rb") as source:
            import shutil
            shutil.copyfileobj(source, target)
        (out / "SHA256SUMS").write_text(f"{digest(final)}  {final.name}\n", encoding="ascii")
        print("Encrypted snapshot and SHA-256 checksum created; archive structure verified. Restore not yet verified.")

if __name__ == "__main__":
    try:
        backup()
    except (RuntimeError, ValueError, OSError, subprocess.TimeoutExpired) as error:
        # Exception details may contain command arguments, so only print safe class name.
        print(f"Backup did not complete: {type(error).__name__}. No success recorded.", file=sys.stderr)
        sys.exit(1)
