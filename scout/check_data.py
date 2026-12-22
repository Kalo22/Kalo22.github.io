#!/usr/bin/env python3
"""Check the data files before they are published. Stops with an error if a rule is broken,
or if no category at all has news from today. Usage: python3 scout/check_data.py"""
import os, subprocess, sys
from collect import ROOT, categories, read_json, now_sofia


def git(*args):
    return subprocess.run(["git", "-C", ROOT, *args], capture_output=True, text=True, check=True).stdout.splitlines()


def check(ok, problem):
    if not ok:
        sys.exit("::error::" + problem)


def check_story(i, today):
    check(i.get("title") and i.get("summary") and i.get("source"), f"a story has an empty part: {i}")
    check(i["date"] <= today, f"date in the future: {i['url']}")
    check(i["url"].startswith("https://"), f"not https: {i['url']}")
    check("image" not in i or i["image"].startswith("https://"), f"photo not https: {i.get('image')}")


def main():
    today = now_sofia().date().isoformat()

    # everything that differs from main, committed or not
    base = git("merge-base", "origin/main", "HEAD")[0]
    changed = sorted(set(git("diff", "--name-only", "--no-renames", base)
                         + git("ls-files", "--others", "--exclude-standard")))
    print("changed files:", " ".join(changed) or "none")
    wrong = [f for f in changed if not (f.startswith("data/") or f in ("news.json", "sw.js"))]
    check(not wrong, f"only data/, news.json and sw.js may change, not: {' '.join(wrong)}")

    maximum = {c["key"]: c["max"] for c in categories([])}
    folder = os.path.join(ROOT, "data")
    files = set(os.listdir(folder))
    extra = files - {k + ".json" for k in maximum} - {"index.json", "seen.json"}
    check(not extra, f"unexpected file in data/: {extra}")

    index = read_json(os.path.join(folder, "index.json"), None)["categories"]
    check({c["key"] + ".json" for c in index} == files - {"index.json", "seen.json"},
          "index.json does not match the files in data/")
    for entry in index:
        key = entry["key"]
        data = read_json(os.path.join(folder, key + ".json"), None)
        check(data["category"] == key and data["date"] == entry["date"] <= today, f"{key}: wrong category or date")
        check(len(data["items"]) == entry["count"] <= maximum[key], f"{key}: too many stories or wrong count")
        for i in data["items"]:
            check(i["field"] == key, f"{key}: story of another category")
            check_story(i, today)
    for i in read_json(os.path.join(folder, "seen.json"), None)["items"]:
        check(i["url"].startswith("https://") and i["date"] <= today, f"seen.json: bad entry {i}")
    for i in read_json(os.path.join(ROOT, "news.json"), {"items": []})["items"]:
        check_story(i, today)

    fresh = [c for c in index if c["date"] == today and not c["stale"] and c["count"]]
    check(fresh, "no category has news from today")
    print(f"OK: {len(fresh)} of {len(maximum)} categories have news from today, {sum(c['count'] for c in fresh)} stories")


if __name__ == "__main__":
    main()
