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

if __name__ == "__main__":
    unittest.main()
