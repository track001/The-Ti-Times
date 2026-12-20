"""Verify local entry-point references in the built GitHub Pages artifact."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import os

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
SITE = os.environ.get("GITHUB_REPOSITORY", ROOT.name).split("/")[-1]

class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in {"script", "img", "iframe", "source"} and attrs.get("src"):
            self.paths.append(attrs["src"])
        if tag in {"link", "a"} and attrs.get("href"):
            self.paths.append(attrs["href"])

for entry in ("index.html", "privacy.html"):
    file = DIST / entry
    assert file.is_file() and file.stat().st_size, f"Missing entry point: {entry}"
    parser = References()
    parser.feed(file.read_text(encoding="utf-8"))
    for ref in parser.paths:
        url = urlsplit(ref)
        if url.scheme or url.netloc or not url.path:
            continue
        path = unquote(url.path)
        if path.startswith("/" + SITE + "/"):
            path = path[len(SITE) + 2:]
        target = (DIST / path.lstrip("/")).resolve()
        assert target.is_relative_to(DIST.resolve()), f"Path escapes artifact: {entry}"
        assert target.exists(), f"Missing local reference: {entry}: {path}"
print("Verified public entry points and local asset references.")
