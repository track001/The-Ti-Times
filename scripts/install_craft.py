"""Install digest-pinned, official Craft browser releases into the Pages artifact.

No account data is sent to Craft. The upstream entry points run only in an
opaque-origin sandbox after a message from the signed-in newspaper UI.
"""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path, PurePosixPath
import json, os, re, shutil, stat, subprocess, tempfile, zipfile

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "src/toolbelt/craftReleases.json"
SCRIPT = re.compile(r"<script\b([^>]*)>([\s\S]*?)</script\s*>", re.I)
PRELOAD = re.compile(r'<link\b[^>]*\brel=["\'](?:modulepreload|preload)["\'][^>]*>', re.I)
POLICY = ("default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; "
          "style-src 'self' 'unsafe-inline'; connect-src 'self' blob: data:; "
          "img-src 'self' blob: data:; font-src 'self' blob: data:; "
          "media-src 'self' blob: data:; worker-src 'self' blob:; "
          "object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'")

def prepare_entry(folder):
    index = folder / "index.html"
    html = index.read_text(encoding="utf-8")
    scripts = []
    def extract(match):
        attrs, body = match.groups()
        # The pinned release entry points use inline classic or module scripts.
        if attrs.strip() not in ('', 'type="module"', "type='module'"):
            raise ValueError("Unreviewed Craft entry script attributes: " + attrs[:90])
        name = f"newspaper-craft-entry-{len(scripts)}.js"
        (folder / name).write_text(body, encoding="utf-8")
        scripts.append({"src": "./" + name, "module": "module" in attrs})
        return ""
    html = SCRIPT.sub(extract, html)
    if not scripts or re.search(r"<script\b", html, re.I):
        raise ValueError("Unrecognized Craft entry point")
    html = PRELOAD.sub("", html)
    # No code from the release executes in a top-level or same-origin document.
    # The parent grants a one-time start without transmitting any identity or token.
    gate = """const notice = document.createElement('p');
notice.style.cssText = 'position:fixed;z-index:999999;inset:0;margin:0;padding:24px;display:grid;place-content:center;text-align:center;background:#171820;color:#fff;font:16px system-ui';
notice.textContent = 'Open this editor from the signed-in newspaper Toolbelt.';
document.body.append(notice);
if (window.parent !== window && window.origin === 'null') {
  let started = false;
  const start = async (event) => {
    if (started || event.source !== window.parent || event.origin !== location.origin || event.data?.type !== 'newspaper-craft-start') return;
    started = true;
    window.removeEventListener('message', start);
    notice.remove();
    try {
      for (const entry of """ + json.dumps(sorted(scripts,key=lambda entry:entry["module"])) + """) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = entry.src;
          if (entry.module) script.type = 'module';
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
      }
      window.parent.postMessage({type:'newspaper-craft-booted'}, location.origin);
    } catch {
      notice.textContent = 'The editor could not start. Close it and try again, or use a quick editor in Toolbelt.';
      document.body.append(notice);
      window.parent.postMessage({type:'newspaper-craft-error'}, location.origin);
    }
  };
  window.addEventListener('message', start);
  window.parent.postMessage({type:'newspaper-craft-ready'}, location.origin);
}
"""
    (folder / "newspaper-craft-gate.js").write_text(gate, encoding="utf-8")
    html = re.sub(r"<head\s*>", lambda m: m.group() + '\n<meta http-equiv="Content-Security-Policy" content="' + POLICY + '">', html, count=1, flags=re.I)
    html = re.sub(r"</body\s*>", '<script src="./newspaper-craft-gate.js"></script>\n</body>', html, count=1, flags=re.I)
    index.write_text(html, encoding="utf-8")

def digest(path):
    with path.open("rb") as handle:
        h=sha256()
        for block in iter(lambda:handle.read(1024*1024), b""):
            h.update(block)
        return h.hexdigest()

def install(entry, cache, dest):
    app, version, asset = entry["id"], entry["version"], entry["asset"]
    if not re.fullmatch(r"[a-z]+craft", app) or not re.fullmatch(r"\d+\.\d+\.\d+", version) or asset != f"{app}-web-{version}.zip":
        raise ValueError("Unexpected release name")
    if not re.fullmatch(r"[a-f0-9]{64}", entry["sha256"]):
        raise ValueError("Invalid release digest")
    path = cache / asset
    if not path.is_file():
        temp = cache / (asset+".part")
        url = f"https://github.com/storytold/{app}/releases/download/v{version}/{asset}"
        subprocess.run(["curl","--fail","--location","--silent","--show-error","--retry","3","--max-time","180","--proto","=https",url,"-o",str(temp)],check=True)
        if temp.stat().st_size != entry["bytes"] or digest(temp) != entry["sha256"]:
            raise ValueError(f"Checksum mismatch for {app}")
        temp.replace(path)
    if path.stat().st_size != entry["bytes"] or digest(path) != entry["sha256"]:
        raise ValueError(f"Checksum mismatch for {app}")
    folder = dest / app
    folder.mkdir()
    with zipfile.ZipFile(path) as z:
        entries = z.infolist()
        if sum(x.file_size for x in entries) > 320*1024*1024:
            raise ValueError("Unexpectedly large Craft release")
        for info in entries:
            if "\\" in info.filename:
                raise ValueError("Unsafe archive path")
            rel = PurePosixPath(info.filename)
            if not rel.parts or rel.parts[0] != asset[:-4] or '..' in rel.parts or rel.is_absolute() or stat.S_ISLNK(info.external_attr >> 16):
                raise ValueError("Unsafe archive entry")
            target = folder.joinpath(*rel.parts[1:])
            if info.is_dir():
                target.mkdir(parents=True, exist_ok=True)
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                with z.open(info) as source, target.open("wb") as output:
                    shutil.copyfileobj(source, output)
    # PhotoCraft 0.24.6's split loader imports the same eframe snippet
    # from app/snippets, but the official ZIP only includes it at the root.
    if app == "photocraft" and version == "0.24.6":
        shutil.copytree(folder / "snippets", folder / "app/snippets", dirs_exist_ok=True)
    prepare_entry(folder)
    print(f"Installed {app} {version} (verified official release)", flush=True)

def main():
    manifest = json.loads(MANIFEST.read_text())
    dest=ROOT/"dist/craft-apps"
    if not dest.parent.is_dir():
        raise SystemExit("Build the newspaper before installing Craft.")
    with tempfile.TemporaryDirectory() as tmp:
        cache=Path(os.environ.get("CRAFT_CACHE_DIR",tmp))
        cache.mkdir(parents=True, exist_ok=True)
        staging=dest.with_name("craft-apps-staging")
        if staging.exists(): shutil.rmtree(staging)
        staging.mkdir()
        try:
            with ThreadPoolExecutor(max_workers=4) as pool:
                list(pool.map(lambda e:install(e,cache,staging),manifest))
            size=sum(p.stat().st_size for p in staging.rglob("*") if p.is_file())
            if size>850*1024*1024:
                raise ValueError("Craft suite exceeds the static-site size budget")
            if dest.exists(): shutil.rmtree(dest)
            staging.rename(dest)
        finally:
            if staging.exists(): shutil.rmtree(staging)

if __name__=="__main__":
    main()
