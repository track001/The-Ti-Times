"""Reject likely credentials and private exports before a public Pages deployment.

This is a guardrail, not a replacement for GitHub push protection or manual PII review.
Only path, line number, and rule names are printed, never matching secret values.
"""
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit, parse_qsl

RULES = {
    "private key": re.compile(r"-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----"),
    "Supabase secret key": re.compile(r"\bsb_secret_[A-Za-z0-9_-]{16,}\b"),
    "GitHub token": re.compile(r"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b"),
    "Google OAuth client secret": re.compile(r"\bGOCSPX-[A-Za-z0-9_-]{15,}\b"),
    "Google access token": re.compile(r"\bya29\.[A-Za-z0-9_-]{25,}\b"),
    "JWT": re.compile(r"\beyJ[A-Za-z0-9_-]{12,}\.eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{16,}\b"),
    "AWS access key ID": re.compile(r"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b"),
    "OpenAI secret key": re.compile(r"\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}\b"),
}
PRIVATE_SUFFIXES={".pem",".key",".p12",".pfx",".kdbx",".sqlite",".sqlite3"}
TEXT_SUFFIXES={".js",".jsx",".mjs",".ts",".tsx",".css",".html",".json",".svg",".txt",".md",".csv",".map",".xml",".yaml",".yml"}
PRIVATE_NAME=re.compile(r"^(?:\.env(?:\..*)?|(?:private|personal)[-_](?:export|backup|itinerary|flight|notes|data)(?:[-_.].*)?|(?:itinerary|booking-confirmation|boarding-pass|passport)[-_.].*)$",re.I)

URL_FIELD=re.compile(r"(?:url|href|link)$",re.I)
SECRET_PARAM=re.compile(r"^(?:access_token|refresh_token|id_token|oauth_token|provider_token|password|client_secret|samlrequest|samlresponse|signature|x-amz-signature)$",re.I)
def unsafe_public_url(value):
    if not value:
        return False
    if value!=value.strip() or any(ord(c)<32 or ord(c)==127 for c in value) or "\\" in value:
        return True
    try:
        u=urlsplit(value)
        if u.scheme not in ("https","http") or not u.hostname or u.username or u.password:
            return True
        return any(SECRET_PARAM.match(key) for key,_ in parse_qsl(u.query,keep_blank_values=True)+parse_qsl(u.fragment,keep_blank_values=True))
    except ValueError:
        return True

def unsafe_json_links(obj):
    if isinstance(obj,dict):
        return any((isinstance(v,str) and URL_FIELD.search(k) and unsafe_public_url(v)) or unsafe_json_links(v) for k,v in obj.items())
    if isinstance(obj,list):
        return any(unsafe_json_links(v) for v in obj)
    return False

def scan_file(path):
    findings=[]
    if path.is_symlink():
        return [(0,"symlink in public-bound tree")]
    if path.suffix.lower() in PRIVATE_SUFFIXES or PRIVATE_NAME.match(path.name):
        return [(0,"private file type or name")]
    if path.suffix.lower() not in TEXT_SUFFIXES:
        return findings
    try:
        with path.open(encoding="utf-8",errors="strict") as f:
            for line_no, line in enumerate(f,1):
                for name, pattern in RULES.items():
                    if pattern.search(line):
                        findings.append((line_no,name))
    except (UnicodeError,OSError):
        findings.append((0,"could not inspect text file"))
    if path.suffix.lower()==".json":
        try:
            if unsafe_json_links(json.loads(path.read_text(encoding="utf-8"))):
                findings.append((0,"unsafe or credential-bearing URL in JSON"))
        except (ValueError,OSError,RecursionError):
            findings.append((0,"invalid or unreadable JSON"))
    return findings

def main(root_paths):
    errors=0
    for root in map(Path,root_paths):
        if not root.exists():
            print(f"Missing scan input: {root}",file=sys.stderr)
            errors+=1
            continue
        files=(root,) if root.is_file() else root.rglob("*")
        for path in files:
            if not path.is_file() and not path.is_symlink():
                continue
            for line,name in scan_file(path):
                print(f"{path}:{line}: {name}",file=sys.stderr)
                errors+=1
    if errors:
        print(f"Security scan blocked publication: {errors} finding(s).",file=sys.stderr)
        return 1
    print("Public-bound security scan passed.")
    return 0

if __name__=="__main__":
    sys.exit(main(sys.argv[1:] or ["src","public","index.html"]))
