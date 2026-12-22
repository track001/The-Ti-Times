import os
import hashlib
import unittest
from pathlib import Path
import tempfile
from unittest.mock import patch
from backup import digest, encrypt_archive, run, backup

class BackupTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.home = tempfile.TemporaryDirectory()
        cls.cert = Path(cls.home.name)/"cert.pem"
        cls.key = Path(cls.home.name)/"key.pem"
        run(["openssl","req","-x509","-newkey","rsa:3072","-nodes","-subj","/CN=Fixture Recovery",
             "-keyout",str(cls.key),"-out",str(cls.cert),"-days","1"])
        cls.fp = hashlib.sha256(run(["openssl","x509","-in",str(cls.cert),"-outform","DER"])).hexdigest()
        cls.pub = cls.cert.read_text()
    def decrypt(self, cipher):
        return run(["openssl","cms","-decrypt","-binary","-inform","DER","-in",str(cipher),"-recip",str(self.cert),"-inkey",str(self.key)])
    @classmethod
    def tearDownClass(cls):
        cls.home.cleanup()
    def test_encryption_roundtrip_and_tamper(self):
        with tempfile.TemporaryDirectory() as tmp:
            src, cipher = Path(tmp)/"raw", Path(tmp)/"cipher"
            src.write_bytes(b"fictional test record"*1000)
            encrypt_archive(src,cipher,self.pub,self.fp)
            self.assertNotIn(b"fictional test record", cipher.read_bytes())
            self.assertEqual(self.decrypt(cipher),src.read_bytes())
            before = digest(cipher)
            payload = bytearray(cipher.read_bytes())
            payload[-25] ^= 1
            cipher.write_bytes(payload)
            self.assertNotEqual(before,digest(cipher))
            with self.assertRaises(RuntimeError):
                self.decrypt(cipher)
    def test_wrong_key_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            src,cipher=Path(tmp)/"raw",Path(tmp)/"cipher"
            src.write_text("fixture")
            with self.assertRaises(ValueError):
                encrypt_archive(src,cipher,self.pub,"0"*64)
            self.assertFalse(cipher.exists())
    def test_refuse_public_runner(self):
        with patch.dict(os.environ,{"GITHUB_ACTIONS":"true","BACKUP_PRIVATE_RUNNER":"true","BACKUP_REPOSITORY_PRIVATE":"false"},clear=True):
            with self.assertRaisesRegex(RuntimeError,"Public repository"):
                backup()
    def test_missing_credentials(self):
        with patch.dict(os.environ,{"BACKUP_PRIVATE_RUNNER":"true"},clear=True):
            with self.assertRaisesRegex(RuntimeError,"Missing PGHOST"):
                backup()
    def test_refuse_nonempty_storage(self):
        with patch.dict(os.environ,{"BACKUP_PRIVATE_RUNNER":"true","PGHOST":"fixture","PGUSER":"fixture","PGPASSWORD":"fixture","BACKUP_PUBLIC_KEY":"fixture","BACKUP_KEY_FINGERPRINT":"fixture"},clear=True):
            with patch("backup.run",return_value=b"1"):
                with self.assertRaisesRegex(RuntimeError,"Storage objects"):
                    backup()

    def test_mock_snapshot_packaging_is_encrypted_only(self):
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp)/"out"
            env = {"BACKUP_PRIVATE_RUNNER":"true","PGHOST":"fixture","PGUSER":"fixture","PGPASSWORD":"fixture",
                   "BACKUP_PUBLIC_KEY":self.pub,"BACKUP_KEY_FINGERPRINT":self.fp,"BACKUP_OUTPUT":str(output)}
            def fake(args, **kwargs):
                if args[0] == "psql":
                    self.assertEqual(kwargs["env"]["PGSSLMODE"],"verify-full")
                    self.assertIn("read_only=on",kwargs["env"]["PGOPTIONS"])
                    return b"0"
                if args[0] == "pg_dump":
                    Path(args[-1]).write_bytes(b"fake archive")
                    return b""
                if args[0] == "pg_restore":
                    return b"TABLE DATA fixture"
                return run(args, **kwargs)
            with patch.dict(os.environ,env,clear=True), patch("backup.run",side_effect=fake):
                backup()
            self.assertEqual({p.name for p in output.iterdir()},{"newspaper.dump.cms","SHA256SUMS"})
            self.assertEqual(self.decrypt(output/"newspaper.dump.cms"),b"fake archive")
            self.assertTrue((output/"SHA256SUMS").read_text().startswith(digest(output/"newspaper.dump.cms")))
    def test_dump_failure_does_not_create_artifact(self):
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp)/"out"
            env = {"BACKUP_PRIVATE_RUNNER":"true","PGHOST":"fixture","PGUSER":"fixture","PGPASSWORD":"fixture",
                   "BACKUP_PUBLIC_KEY":self.pub,"BACKUP_KEY_FINGERPRINT":self.fp,"BACKUP_OUTPUT":str(output)}
            with patch.dict(os.environ,env,clear=True), patch("backup.run",side_effect=[b"0",RuntimeError("fixture dump failure")]):
                with self.assertRaises(RuntimeError):
                    backup()
            self.assertEqual(list(output.iterdir()),[])
    def test_storage_change_fails_closed(self):
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp)/"out"
            env = {"BACKUP_PRIVATE_RUNNER":"true","PGHOST":"fixture","PGUSER":"fixture","PGPASSWORD":"fixture",
                   "BACKUP_PUBLIC_KEY":self.pub,"BACKUP_KEY_FINGERPRINT":self.fp,"BACKUP_OUTPUT":str(output)}
            counts=iter([b"0",b"1"])
            def fake(args, **kwargs):
                if args[0] == "psql":
                    return next(counts)
                if args[0] == "pg_dump":
                    Path(args[-1]).write_bytes(b"fake archive")
                    return b""
                if args[0] == "pg_restore":
                    return b"TABLE DATA fixture"
                return run(args, **kwargs)
            with patch.dict(os.environ,env,clear=True), patch("backup.run",side_effect=fake):
                with self.assertRaisesRegex(RuntimeError,"Storage objects appeared"):
                    backup()
            self.assertEqual(list(output.iterdir()),[])

if __name__ == "__main__":
    unittest.main()
