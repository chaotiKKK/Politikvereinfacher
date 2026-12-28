#!/usr/bin/env python3
"""HEAD-check every URL in data/fakten.json, docs/, and deutschland-bilanz-optimiert.html; report broken or redirected links."""
import json
import re
import ssl
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

import certifi

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "fakten.json"
HTML = ROOT / "deutschland-bilanz-optimiert.html"
DOCS = ROOT / "docs"
TIMEOUT = 15
SSL_CTX = ssl.create_default_context(cafile=certifi.where())
UA = "Mozilla/5.0 (compatible; FaktenLinkCheck/1.0)"
URL_RE = re.compile(r"https?://[^\s\"'<>)]+")
SKIP_URL_SUBSTRINGS = ("w3.org/2000/svg", "w3.org/1999/xhtml", "w3.org/1999/xlink")


def strip_trailing(url):
    return url.rstrip(".,;:!?]")


def extract_urls_from_text(text):
    """Return list of URLs found in text, handling markdown links with nested parens."""
    urls = []
    i = 0
    n = len(text)
    while True:
        idx = text.find("http", i)
        if idx == -1:
            break
        # determine if this http is part of a markdown link: preceding chars should be ](
        is_md = idx >= 2 and text[idx - 2:idx] == "]("
        if is_md:
            # scan with paren depth
            depth = 1
            j = idx
            # start after the '(' which is at idx-1; we count from idx-1
            k = idx - 1  # position of '('
            k += 1
            depth = 1
            start = idx
            while k < n and depth > 0:
                c = text[k]
                if c == "(":
                    depth += 1
                elif c == ")":
                    depth -= 1
                    if depth == 0:
                        break
                k += 1
            url = text[start:k]
            urls.append(url)
            i = k + 1
        else:
            m = URL_RE.match(text, idx)
            if m:
                urls.append(m.group(0))
                i = m.end()
            else:
                i = idx + 4
    return urls


def add_url(out, ident, u):
    if u and not any(s in u for s in SKIP_URL_SUBSTRINGS):
        out.append((ident, u))


def urls_from_fakten():
    data = json.loads(DATA.read_text(encoding="utf-8"))
    out = []
    for entries in data.get("kapitel", {}).values():
        for e in entries:
            ident = e.get("id", "?")
            add_url(out, ident, e.get("link"))
            for l in e.get("weitere_links") or []:
                add_url(out, ident + " (weitere)", l.get("link"))
    return out


def urls_from_text(path, prefix):
    out = []
    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return out
    for i, line in enumerate(text.splitlines(), 1):
        for u in extract_urls_from_text(line):
            u = strip_trailing(u)
            if any(s in u for s in SKIP_URL_SUBSTRINGS):
                continue
            out.append((f"{prefix}:{i}", u))
    return out


def urls_from_docs():
    out = []
    if DOCS.exists():
        for path in sorted(DOCS.rglob("*")):
            if path.is_file():
                rel = path.relative_to(ROOT).as_posix()
                out.extend(urls_from_text(path, rel))
    return out


def collect_urls():
    all_items = []
    all_items.extend(urls_from_fakten())
    all_items.extend(urls_from_text(HTML, "html"))
    all_items.extend(urls_from_docs())
    seen = set()
    uniq = []
    for label, u in all_items:
        if u in seen:
            continue
        seen.add(u)
        uniq.append((label, u))
    return uniq


RETRY_CODES = (429, 502, 503, 504)
RETRY_DELAYS = (1.5, 4.0)
WARN_CODES = (403, 429, 503)


def _request(url):
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, method=method, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT, context=SSL_CTX) as r:
                final = r.geturl()
                redirected = final != url
                return r.status, None, final, redirected
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (400, 405, 406):
                continue
            return e.code, None, url, False
        except Exception as ex:
            return None, str(ex), url, False
    return None, "no response", url, False


def check(url):
    result = (None, "no response", url, False)
    for attempt in range(len(RETRY_DELAYS) + 1):
        result = _request(url)
        status, err = result[0], result[1]
        if (err or status in RETRY_CODES) and attempt < len(RETRY_DELAYS):
            time.sleep(RETRY_DELAYS[attempt])
            continue
        return result
    return result


def main():
    items = collect_urls()
    bad = []
    warn = []
    redirects = []
    ok = 0
    for label, url in items:
        status, err, final, redirected = check(url)
        tag = f"{label:40} {url}"
        if err:
            print(f"UNREACHABLE  {tag}  -> {err}")
            bad.append((label, url, err))
        elif status in (404, 410):
            print(f"{status}          {tag}")
            bad.append((label, url, status))
        elif status in WARN_CODES:
            print(f"{status} (bot/limit) {tag}")
            warn.append((label, url, status))
        elif status and 200 <= status < 400:
            if redirected:
                print(f"REDIRECT     {tag}  -> {final}")
                redirects.append((label, url, final))
            else:
                ok += 1
        else:
            print(f"{status}          {tag}")
            bad.append((label, url, status))
    print(
        f"\nTotal unique URLs: {len(items)}  OK: {ok}  "
        f"Redirects: {len(redirects)}  Warnings(403/429/503): {len(warn)}  Failures: {len(bad)}"
    )
    if redirects:
        print("\nRedirected links (update to final URL to avoid aging):")
        for label, url, final in redirects:
            print(f"  {label:40} {url}  ->  {final}")
    if bad:
        sys.exit(1)


if __name__ == "__main__":
    main()