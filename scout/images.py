#!/usr/bin/env python3
"""Add the main photo (the og:image address) to today's items that have none.
Usage: python3 scout/images.py YYYY-MM-DD
Only the address is saved. Nothing is downloaded or stored."""
import json, re, sys, html, collections, urllib.request, urllib.parse

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"
GENERIC = re.compile(r"logo|banner|default|placeholder|favicon|sprite|avatar|brand|share[-_]?image|site[-_]?image|og[-_]?default|fallback", re.I)

def fetch(url, limit=600_000, method="GET"):
    req = urllib.request.Request(url, method=method, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return r.status, r.headers.get("Content-Type", ""), (r.read(limit) if method == "GET" else b"")

def og_image(page_url):
    _, _, body = fetch(page_url)
    text = body.decode("utf-8", "ignore")
    for tag in re.findall(r"<meta[^>]+>", text, re.I):
        if re.search(r'(property|name)=["\'](og:image|twitter:image)(:src)?["\']', tag, re.I):
            m = re.search(r'content=["\']([^"\']+)["\']', tag, re.I)
            if m:
                return urllib.parse.urljoin(page_url, html.unescape(m.group(1)))
    return None

def works(img):
    try:
        status, ctype, _ = fetch(img, method="HEAD")
        return status == 200 and ctype.lower().startswith("image/")
    except Exception:
        try:
            status, ctype, _ = fetch(img, limit=2000)
            return status == 200 and ctype.lower().startswith("image/")
        except Exception:
            return False

today = sys.argv[1]
data = json.load(open("news.json"))
found = {}
for i, item in enumerate(data["items"]):
    if item["date"] != today or item.get("image"):
        continue
    try:
        img = og_image(item["url"])
    except Exception as e:
        print("no page:", item["url"][:70], type(e).__name__); continue
    if not img or not img.startswith("https://") or GENERIC.search(img.rsplit("/", 1)[-1]) or not works(img):
        print("no photo:", item["title"][:60]); continue
    found[i] = img

# one picture used by several stories is a generic banner, not a photo of the story
count = collections.Counter(found.values())
added = 0
for i, img in found.items():
    if count[img] == 1:
        data["items"][i]["image"] = img; added += 1
    else:
        print("shared picture skipped:", data["items"][i]["title"][:60])
json.dump(data, open("news.json", "w"), indent=2, ensure_ascii=False)
print(f"photos added: {added}")
