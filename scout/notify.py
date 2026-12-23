#!/usr/bin/env python3
"""Send the morning notification to the registered devices.
Usage: python3 scout/notify.py [--now | --test]
Needs the libraries in scout/push-requirements.txt and, in the environment, VAPID_PRIVATE_KEY and
PUSH_SUBSCRIPTIONS, PUSH_SUBSCRIPTIONS_2, _3 and _4 (one device each).
A normal run sends nothing on weekends and never fails.
By hand: --now sends the news text and --test a test text, on any day, and both fail if anything fails.
The log of the run is public: nothing secret is printed, and no error texts, which can hold an address."""
import base64, json, logging, os, re, sys, time

SLOTS = ("PUSH_SUBSCRIPTIONS", "PUSH_SUBSCRIPTIONS_2", "PUSH_SUBSCRIPTIONS_3", "PUSH_SUBSCRIPTIONS_4")
# who sends: the push services want a way to reach the site, and this is not an email address
CONTACT = "https://kalo22.github.io"
TTL = 8 * 3600  # a device that is off gets it within this time, or not at all
TIMEOUT = 15
PAUSE = 5  # before the second try
PUSH_JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "js", "push.js")


def public_key(private):
    """The public key that belongs to this private key, written the way js/push.js holds it."""
    from py_vapid import Vapid
    from cryptography.hazmat.primitives import serialization
    point = Vapid.from_string(private).public_key.public_bytes(
        serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
    return base64.urlsafe_b64encode(point).decode().rstrip("=")


def send(number, code, message, private):
    """Send to one device and print one line about it. Returns False if it failed."""
    import requests
    from pywebpush import webpush, WebPushException
    for attempt in (1, 2):
        status, again = "error", False
        try:
            # the library writes into the claims, so each device gets its own
            response = webpush(json.loads(code), data=message, vapid_private_key=private,
                               vapid_claims={"sub": CONTACT}, ttl=TTL, timeout=TIMEOUT)
            print(f"device {number}: sent, {response.status_code}")
            return True
        except requests.exceptions.Timeout:
            status, again = "timeout", True
        except WebPushException as e:
            if e.response is not None:
                status, again = e.response.status_code, e.response.status_code >= 500
        except Exception:
            pass  # a damaged code or no connection
        if not (again and attempt == 1):
            break
        time.sleep(PAUSE)
    print(f"device {number}: failed, {status}")
    if status in (404, 410):
        print(f"::warning::device {number} is gone: delete the secret {SLOTS[number - 1]}")
    return False


def run(mode):
    """Returns False if something that should have been sent was not."""
    from collect import now_sofia
    now = now_sofia()
    if now.weekday() >= 5 and not mode:
        print("Weekend: no notification")
        return True
    devices = [(n, os.environ[name].strip()) for n, name in enumerate(SLOTS, 1) if os.environ.get(name, "").strip()]
    if not devices:
        print("No devices are registered")
        return False
    private = os.environ.get("VAPID_PRIVATE_KEY", "").strip()
    with open(PUSH_JS, encoding="utf-8") as f:
        published = re.search(r'const PUBLIC_KEY = "([^"]*)";', f.read()).group(1)
    if not private or not published or public_key(private) != published:
        print("::warning::the secret VAPID_PRIVATE_KEY is missing or does not match the public key in js/push.js")
        return False
    body = ("This is a test. Notifications work on this device." if mode == "--test"
            else f"Your news for {now:%A} {now.day} {now:%B} is ready.")
    fields = {"title": "Morning Scout", "body": body, "date": now.date().isoformat()}
    if mode:  # sent by hand: its own tag, so that it does not silently replace the morning one
        fields["tag"] = f"by-hand-{now:%H%M%S}"
    message = json.dumps(fields)
    return all([send(n, code, message, private) for n, code in devices])


def main():
    mode = next((a for a in sys.argv[1:] if a in ("--now", "--test")), "")
    logging.disable(logging.CRITICAL)  # the libraries' own messages could show an address
    try:
        ok = run(mode)
    except Exception as e:
        print(f"::warning::no notification sent ({type(e).__name__})")
        ok = False
    sys.exit(1 if mode and not ok else 0)


if __name__ == "__main__":
    main()
