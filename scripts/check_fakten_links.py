#!/usr/bin/env python3
"""HEAD-check every 'link' URL in data/fakten.json; report 404 / unreachable."""
import json, sys, urllib.request, urllib.error, ssl
import certifi
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "fakten.json"
TIMEOUT = 15
SSL_CTX = ssl.create_default_context(cafile=certifi.where())
UA = "Mozilla/5.0 (compatible; FaktenLinkCheck/1.0)"


def urls_from(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    out = []
    for kap, entries in data.get("kapitel", {}).items():
        for e in entries:
            u = e.get("link")
            if u:
                out.append((e.get("id", "?"), u))
    # de-duplicate while keeping ids
    seen = set()
    uniq = []
    for fid, u in out:
        if u in seen:
            continue
        seen.add(u)
        uniq.append((fid, u))
    return uniq


def check(url):
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, method=method, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT, context=SSL_CTX) as r:
                return r.status, None
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (400, 405, 406):
                continue  # retry with GET
            return e.code, None
        except Exception as ex:
            return None, str(ex)
    return None, "no response"


def main():
    items = urls_from(DATA)
    bad = []
    warn = []
    ok = 0
    for fid, url in items:
        status, err = check(url)
        tag = f"{fid:8} {url}"
        if err:
            print(f"UNREACHABLE  {tag}  -> {err}")
            bad.append((fid, url, err))
        elif status == 404:
            print(f"404          {tag}")
            bad.append((fid, url, 404))
        elif status == 403:
            print(f"403 (bot?)   {tag}")
            warn.append((fid, url))
        elif status and 200 <= status < 400:
            ok += 1
        else:
            print(f"{status}          {tag}")
            bad.append((fid, url, status))
    print(f"\nTotal unique URLs: {len(items)}  OK: {ok}  Warnings(403): {len(warn)}  Failures: {len(bad)}")
    if bad:
        sys.exit(1)


if __name__ == "__main__":
    main()
