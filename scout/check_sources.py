#!/usr/bin/env python3
"""Check that every website in scout/sources.md can be opened. Usage: python3 scout/check_sources.py"""
import re, sys, urllib.request
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"
section, bad = "", 0
for line in open("scout/sources.md"):
    if line.startswith("## "):
        section = line[3:].strip(); continue
    m = re.match(r"\d+\.\s+(.*?):\s+(https?://\S+)", line)
    if not m:
        continue
    name, url = m.groups()
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html"})
        with urllib.request.urlopen(req, timeout=20) as r:
            body = r.read(400000).decode("utf-8", "ignore")
            t = re.search(r"<title[^>]*>(.*?)</title>", body, re.S | re.I)
            res = f"OK {r.status}, {len(body)//1024} KB, title: {(t.group(1).strip()[:50] if t else '-')}"
    except Exception as e:
        bad += 1
        res = f"FAIL {getattr(e, 'code', type(e).__name__)}"
    print(f"{section:<11} {name[:34]:<34} {res}")
print(f"\n{bad} of the sites could not be opened")
