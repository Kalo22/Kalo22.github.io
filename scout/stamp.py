#!/usr/bin/env python3
"""Give the service worker a new cache name for this deployment.
A new name makes every phone and browser drop the old saved copy and load the new one.
Stops with an error, without touching sw.js, if check_shell.py fails."""
import os, re, sys, datetime, subprocess
if subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "check_shell.py")]).returncode:
    sys.exit("shell check failed: sw.js not changed")
p = "sw.js"
s = open(p).read()
name = "morning-scout-" + datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d-%H%M%S")
s, n = re.subn(r'const CACHE = "[^"]*";', f'const CACHE = "{name}";', s)
assert n == 1, "CACHE line not found in sw.js"
open(p, "w").write(s)
print("cache name:", name)
