from pathlib import Path
import tempfile
import unittest
import importlib.util
import json

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("install_craft",ROOT/"scripts/install_craft.py")
craft=importlib.util.module_from_spec(spec)
spec.loader.exec_module(craft)

class CraftReleaseTests(unittest.TestCase):
    def test_pinned_releases_match_toolbelt(self):
        entries=json.loads((ROOT/"src/toolbelt/craftReleases.json").read_text())
        self.assertEqual(len(entries),10)
        self.assertEqual(len({e["id"] for e in entries}),10)
        toolbelt=(ROOT/"src/Toolbelt.jsx").read_text()
        for e in entries:
            self.assertRegex(e["sha256"],r"^[a-f0-9]{64}$")
            self.assertGreater(e["bytes"],0)
            self.assertIn("'craft-"+e["id"]+"'",toolbelt)
    def test_entry_scripts_are_gated_and_ordered(self):
        with tempfile.TemporaryDirectory() as tmp:
            d=Path(tmp)
            (d/"index.html").write_text('<html><head><script type="module">import "./test.js";</script><link rel="modulepreload" href="test.js"></head><body><canvas></canvas><script>window.classic=true;</script></body></html>')
            craft.prepare_entry(d)
            html=(d/"index.html").read_text()
            gate=(d/"newspaper-craft-gate.js").read_text()
            self.assertNotIn('modulepreload',html)
            self.assertNotIn('import "./test.js"',html)
            self.assertIn("Content-Security-Policy",html)
            self.assertIn("window.origin === 'null'",gate)
            self.assertIn("event.source !== window.parent",gate)
            self.assertIn("event.origin !== location.origin",gate)
            self.assertLess(gate.index("entry-1.js"),gate.index("entry-0.js"))
            self.assertEqual((d/"newspaper-craft-entry-0.js").read_text(),'import "./test.js";')
    def test_isolation_contract(self):
        source=(ROOT/"src/toolbelt/CraftWorkspace.jsx").read_text()
        self.assertIn('sandbox="allow-scripts allow-downloads"',source)
        self.assertNotIn("allow-same-origin",source)
        self.assertIn("e.origin!=='null'",source)
        self.assertIn("frame.current?.contentWindow",source)
        self.assertIn("auth.diningOnly", (ROOT/"src/Toolbelt.jsx").read_text())

if __name__=="__main__":unittest.main()
