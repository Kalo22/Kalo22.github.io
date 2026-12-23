"""Find the main photo (the og:image address) of an article, for a story whose feed had none,
and the photo's main colour. Only the address and the colour are saved: no photo is stored."""
import colorsys, importlib.util, io, time, urllib.request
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


PICTURE_BYTES = 5_000_000
PICTURE_PIXELS = 30_000_000
PICTURE_SECONDS = 20


def can_read():
    """True if the picture library is installed."""
    return importlib.util.find_spec("PIL") is not None


def colour(img):
    """The photo's main colour as "#rrggbb", or "" (also when the picture library is not installed)."""
    try:
        from PIL import Image
        req = urllib.request.Request(img, headers={"User-Agent": UA, "Accept": "image/jpeg,image/png,image/webp"})
        data, end = b"", time.monotonic() + PICTURE_SECONDS  # the timeout below is per read, not for the whole photo
        with OPENER.open(req, timeout=15) as r:
            while len(data) <= PICTURE_BYTES:
                chunk = r.read1(65536)
                if not chunk:
                    break
                if time.monotonic() > end:
                    return ""
                data += chunk
        return "" if len(data) > PICTURE_BYTES else main_colour(Image.open(io.BytesIO(data), formats=("JPEG", "PNG", "WEBP")))
    except Exception:
        return ""


def main_colour(picture):
    """The largest of a few colour groups. A vivid colour counts for more than grey, black or white."""
    if picture.width * picture.height > PICTURE_PIXELS:
        return ""
    picture.draft("RGB", (160, 160))  # a JPEG is read at a smaller size
    small = picture.convert("RGB")
    small.thumbnail((64, 64))
    groups = small.quantize(colors=6)
    palette = groups.getpalette()

    def weight(group):
        count, n = group
        _, light, strength = colorsys.rgb_to_hls(*(v / 255 for v in palette[3 * n:3 * n + 3]))
        return count * (0.15 + strength) * (0.2 if light < 0.12 or light > 0.9 else 1)

    n = max(groups.getcolors(), key=weight)[1]
    return "#%02x%02x%02x" % tuple(palette[3 * n:3 * n + 3])
