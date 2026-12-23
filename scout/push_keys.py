#!/usr/bin/env python3
"""Create the key pair for notifications. Run by hand, once. Usage: python3 scout/push_keys.py [--replace]
The private key goes straight into the GitHub secret VAPID_PRIVATE_KEY: it is never shown or saved to a file.
The public key is written into js/push.js. A new key disconnects every device, so a second run needs --replace.
Needs openssl and a signed-in gh."""
import base64, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = "Kalo22/Kalo22.github.io"
LINE = re.compile(r'const PUBLIC_KEY = "([^"]*)";')


def b64(data):
    return base64.urlsafe_b64encode(data).decode().rstrip("=")


def new_pair():
    """(private, public). openssl writes the pair to a pipe, not to a file."""
    der = subprocess.run(["openssl", "ecparam", "-name", "prime256v1", "-genkey", "-noout", "-outform", "DER"],
                         capture_output=True, check=True).stdout
    # the fixed layout of such a key: a header, the 32 private bytes, then the 65 public bytes at the end
    if len(der) != 121 or der[:7] != bytes.fromhex("30770201010420") or der[-65] != 4:
        sys.exit("openssl returned a key in an unexpected form: nothing changed")
    return b64(der[7:39]), b64(der[-65:])


def main():
    if sys.argv[1:] not in ([], ["--replace"]):
        sys.exit("Usage: python3 scout/push_keys.py [--replace]")
    path = os.path.join(ROOT, "js", "push.js")
    with open(path, encoding="utf-8") as f:
        script = f.read()
    old = LINE.search(script)
    if not old:
        sys.exit("PUBLIC_KEY line not found in js/push.js: nothing changed")
    if old.group(1) and not sys.argv[1:]:
        sys.exit("A key already exists. A new one disconnects every device. To do that: python3 scout/push_keys.py --replace")
    try:
        private, public = new_pair()
        # on standard input, so the key is not visible in the list of running programs
        subprocess.run(["gh", "secret", "set", "VAPID_PRIVATE_KEY", "--repo", REPO],
                       input=private.encode(), check=True)
    except FileNotFoundError as e:
        sys.exit(f"{e.filename} is not installed: nothing changed")
    except subprocess.CalledProcessError as e:
        sys.exit(f"{e.cmd[0]} failed: js/push.js not changed. For gh, check that you are signed in: gh auth login")
    with open(path, "w", encoding="utf-8") as f:
        f.write(LINE.sub(f'const PUBLIC_KEY = "{public}";', script, count=1))
    print("Public key:", public)
    print("The private key is saved on GitHub and the public key in js/push.js. Now ask for the release.")


if __name__ == "__main__":
    main()
