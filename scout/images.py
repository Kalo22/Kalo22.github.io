"""Find the main photo (the og:image address) of an article, for a story whose feed had none.
Only the address is saved. Nothing is downloaded or stored."""
import urllib.request
from collect import OPENER, UA, fetch, good_image, parse_page


def works(img):
    """True if the address answers with a picture. Only the headers are read."""
    try:
        req = urllib.request.Request(img, headers={"User-Agent": UA, "Accept": "image/*"})
        with OPENER.open(req, timeout=15) as r:
            return r.status == 200 and r.headers.get("Content-Type", "").lower().startswith("image/")
    except Exception:
        return False


def find(page_url):
    """The https address of the article's photo, or "". Logos and banners are refused by their file name."""
    try:
        final, body = fetch(page_url, limit=900_000, accept="text/html")
        meta = parse_page(body).meta
        img = good_image(meta.get("og:image") or meta.get("twitter:image") or meta.get("twitter:image:src"), final)
        return img if img and works(img) else ""
    except Exception:
        return ""
