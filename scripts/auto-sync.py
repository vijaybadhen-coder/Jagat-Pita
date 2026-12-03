import os
import json
import re
import urllib.request
import urllib.parse
from pathlib import Path
from datetime import datetime, timezone

KEY = os.environ["YOUTUBE_API_KEY"]
DATA = Path("data")
DATA.mkdir(exist_ok=True)

def fetch(url, params):
    request = urllib.request.Request(
        url + "?" + urllib.parse.urlencode(params),
        headers={
            "User-Agent": "GuruRavidasBani/2.0 (GitHub: vijaybadhen-coder/Jagat-Pita)"
        }
    )
    with urllib.request.urlopen(request, timeout=45) as response:
        return json.load(response)

def save(name, items):
    path = DATA / (name + ".json")
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps({
        "updated": datetime.now(timezone.utc).isoformat(),
        "items": items
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    temp.replace(path)
    print(name, len(items), "items saved")

def youtube(queries):
    items = {}

    for query in queries:
        result = fetch(
            "https://www.googleapis.com/youtube/v3/search",
            {
                "part": "snippet",
                "q": query,
                "type": "video",
                "maxResults": 50,
                "order": "date",
                "safeSearch": "strict",
                "videoEmbeddable": "true",
                "videoSyndicated": "true",
                "key": KEY
            }
        )

        for item in result.get("items", []):
            vid = item["id"]["videoId"]
            if not re.fullmatch(r"[A-Za-z0-9_-]{11}", vid):
                continue
            s = item["snippet"]

            items[vid] = {
                "id": vid,
                "title": s["title"],
                "channel": s["channelTitle"],
                "thumbnail": s["thumbnails"]["medium"]["url"],
                "url": "https://www.youtube.com/watch?v=" + vid,
                "embed": "https://www.youtube-nocookie.com/embed/" + vid,
                "published": s["publishedAt"],
                "source": "YouTube"
            }

    return sorted(
        items.values(),
        key=lambda x: x["published"],
        reverse=True
    )

def photos():
    items = {}

    for query in [
        "Guru Ravidas",
        "Sant Ravidas",
        "Guru Ravidass"
    ]:
        result = fetch(
            "https://commons.wikimedia.org/w/api.php",
            {
                "action": "query",
                "generator": "search",
                "gsrsearch": query,
                "gsrnamespace": 6,
                "gsrlimit": 30,
                "prop": "imageinfo",
                "iiprop": "url|extmetadata|mime",
                "iiurlwidth": 640,
                "format": "json"
            }
        )

        pages = result.get("query", {}).get("pages", {})

        for page in pages.values():
            info = page.get("imageinfo", [{}])[0]
            meta = info.get("extmetadata", {})
            license_name = meta.get("LicenseShortName", {}).get("value", "")
            artist = meta.get("Artist", {}).get("value", "")
            mime = info.get("mime", "")

            if not mime.startswith("image/"):
                continue

            if not (
                license_name.startswith("CC BY")
                or license_name in ["CC0", "Public domain"]
            ):
                continue

            if not info.get("thumburl"):
                continue

            pid = str(page["pageid"])

            items[pid] = {
                "id": pid,
                "title": page["title"].replace("File:", ""),
                "thumbnail": info["thumburl"],
                "url": info["descriptionurl"],
                "license": license_name,
                "licenseUrl": meta.get("LicenseUrl", {}).get("value", ""),
                "artist": re.sub(r"<[^>]+>", "", artist),
                "source": "Wikimedia Commons"
            }

    return list(items.values())

music = youtube([
    "Guru Ravidas Ji Shabad",
    "Guru Ravidass Bhajan",
    "Guru Ravidas Amritwani",
    "गुरु रविदास जी भजन",
    "ਗੁਰੂ ਰਵਿਦਾਸ ਜੀ ਸ਼ਬਦ"
])

videos = youtube([
    "Guru Ravidas Ji Katha",
    "Guru Ravidass Ji Kirtan",
    "Guru Ravidas Jayanti",
    "गुरु रविदास जी कथा"
])

music_ids = {item["id"] for item in music}
videos = [v for v in videos if v["id"] not in music_ids]

save("music", music)
save("videos", videos)
save("photos", photos())

print("AUTO SYNC COMPLETE")
