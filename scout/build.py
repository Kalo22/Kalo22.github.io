#!/usr/bin/env python3
"""Check the summaries and write the data files.
Usage: python3 scout/build.py [--out FOLDER] [--data FOLDER] [--categories general,aviation]
Reads <out>/summaries/ and writes <data>/<category>.json, <data>/index.json and <data>/seen.json.
A category without new stories keeps its old file, marked "stale" if it is from an earlier day."""
import collections, concurrent.futures, datetime, os, time
import images
from collect import (ROOT, options, categories, read_json, read_work, write_json, blacklist, blocked,
                     url_key, similar, now_sofia)

MEMORY_DAYS = 5
PHOTO_SECONDS = 4 * 60  # after this, stories are published without looking for a missing photo
COLOUR_SECONDS = 90  # for all photo colours together: the job has a time limit
# pages saved before the switch to data/ still read news.json: written until this day, then this part can go
NEWS_JSON_UNTIL = "2026-12-31"
NEWS_JSON_FIELDS = ("aviation", "defence", "technology", "general", "bulgaria")


def add_photo(item, deadline):
    """For a story whose feed had no photo: take the address of the article's main picture."""
    if not item["image"] and time.monotonic() < deadline:
        item["image"] = images.find(item["url"])


def add_colour(item, deadline):
    """The main colour of the story's photo, for the theme that paints a story in it."""
    if item["image"].startswith("https://") and time.monotonic() < deadline:
        item["colour"] = images.colour(item["image"])


def follow_categories(folder):
    """A category removed from categories.json loses its file; a lowered maximum cuts the old file."""
    maximum = {c["key"]: c["max"] for c in categories([])}
    for name in os.listdir(folder) if os.path.isdir(folder) else []:
        key, ext = os.path.splitext(name)
        if ext != ".json" or key in ("index", "seen"):
            continue
        path = os.path.join(folder, name)
        if key not in maximum:
            os.remove(path)
            continue
        data = read_json(path, None)
        if len(data["items"]) > maximum[key]:
            write_json(path, dict(data, items=data["items"][:maximum[key]]))


def write_news_json(folder, path):
    """The newest day of the five old categories, in the old format."""
    stories = [i for key in NEWS_JSON_FIELDS
               for i in read_json(os.path.join(folder, key + ".json"), {"items": []})["items"]]
    if not stories:
        return
    newest = max(i["date"] for i in stories)
    names = ("date", "field", "title", "summary", "source", "url", "image")
    write_json(path, {"items": [{k: i[k] for k in names if k in i} for i in stories if i["date"] == newest]})


def main():
    args = options(__doc__).parse_args()
    cats = categories(args.categories)
    out, bad = args.data, blacklist()
    now = now_sofia()
    today = now.date().isoformat()
    memory = read_json(os.path.join(out, "seen.json"), {"items": []})["items"]

    # today's stories of the categories this run does not redo must not appear twice
    redo = {c["key"] for c in cats}
    published = [s for s in memory if s["date"] == today and s.get("field") not in redo]
    new, urls, titles = {}, {url_key(s["url"]) for s in published}, [s["title"] for s in published]
    for cat in cats:
        data = read_work(os.path.join(args.out, "summaries", cat["key"] + ".json"))
        try:
            if not data or data["date"] != today:
                continue
            keep, kept_urls, kept_titles = [], set(urls), list(titles)
            for i in data["items"]:
                if (not i["url"].startswith("https://") or blocked(i["url"], bad) or url_key(i["url"]) in kept_urls
                        or any(similar(t, i["title"]) for t in kept_titles)
                        or not (i["title"] and i["summary"] and i["topic"] and i["source"])):
                    continue
                story = {k: i[k] for k in ("title", "summary", "topic", "source", "url", "image", "published")}
                if not all(isinstance(v, str) for v in story.values()):
                    raise TypeError("a value is not text")
                story["original"] = str(i.get("original") or i["title"])
                if isinstance(i.get("title_bg"), str) and isinstance(i.get("summary_bg"), str):
                    story["title_bg"], story["summary_bg"] = i["title_bg"], i["summary_bg"]
                kept_urls.add(url_key(story["url"]))
                kept_titles.append(story["title"])
                keep.append(story)
        except (KeyError, TypeError, AttributeError, ValueError) as e:
            print(f"::warning::{cat['key']}: damaged summaries file ({type(e).__name__})")
            continue
        new[cat["key"]] = keep[:cat["max"]]
        urls.update(url_key(i["url"]) for i in new[cat["key"]])
        titles += [i["title"] for i in new[cat["key"]]]

    items = [i for keep in new.values() for i in keep]
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        deadline = time.monotonic() + PHOTO_SECONDS
        list(pool.map(lambda i: add_photo(i, deadline), items))
    # one picture used by several stories is a generic banner, not a photo of the story
    pictures = collections.Counter(i["image"] for i in items)
    if not images.can_read():
        print("::warning::the picture library is not installed: stories get no photo colour")
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        deadline = time.monotonic() + COLOUR_SECONDS
        list(pool.map(lambda i: add_colour(i, deadline), [i for i in items if pictures[i["image"]] == 1]))

    for cat in cats:
        key = cat["key"]
        path = os.path.join(out, key + ".json")
        if new.get(key):
            stories = []
            for i in new[key]:
                story = {"date": today, "field": key, "title": i["title"], "summary": i["summary"], "topic": i["topic"],
                         "source": i["source"], "url": i["url"], "published": i["published"]}
                if i["image"].startswith("https://") and pictures[i["image"]] == 1:
                    story["image"] = i["image"]
                    if i.get("colour"):
                        story["colour"] = i["colour"]
                for name in ("title_bg", "summary_bg"):
                    if name in i:
                        story[name] = i[name]
                stories.append(story)
            write_json(path, {"category": key, "date": today, "stale": False, "items": stories})
        else:
            old = read_json(path, None)
            if old:
                write_json(path, dict(old, stale=old["date"] != today))
            print(f"::warning::{key}: nothing new" + (", old stories kept" if old else ""))

    follow_categories(out)

    # index of every category that has a file, and the memory of what was posted
    index = []
    for cat in categories([]):
        data = read_json(os.path.join(out, cat["key"] + ".json"), None)
        if data:
            index.append({"key": cat["key"], "label": cat["label"], "date": data["date"],
                          "stale": data["stale"], "count": len(data["items"])})
    before = read_json(os.path.join(out, "index.json"), {})
    if items or before.get("categories") != index:  # a run that changes nothing leaves the file alone
        write_json(os.path.join(out, "index.json"), {"updated": now.isoformat(timespec="seconds"), "categories": index})

    oldest = (now.date() - datetime.timedelta(days=MEMORY_DAYS)).isoformat()
    # stories that a second run of the day replaced were published too: they stay remembered
    seen = {url_key(s["url"]): s for s in memory if oldest <= s["date"] <= today}
    for key in new:
        for i in new[key]:
            seen[url_key(i["url"])] = {"date": today, "field": key, "url": i["url"], "title": i["title"],
                                       "original": i["original"]}
    write_json(os.path.join(out, "seen.json"), {"items": list(seen.values())})

    for key, keep in new.items():
        with_photo = sum("image" in s for s in read_json(os.path.join(out, key + ".json"), {"items": []})["items"])
        print(f"{key}: {len(keep)} stories, {with_photo} with photo")
    if items and today <= NEWS_JSON_UNTIL and os.path.abspath(out) == os.path.join(ROOT, "data"):
        write_news_json(out, os.path.join(ROOT, "news.json"))


if __name__ == "__main__":
    main()
