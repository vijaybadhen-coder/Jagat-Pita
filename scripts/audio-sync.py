import json
import re
import urllib.request
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

config = json.loads(
    (DATA / "audio-sources.json").read_text()
)

categories = {
    "Bani", "Gurbani", "Shabad",
    "Kirtan", "Shalok", "Katha", "Bhajan"
}

audio_ext = re.compile(
    r"\.(mp3|m4a|ogg|wav|aac|flac|opus)$",
    re.I
)

blocked = (
    "youtube.com", "youtu.be",
    "googlevideo.com", "youtube-nocookie.com"
)

library = {}

def add(item):
    if not isinstance(item, dict):
        return

    title = str(item.get("title", "")).strip()
    url = str(item.get("url", "")).strip()
    category = str(item.get("category", "")).strip()
    permission = str(item.get("permission", "")).strip()

    if not title or category not in categories:
        return

    if permission not in {
        "authorized", "public-domain", "open-license"
    }:
        return

    if item.get("guruRavidas") is not True:
        return

    parsed = urlparse(url)
    host = parsed.hostname or ""

    if parsed.scheme != "https" or not host:
        return

    if any(host == b or host.endswith("." + b)
           for b in blocked):
        return

    if not audio_ext.search(parsed.path):
        return

    library[url] = {
        "title": title,
        "url": url,
        "category": category,
        "artist": str(item.get("artist", "")),
        "tags": str(item.get("tags", "")),
        "source": str(item.get("source", "")),
        "permission": permission,
        "guruRavidas": True
    }

for item in config.get("tracks", []):
    add(item)

for feed in config.get("feeds", []):
    if not isinstance(feed, dict):
        continue

    if feed.get("authorized") is not True:
        continue

    url = feed.get("url", "")

    if not url.startswith("https://"):
        continue

    try:
        request = urllib.request.Request(
            url,
            headers={"User-Agent": "GRB-Audio-Library/1.0"}
        )

        with urllib.request.urlopen(
            request, timeout=25
        ) as response:
            raw = response.read(5000001)

        if len(raw) > 5000000:
            raise ValueError("Feed too large")

        items = json.loads(raw)

        if isinstance(items, dict):
            items = items.get("tracks", [])

        for item in items:
            add(item)

    except Exception as exc:
        raise SystemExit(
            f"Feed failed; existing library preserved: {exc}"
        )

output = sorted(
    library.values(),
    key=lambda x: (
        x["category"], x["title"].casefold()
    )
)

path = DATA / "audio-library.json"
path.write_text(
    json.dumps(output, ensure_ascii=False, indent=2)+"\n"
)

print(f"Authorized Guru Ravidas Audio: {len(output)}")
