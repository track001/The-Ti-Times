import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from security_scan import scan_file

class PublicSecurityScanTest(unittest.TestCase):
    def test_secrets_detected(self):
        with TemporaryDirectory() as d:
            p=Path(d)/"source.js"
            for value in ("sb_"+"secret_"+"Z"*24, "gh"+"p_"+"A"*36, "GOC"+"SPX-"+"b"*20, "-----BEGIN "+"PRIVATE KEY-----"):
                p.write_text(value)
                self.assertTrue(scan_file(p))
    def test_publishable_key_allowed(self):
        with TemporaryDirectory() as d:
            p=Path(d)/"source.js"
            p.write_text("sb_publishable_"+"k"*24)
            self.assertEqual(scan_file(p),[])
    def test_private_export_not_published(self):
        with TemporaryDirectory() as d:
            p=Path(d)/"booking-confirmation.pdf";p.write_bytes(b"test")
            self.assertTrue(scan_file(p))



class PublicLinkChecks(unittest.TestCase):
    def test_untrusted_urls_are_rejected_without_printing_values(self):
        from security_scan import unsafe_json_links
        for value in ("javascript:alert(1)", "data:text/html,bad", "https://user:secret@example.test/", "https://example.test/?access_token=fixture", "https://example.test/#refresh_token=fixture", "https://example.test/\npath"):
            self.assertTrue(unsafe_json_links({"stories":[{"url":value}]}))
        self.assertFalse(unsafe_json_links({"stories":[{"url":"https://example.test/article"},{"referenceUrl":""}]}))

if __name__=="__main__":unittest.main()
