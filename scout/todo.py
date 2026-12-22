#!/usr/bin/env python3
"""Print the categories that have no news from today, separated by commas. Empty means all are done.
Judged from data/index.json: a category is done if its stories are from today (Sofia time).
Usage: python3 scout/todo.py"""
import os
from collect import ROOT, categories, read_json, now_sofia

today = now_sofia().date().isoformat()
index = read_json(os.path.join(ROOT, "data", "index.json"), {"categories": []})["categories"]
done = {c["key"] for c in index if c["date"] == today and not c["stale"]}
print(",".join(c["key"] for c in categories([]) if c["key"] not in done))
