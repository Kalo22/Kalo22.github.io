#!/usr/bin/env python3
"""Check the summaries and write the data files.
Usage: python3 scout/build.py [--out FOLDER] [--categories general,aviation]
Writes <out>/<category>.json, <out>/index.json and <out>/seen.json.
A category without new stories keeps its old file, marked "stale"."""
import collections, concurrent.futures, datetime, os, sys
from collect import (options, categories, read_json, write_json, read_article, blacklist, blocked,
                     url_key, similar, now_sofia)

MEMORY_DAYS = 5


def add_photo(item):
    """For a story whose feed had no photo: take the address of the article's main picture."""
    if not item["image"]:
        try:
            item["image"] = read_article(item["source"], item["url"])["image"]
        except Exception:
            pass


def main():
    args = options(__doc__).parse_args()
    cats = categories(args.categories)
    out, bad = args.out, blacklist()
    now = now_sofia()
    today = now.date().isoformat()

    new, urls, titles = {}, set(), []
    for cat in cats:
        data = read_json(os.path.join(out, "summaries", cat["key"] + ".json"), None)
        if not data or data["date"] != today:
            continue
        keep = []
        for i in data["items"]:
            if (not i["url"].startswith("https://") or blocked(i["url"], bad) or url_key(i["url"]) in urls
                    or any(similar(t, i["title"]) for t in titles) or not (i["title"] and i["summary"] and i["source"])):
                continue
            urls.add(url_key(i["url"]))
            titles.append(i["title"])
            keep.append(i)
        new[cat["key"]] = keep[:cat["max"]]

    items = [i for keep in new.values() for i in keep]
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        list(pool.map(add_photo, items))
    # one picture used by several stories is a generic banner, not a photo of the story
    pictures = collections.Counter(i["image"] for i in items)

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
                stories.append(story)
            write_json(path, {"category": key, "date": today, "stale": False, "items": stories})
        else:
            old = read_json(path, None)
            if old:
                write_json(path, dict(old, stale=True))
            print(f"::warning::{key}: nothing new" + (", old stories kept" if old else ""))

    # index of every category that has a file, and the memory of what was posted
    index = []
    for cat in categories([]):
        data = read_json(os.path.join(out, cat["key"] + ".json"), None)
        if data:
            index.append({"key": cat["key"], "label": cat["label"], "date": data["date"],
                          "stale": data["stale"], "count": len(data["items"])})
    write_json(os.path.join(out, "index.json"), {"updated": now.isoformat(timespec="seconds"), "categories": index})

    oldest = (now.date() - datetime.timedelta(days=MEMORY_DAYS)).isoformat()
    seen = {url_key(s["url"]): s for s in read_json(os.path.join(out, "seen.json"), {"items": []})["items"]
            if oldest <= s["date"] < today or (s["date"] == today and s.get("field") not in new)}
    for key in new:
        for i in new[key]:
            seen[url_key(i["url"])] = {"date": today, "field": key, "url": i["url"], "title": i["title"]}
    write_json(os.path.join(out, "seen.json"), {"items": list(seen.values())})

    for key, keep in new.items():
        with_photo = sum("image" in s for s in read_json(os.path.join(out, key + ".json"), {"items": []})["items"])
        print(f"{key}: {len(keep)} stories, {with_photo} with photo")
    if not items:
        sys.exit("no stories built")


if __name__ == "__main__":
    main()
