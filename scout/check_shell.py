#!/usr/bin/env python3
"""Check the service worker's SHELL list against the files in the site.
Fails if a listed file does not exist, if a .js or .css file is not listed,
or if categories.json is not listed, does not parse or repeats a key."""
import json, os, re, sys

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
match = re.search(r"const SHELL = \[(.*?)\];", open(os.path.join(root, "sw.js")).read(), re.S)
if not match:
    sys.exit("SHELL list not found in sw.js")
shell = re.findall(r'"([^"]*)"', match.group(1))

problems = [f"in SHELL but does not exist: {f}" for f in shell
            if f != "./" and not os.path.isfile(os.path.join(root, f))]
for folder, dirs, files in os.walk(root):
    # about/ is a page of its own, not part of the app: not saved in advance
    dirs[:] = [d for d in dirs if not d.startswith(".") and not (folder == root and d == "about")]
    for name in files:
        path = os.path.relpath(os.path.join(folder, name), root).replace(os.sep, "/")
        if path.endswith((".js", ".css")) and path != "sw.js" and path not in shell:
            problems.append(f"missing from SHELL: {path}")

if "categories.json" not in shell:
    problems.append("missing from SHELL: categories.json")
try:
    with open(os.path.join(root, "categories.json"), encoding="utf-8") as f:
        keys = [c["key"] for c in json.load(f)["categories"]]
    if not keys or len(keys) != len(set(keys)):
        problems.append("categories.json: no categories, or a key is repeated")
except (OSError, ValueError, KeyError, TypeError) as e:
    problems.append(f"categories.json cannot be read: {e!r}")

if problems:
    sys.exit("\n".join(problems))
print("OK:", len(shell), "entries in SHELL")
