#!/usr/bin/env python3
"""Collect news candidates for each category from the sources in scout/sources.md.
Usage: python3 scout/collect.py [--out FOLDER] [--data FOLDER] [--categories general,aviation]
Writes <out>/candidates/<category>.json and reads what was already posted from <data>/seen.json."""
import argparse, concurrent.futures, datetime, difflib, email.utils, html, html.parser, http.client, ipaddress
import json, os, re, socket, sys, time, urllib.parse, urllib.request, zlib, zoneinfo
import xml.etree.ElementTree as ET
import xml.parsers.expat

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# no personal details in the name we give to websites
UA = "Mozilla/5.0 (compatible; MorningScout/1.0)"
SOFIA = zoneinfo.ZoneInfo("Europe/Sofia")
UTC = datetime.timezone.utc
PER_CATEGORY = 25   # candidates sent to Claude
PER_NATIONAL = 60   # for a list of one country's own media: they are busy and many of their stories are dropped later
# address sections of those media that do not hold national news (world, sport, leisure, listings)
NOT_NATIONAL = {"mezhdunarodni", "sviat", "voina-v-ukraina", "sport", "futbol", "ozhivlenie", "razvlechenie",
                "spravochnik", "kuhnia", "knigi", "burzi-novini", "liubov-i-seks", "c"}
QUIET_MAX = 5       # categories with this daily maximum or less may use older stories
QUIET_DAYS = 5
SURROGATE = re.compile("[\ud800-\udfff]")
PAGE_LINKS = 15     # articles opened from a front page
SHORT_EXTRACT = 400  # a shorter or cut-off feed text is replaced by text from the article
ARTICLE_TEXT = 1500
MARKUP = 10_000      # characters of feed text that are looked at
PAGE = 600_000       # characters of a web page that are looked at
PARSE_SECONDS = 10
BROAD = ("technology", "business", "politics", "general")  # filled last, so a story goes to the narrower category
GENERIC = re.compile(r"logo|banner|default|placeholder|favicon|sprite|avatar|brand|share[-_]?image|site[-_]?image|og[-_]?default|fallback", re.I)


def options(description):
    p = argparse.ArgumentParser(description=description)
    p.add_argument("--out", default=os.path.join(ROOT, "work"), help="working folder (default: work/, not published)")
    p.add_argument("--data", default=os.path.join(ROOT, "data"), help="published data files (default: data/)")
    p.add_argument("--categories", nargs="*", default=[], help="category keys, separated by commas or spaces (default: all)")
    return p


def categories(wanted):
    cats = json.load(open(os.path.join(ROOT, "categories.json")))["categories"]
    keys = [k for w in wanted for k in re.split(r"[,\s]+", w) if k]
    unknown = set(keys) - {c["key"] for c in cats}
    if unknown:
        sys.exit("unknown category: " + ", ".join(sorted(unknown)))
    return [c for c in cats if not keys or c["key"] in keys]


def read_json(path, default):
    try:
        with open(path) as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def read_work(path):
    """A file of this run, or None if it is missing or damaged, so that only its category fails."""
    try:
        return read_json(path, None)
    except (OSError, ValueError) as e:
        print(f"::warning::cannot read {path}: {type(e).__name__}")


def write_json(path, data):
    """The file is replaced in one step, so it is never left half written."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    temp = path + ".tmp"
    try:
        with open(temp, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        os.replace(temp, path)
    finally:
        if os.path.exists(temp):
            os.remove(temp)


def valid_text(text):
    """Web text can hold half of a character pair (a lone surrogate), which cannot be saved."""
    return SURROGATE.sub("", text)


def now_sofia():
    return datetime.datetime.now(SOFIA)


def window_start(now):
    """Same rule as morning-scout.yml: since yesterday 18:00; on Monday and at weekends since Friday 18:00."""
    day = now.date()
    back = (day.weekday() - 4) % 7 if day.weekday() in (0, 5, 6) else 1
    return datetime.datetime.combine(day - datetime.timedelta(days=back), datetime.time(18), SOFIA)


def public_address(address):
    ip = ipaddress.ip_address(address.split("%")[0])
    ip = getattr(ip, "ipv4_mapped", None) or ip
    return ip.is_global and not ip.is_multicast


def public_connection(address, timeout=None, source_address=None):
    """Connect only to a public internet address. The checked address is the one used."""
    name, port = address
    found = [info[4][0] for info in socket.getaddrinfo(name, port, type=socket.SOCK_STREAM)]
    if not found or not all(public_address(a) for a in found):
        raise ValueError(f"not a public address: {name}")
    for n, a in enumerate(found, 1):
        try:
            return socket.create_connection((a, port), timeout, source_address)
        except OSError:
            if n == len(found):
                raise


class PublicHTTPSConnection(http.client.HTTPSConnection):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._create_connection = public_connection


class PublicHTTPSHandler(urllib.request.HTTPSHandler):
    def https_open(self, req):
        return self.do_open(PublicHTTPSConnection, req, context=self._context)


# https only: there is no handler for http, ftp or files, so a redirect to one of them fails.
# Every redirect opens a new connection, which is checked like the first.
OPENER = urllib.request.OpenerDirector()
for handler in (PublicHTTPSHandler(), urllib.request.HTTPRedirectHandler(),
                urllib.request.HTTPDefaultErrorHandler(), urllib.request.HTTPErrorProcessor(),
                urllib.request.UnknownHandler()):
    OPENER.add_handler(handler)


def unzip(body, limit):
    """Unpack gzip, never to more than the limit."""
    return zlib.decompressobj(16 + zlib.MAX_WBITS).decompress(body, limit)


def fetch(url, limit=5_000_000, accept="*/*"):
    if urllib.parse.urlsplit(url).scheme != "https":
        raise ValueError("not an https address")
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
    with OPENER.open(req, timeout=20) as r:
        body, end = b"", time.monotonic() + 30  # the timeout above is per read, this one is for the whole page
        while len(body) < limit:
            chunk = r.read1(min(65536, limit - len(body)))
            if not chunk:
                break
            if time.monotonic() > end:
                raise TimeoutError("page too slow")
            body += chunk
        if body[:2] == b"\x1f\x8b":
            body = unzip(body, limit)
        return r.geturl(), body


def host(url):
    h = (urllib.parse.urlsplit(url).hostname or "").lower()
    return h[4:] if h.startswith("www.") else h


def blacklist():
    """Hosts listed under '## Blacklist' in sources.md."""
    hosts, section = set(), ""
    for line in open(os.path.join(ROOT, "scout", "sources.md")):
        if line.startswith("## "):
            section = line[3:].strip().lower()
        elif section == "blacklist":
            hosts.update(host(u) for u in re.findall(r"https?://[^\s)]+", line))
    return hosts


def blocked(url, hosts):
    h = host(url)
    return any(h == b or h.endswith("." + b) for b in hosts)


def sources():
    """{category label in lower case: [(name, address, is_front_page)]} from sources.md."""
    found, section = {}, ""
    for line in open(os.path.join(ROOT, "scout", "sources.md")):
        if line.startswith("## "):
            section = line[3:].strip().lower()
            continue
        m = re.match(r"\d+\.\s+(.*?):\s+(https?://\S+)(\s+\(front page\))?", line)
        if m and section != "blacklist":
            found.setdefault(section, []).append((m.group(1), m.group(2), bool(m.group(3))))
    return found


def clean_url(url):
    """https only, without tracking parts. Returns '' if the address cannot be used."""
    try:
        p = urllib.parse.urlsplit(url.strip())
    except ValueError:
        return ""
    if p.scheme not in ("http", "https") or not p.hostname or re.search(r"[\s<>\"']", url.strip()) or SURROGATE.search(url):
        return ""
    query = [(k, v) for k, v in urllib.parse.parse_qsl(p.query, keep_blank_values=True)
             if not re.match(r"(utm_|at_|fbclid|gclid|mc_|cmp$|ref$|ref_|src$|source$|ito$|guccounter|ncid)", k, re.I)]
    return urllib.parse.urlunsplit(("https", p.netloc.lower(), p.path, urllib.parse.urlencode(query), ""))


def url_key(url):
    p = urllib.parse.urlsplit(clean_url(url))
    return host(clean_url(url)) + p.path.rstrip("/") + ("?" + p.query if p.query else "")


def words(title):
    return {w for w in re.findall(r"\w+", title.lower()) if len(w) > 2}


def similar(a, b):
    wa, wb = words(a), words(b)
    if wa and wb and len(wa & wb) / len(wa | wb) >= 0.55:
        return True
    return difflib.SequenceMatcher(None, a.lower(), b.lower()).ratio() >= 0.8


def plain(text, limit):
    text = re.sub(r"(?is)<(script|style)\b.*?</\1>", " ", html.unescape((text or "")[:MARKUP])[:MARKUP])
    text = " ".join(valid_text(html.unescape(re.sub(r"<[^>]*>", " ", text))).split())
    text = re.sub(r"\s*The post .{0,300}? appeared first on .*$", "", text)  # added by many feeds
    return text if len(text) <= limit else text[:limit].rsplit(" ", 1)[0] + "..."


def parse_date(text):
    """Feed or page date as an aware time. A date without a time zone is taken as Sofia time."""
    text = (text or "").strip()[:60]
    if not text:
        return None
    try:
        if re.match(r"\d{4}-\d\d-\d\d", text):
            if len(text) == 10:
                text += "T12:00:00"
            d = datetime.datetime.fromisoformat(re.sub(r"([+-]\d\d)(\d\d)$", r"\1:\2", text.replace("Z", "+00:00")))
        else:
            d = email.utils.parsedate_to_datetime(text)
    except (ValueError, TypeError, IndexError):
        return None
    return d if d.tzinfo else d.replace(tzinfo=SOFIA)


# Publishers whose photo address can ask for a size. Each was tested with a request. Guardian addresses are
# signed, so they are left as they are.
PHOTO_SIZES = (
    # BBC feeds give a small thumbnail; the same address has a larger size
    (r"(ichef\.bbci\.co\.uk/ace/standard)/\d+/", r"\1/976/"),
    # the others give pictures far wider than a story card
    (r"(images-assets\.nasa\.gov/image/[^?]+)~large(\.jpg).*", r"\1~medium\2"),
    (r"(//e2\.365dm\.com/\d\d/\d\d)/1920x1080/", r"\1/768x432/"),
    (r"(//electrek\.co/wp-content/uploads/[^?]+\?(?:[^#]*&)?w=)(?:1[1-9]\d\d|[2-9]\d{3})\b", r"\g<1>1000"),
    (r"^(https://static0\.(?:simpleflying|polygon)images\.com/wordpress/wp-content/uploads/[^?#]+)$", r"\1?w=1000"),
)


def good_image(url, base):
    if not url:
        return ""
    try:
        url = urllib.parse.urljoin(base, html.unescape(url.strip()))
    except ValueError:
        return ""
    if not url.startswith("https://") or re.search(r"[\s<>\"']", url) or SURROGATE.search(url) or GENERIC.search(url.split("?")[0].rsplit("/", 1)[-1]):
        return ""
    for pattern, size in PHOTO_SIZES:
        url = re.sub(pattern, size, url)
    return url


def no_entities(*declaration):
    raise ValueError("feed declares entities")


def parse_xml(body):
    """Refuse entity declarations (they can blow up in size). The XML parser reports them in any encoding."""
    body = body.lstrip()
    check = xml.parsers.expat.ParserCreate()
    check.EntityDeclHandler = no_entities
    check.Parse(body, True)
    return ET.fromstring(body)


def feed_items(source, address):
    _, body = fetch(address, accept="application/rss+xml, application/atom+xml, application/xml, text/xml, */*")
    out = []
    for node in parse_xml(body).iter():
        if node.tag.split("}")[-1] not in ("item", "entry"):
            continue
        text, link, pics, markup = {}, "", [], ""
        for child in node.iter():
            tag = child.tag.split("}")[-1]
            if tag == "link" and not link:
                if child.get("href") and child.get("rel", "alternate") == "alternate":
                    link = child.get("href")
                elif child.text:
                    link = child.text
            elif tag in ("content", "thumbnail", "enclosure") and child.get("url"):
                kind = (child.get("type") or "") + (child.get("medium") or "")
                if not kind or "image" in kind:
                    width = child.get("width") or ""
                    pics.append((int(width) if re.fullmatch(r"\d{1,9}", width) else 0, child.get("url")))
            elif child.text:
                text.setdefault(tag, child.text)
                if tag in ("description", "summary", "encoded", "content"):
                    markup += child.text
        inline = re.search(r"<img[^>]+src=[\"']([^\"']+)", markup[:MARKUP])
        image = max(pics, key=lambda p: p[0])[1] if pics else (inline.group(1) if inline else "")
        out.append({
            "source": source,
            "url": clean_url(link),
            "title": plain(text.get("title"), 200),
            "extract": plain(text.get("description") or text.get("summary") or text.get("encoded") or text.get("content"), 500),
            "image": good_image(image, address),
            "published": parse_date(text.get("pubDate") or text.get("published") or text.get("date") or text.get("updated")),
        })
    return out


class Page(html.parser.HTMLParser):
    """The parts of a web page that are needed. Web text: untrusted, only ever passed on as data."""
    SKIP = ("style", "nav", "aside", "header", "footer", "figure", "form")
    BLOCK = ("p", "div", "article", "section", "ul", "ol", "table", "h1", "h2", "h3", "body")

    def __init__(self):
        super().__init__()
        self.meta, self.links, self.times, self.scripts, self.paragraphs = {}, [], [], [], []
        self.skipped, self.articles, self.script, self.paragraph = dict.fromkeys(self.SKIP, 0), 0, False, None

    def end_paragraph(self):
        if self.paragraph is not None:
            text = " ".join("".join(self.paragraph[1]).split())
            if len(text) >= 60:  # shorter ones are mostly menus and captions
                self.paragraphs.append((self.paragraph[0], text))
        self.paragraph = None

    def handle_starttag(self, tag, attrs):
        a = {k: v or "" for k, v in attrs}
        if tag in self.BLOCK:
            self.end_paragraph()
        if tag == "meta":
            name = (a.get("property") or a.get("name") or "").lower()
            if name and a.get("content"):
                self.meta.setdefault(name, a["content"])
        elif tag == "a" and a.get("href"):
            self.links.append(a["href"])
        elif tag == "time" and re.match(r"\d{4}-", a.get("datetime", "")):
            self.times.append(a["datetime"])
        elif tag == "script":
            self.script = True
        elif tag in self.SKIP:
            self.skipped[tag] += 1
        elif tag == "article":
            self.articles += 1
        elif tag == "p" and not any(self.skipped.values()):
            self.paragraph = (self.articles > 0, [])

    def handle_endtag(self, tag):
        if tag in self.BLOCK:
            self.end_paragraph()
        if tag == "script":
            self.script = False
        elif tag in self.SKIP:
            self.skipped[tag] = max(0, self.skipped[tag] - 1)
        elif tag == "article":
            self.articles = max(0, self.articles - 1)

    def handle_data(self, data):
        if self.script:
            self.scripts.append(data)
        elif self.paragraph is not None and not any(self.skipped.values()):
            self.paragraph[1].append(data)


def parse_page(body):
    """Cut to a fixed size and fed in pieces with a time limit, so a broken page cannot stall the run."""
    text = body.decode("utf-8", "ignore")[:PAGE]
    page, end = Page(), time.monotonic() + PARSE_SECONDS
    for start in range(0, len(text), 16_000):
        if time.monotonic() > end:
            break
        page.feed(text[start:start + 16_000])
    page.end_paragraph()  # no close(): an unfinished tag at the end is simply dropped
    page.script_text = "".join(page.scripts)[:200_000]
    return page


def article_text(page):
    """The first paragraphs of an article page."""
    for inside_only in (True, False):
        text = " ".join(t for inside, t in page.paragraphs if inside or not inside_only)
        if len(text) >= 200:
            return plain(text.replace("<", " "), ARTICLE_TEXT)
    return ""


def fill_text(item):
    if len(item["extract"]) >= SHORT_EXTRACT and not item["extract"].rstrip(" []").endswith(("...", "\u2026")):
        return
    try:
        final, body = fetch(item["url"], limit=900_000, accept="text/html")
        if not blocked(final, blacklist()):
            text = article_text(parse_page(body))
            if len(text) > len(item["extract"]):
                item["extract"] = text
    except Exception:
        pass  # keep the feed text


def linked_data(page, name):
    """A text value from the page's description block for search engines (JSON-LD)."""
    m = re.search(r'"%s"\s*:\s*("(?:[^"\\]|\\.)*")' % name, page)
    try:
        return valid_text(json.loads(m.group(1))) if m else ""
    except ValueError:
        return ""


def read_article(source, url):
    final, body = fetch(url, limit=900_000, accept="text/html")
    page = parse_page(body)
    meta, script = page.meta, page.script_text
    date = meta.get("article:published_time", "")
    for name in ("datePublished", "dateCreated"):
        if not date:
            m = re.search(r'"%s"\s*:\s*"([^"]{1,60})"' % name, script)
            date = m.group(1) if m else ""
    if not date and page.times:
        date = page.times[0]
    return {
        "source": source,
        "url": clean_url(final),
        "title": plain(meta.get("og:title") or linked_data(script, "headline"), 200),
        "extract": plain(meta.get("og:description") or meta.get("description") or linked_data(script, "description"), 500),
        "image": good_image(meta.get("og:image") or linked_data(script, "thumbnailUrl"), final),
        "published": parse_date(date),
    }


def page_items(source, address):
    """For sites without a feed: take article links from the page, then read each article's own details."""
    final, body = fetch(address, accept="text/html")
    links = []
    for href in parse_page(body).links:
        url = clean_url(urllib.parse.urljoin(final, href.split("#")[0]))
        path = urllib.parse.urlsplit(url).path
        last = path.rstrip("/").rsplit("/", 1)[-1]
        if (host(url) == host(final) and len(last.split("-")) >= 4 and url not in links and path.count("/") >= 2
                and not re.search(r"/(products|podcasts|broadcasts|military-products|tag|category|events|news-archives)/|webinar|case-stud|dataset", path)):
            links.append(url)

    def one(url):
        try:
            return read_article(source, url)
        except Exception:
            return None

    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        return [a for a in pool.map(one, links[:PAGE_LINKS]) if a]


def read_source(entry):
    name, address, front = entry
    try:
        items = (page_items if front else feed_items)(name, address)
        return address, items, "" if items else "no items"
    except Exception as e:
        return address, [], f"{type(e).__name__} {getattr(e, 'code', '')}".strip()


def section(address):
    """The first part of the path, which on news sites names the section."""
    return (urllib.parse.urlsplit(address).path.split("/") + [""])[1]


def mix(items):
    """Newest first, taking one from each source in turn so one busy site does not fill the list."""
    queues = {}
    for i in sorted(items, key=lambda i: i["published"], reverse=True):
        queues.setdefault(i["source"], []).append(i)
    queues = list(queues.values())
    while queues:
        for q in queues:
            yield q.pop(0)
        queues = [q for q in queues if q]


def main():
    args = options(__doc__).parse_args()
    cats = categories(args.categories)
    listed, bad = sources(), blacklist()
    now = now_sofia()
    start = window_start(now)
    today = now.date().isoformat()

    # stories already posted: earlier days, and today's in the categories this run does not redo
    redo = {c["key"] for c in cats}
    seen = [s for s in read_json(os.path.join(args.data, "seen.json"), {"items": []})["items"]
            if s["date"] < today or s.get("field") not in redo]
    used_urls = {url_key(s["url"]) for s in seen}
    # the website's own headline and the rewritten one
    used_titles = [s[k] for s in seen for k in ("title", "original") if s.get(k)]

    wanted = {e for c in cats for e in listed.get(c["label"].lower(), []) if not blocked(e[1], bad)}
    with concurrent.futures.ThreadPoolExecutor(10) as pool:
        results = {address: (items, error) for address, items, error in pool.map(read_source, wanted)}

    report, chosen_by_key = {}, []
    for cat in sorted(cats, key=lambda c: (BROAD.index(c["key"]) + 1 if c["key"] in BROAD else 0, c["max"])):
        quiet = cat["max"] <= QUIET_MAX
        oldest = min(start, now - datetime.timedelta(days=QUIET_DAYS)) if quiet else start
        fresh, older, feeds = [], [], {}
        for name, address, _ in listed.get(cat["label"].lower(), []):
            if blocked(address, bad):
                feeds[name] = "blacklisted"
                continue
            items, error = results[address]
            usable = [i for i in items if i["url"] and i["title"] and i["published"] and not blocked(i["url"], bad)
                      and oldest <= i["published"] <= now + datetime.timedelta(hours=1)]
            feeds[name] = error or f"{len(items)} items, {sum(i['published'] >= start for i in usable)} in window"
            for i in usable:
                (fresh if i["published"] >= start else older).append(i)

        most = PER_CATEGORY
        if cat.get("bilingual"):
            most = PER_NATIONAL
            fresh, older = ([i for i in found if section(i["url"]) not in NOT_NATIONAL] for found in (fresh, older))
        picked = []

        def add(items, limit):
            for i in mix(items):
                if len(picked) >= limit:
                    return
                if url_key(i["url"]) in used_urls:
                    continue
                twin = next((p for p in picked if similar(p["title"], i["title"])), None)
                if twin:
                    if i["source"] != twin["source"] and i["source"] not in twin["also"]:
                        twin["also"].append(i["source"])
                    continue
                if any(similar(t, i["title"]) for t in used_titles):
                    continue
                used_urls.add(url_key(i["url"]))
                picked.append(dict(i, also=[]))

        add(fresh, most)
        add(older, min(most, cat["max"] * 3))  # older stories only fill a thin list
        used_titles += [p["title"] for p in picked]
        with concurrent.futures.ThreadPoolExecutor(8) as pool:
            list(pool.map(fill_text, picked))
        for n, p in enumerate(picked, 1):
            p.update(n=n, new=p["published"] >= start, published=p["published"].astimezone(SOFIA).isoformat(timespec="minutes"))
        write_json(os.path.join(args.out, "candidates", cat["key"] + ".json"),
                   {"category": cat["key"], "date": today, "feeds": feeds, "items": picked})
        report[cat["key"]] = (picked, feeds)

    print(f"window from {start:%Y-%m-%d %H:%M} Sofia time")
    for cat in cats:
        picked, feeds = report[cat["key"]]
        print(f"{cat['key']}: {len(picked)} candidates ({sum(p['new'] for p in picked)} new, "
              f"{sum(bool(p['image']) for p in picked)} with photo)")
        for name, state in feeds.items():
            print(f"    {name}: {state}")
    if not any(p for p, _ in report.values()):
        sys.exit("no candidates at all")


if __name__ == "__main__":
    main()
