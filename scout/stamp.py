#!/usr/bin/env python3
"""Give the service worker a new cache name for this deployment.
A new name makes every phone and browser drop the old saved copy and load the new one."""
import re, datetime
p = "sw.js"
s = open(p).read()
name = "morning-scout-" + datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d-%H%M%S")
s, n = re.subn(r'const CACHE = "[^"]*";', f'const CACHE = "{name}";', s)
assert n == 1, "CACHE line not found in sw.js"
open(p, "w").write(s)
print("cache name:", name)
