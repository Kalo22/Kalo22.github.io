#!/usr/bin/env python3
"""Check that every source in scout/sources.md can be read, the same way the morning run reads it.
Usage: python3 scout/check_sources.py"""
import concurrent.futures
from collect import sources, blacklist, blocked, read_source

hosts = blacklist()
listed = [(section, entry) for section, entries in sources().items() for entry in entries]


def look(row):
    entry = row[1]
    return ([], "blacklisted") if blocked(entry[1], hosts) else read_source(entry)[1:]


bad = 0
with concurrent.futures.ThreadPoolExecutor(10) as pool:
    for (section, entry), (items, error) in zip(listed, pool.map(look, listed)):
        dated = sum(bool(i["published"]) for i in items)
        error = error or ("" if dated else "no dated items")
        bad += bool(error)
        print(f"{section:<11} {entry[0][:34]:<34} " + (f"FAIL {error}" if error else f"OK {len(items)} items, {dated} dated"))
print(f"\n{bad} of the sources could not be read")
