#!/usr/bin/env python3
"""Used once, for the switch from news.json to data/: fill data/ with what is in news.json now,
so the page is not empty and nothing already posted is posted again.
Run it just before the first publish. It refuses to overwrite data from a normal run.
Usage: python3 scout/seed.py"""
import os, sys
from collect import ROOT, categories, read_json, write_json, url_key, now_sofia

folder = os.path.join(ROOT, "data")
if not read_json(os.path.join(folder, "index.json"), {"seeded": True}).get("seeded"):
    sys.exit("data/ already holds news from a normal run")
items = read_json(os.path.join(ROOT, "news.json"), None)["items"]

index = []
for cat in categories([]):
    stories = [i for i in items if i["field"] == cat["key"]]
    if not stories:
        continue
    day = max(i["date"] for i in stories)
    stories = [i for i in stories if i["date"] == day][:cat["max"]]
    write_json(os.path.join(folder, cat["key"] + ".json"),
               {"category": cat["key"], "date": day, "stale": False, "items": stories})
    index.append({"key": cat["key"], "label": cat["label"], "date": day, "stale": False, "count": len(stories)})

write_json(os.path.join(folder, "index.json"),
           {"updated": now_sofia().isoformat(timespec="seconds"), "seeded": True, "categories": index})
seen = {url_key(i["url"]): {"date": i["date"], "field": i["field"], "url": i["url"], "title": i["title"]} for i in items}
write_json(os.path.join(folder, "seen.json"), {"items": list(seen.values())})
print(f"data/: {len(index)} categories, {len(seen)} stories remembered")
