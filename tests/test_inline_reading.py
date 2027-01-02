import unittest
from scripts.inline_reading import allowed, extract

class InlineTests(unittest.TestCase):
    def test_publisher_only(self):
        self.assertTrue(allowed("https://www.pcgamer.com/games/example"))
        for u in ("https://pcgamer.com.invalid/x","https://localhost/a","https://reader@pcgamer.com/a","http://pcgamer.com/x","https://pcgamer.com:444/x"):
            self.assertFalse(allowed(u))

    def test_copy(self):
        title = "New mountain routes announced"
        line = "The new mountain routes will open to the public on March 20 after winter maintenance."
        page = "<h1>"+title+"</h1><aside><p>"+line+"</p></aside><p>"+line+"</p>"
        self.assertEqual(extract(page,title),[line])
        self.assertEqual(extract('<meta name="robots" content="nosnippet">'+page,title),[])
        self.assertEqual(extract('{"isAccessibleForFree": false}'+page,title),[])
