import os
import json
import re
import html
import urllib.request
import urllib.parse
from pathlib import Path
from datetime import datetime, timezone

KEY = os.environ["YOUTUBE_API_KEY"]
DATA = Path("data")
DATA.mkdir(exist_ok=True)

BASE = "https://www.googleapis.com/youtube/v3/"

TOPIC = re.compile(
    r"ravi\s*das+|ravi\s*dass|raidas|raidass|"
    r"रविदास|रैदास|ਰਵਿਦਾਸ|ਰਵਿਦਾਸੁ|ਰਵਿਦਾਸ ਜੀ",
    re.I
)

def fetch(url, params):
    request = urllib.request.Request(
        url + "?" + urllib.parse.urlencode(params),
        headers={
            "User-Agent": "GuruRavidasBani/3.0 (GitHub: vijaybadhen-coder/Jagat-Pita)"
        }
    )
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            return json.load(response)
    except Exception as exc:
        raise RuntimeError(
            "Source request failed: " + type(exc).__name__
        ) from None

def yt(endpoint, **params):
    params["key"] = KEY
    return fetch(BASE + endpoint, params)

def clean(value):
    return html.unescape(
        re.sub(r"<[^>]*>", "", str(value or ""))
    )

def read_json(path, default):
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))

blocked = set(read_json(
    DATA / "blocked.json", []
))

def search(queries, channel=None):
    found = set()

    for query in queries:
        params = {
            "part": "snippet",
            "q": query,
            "type": "video",
            "maxResults": 50,
            "order": "date",
            "safeSearch": "strict",
            "videoEmbeddable": "true",
            "videoSyndicated": "true"
        }

        if channel:
            params["channelId"] = channel

        result = yt("search", **params)

        for item in result.get("items", []):
            vid = item.get("id", {}).get("videoId", "")
            snippet = item.get("snippet", {})

            text = (
                snippet.get("title", "") + " " +
                snippet.get("description", "")
            )

            if TOPIC.search(text) and re.fullmatch(
                r"[A-Za-z0-9_-]{11}", vid
            ):
                found.add(vid)

    return found

def get_channel():
    result = yt(
        "channels",
        part="id",
        forHandle="@officialvijaybadhen"
    )

    items = result.get("items", [])
    return items[0]["id"] if items else None

def duration(value):
    match = re.fullmatch(
        r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?",
        value or ""
    )

    if not match:
        return ""

    h, m, s = [int(x or 0) for x in match.groups()]

    return (
        f"{h}:{m:02}:{s:02}" if h
        else f"{m}:{s:02}"
    )

def details(ids):
    output = []
    ids = sorted(ids)

    for start in range(0, len(ids), 50):
        result = yt(
            "videos",
            part="snippet,contentDetails,statistics,status",
            id=",".join(ids[start:start+50])
        )

        for video in result.get("items", []):
            vid = video["id"]
            snippet = video["snippet"]
            status = video.get("status", {})
            stats = video.get("statistics", {})

            if vid in blocked:
                continue

            if status.get("privacyStatus") != "public":
                continue

            if not status.get("embeddable"):
                continue

            if video.get("contentDetails", {}).get(
                "contentRating", {}
            ).get("ytRating") == "ytAgeRestricted":
                continue

            thumbs = snippet.get("thumbnails", {})

            thumbnail = (
                thumbs.get("high")
                or thumbs.get("medium")
                or thumbs.get("default")
                or {}
            ).get("url", "")

            output.append({
                "id": vid,
                "title": clean(snippet["title"]),
                "channel": clean(snippet["channelTitle"]),
                "channelId": snippet["channelId"],
                "thumbnail": thumbnail,
                "published": snippet["publishedAt"],
                "views": int(stats.get("viewCount", 0)),
                "likes": int(stats.get("likeCount", 0)),
                "duration": duration(
                    video.get("contentDetails", {}).get(
                        "duration", ""
                    )
                ),
                "category": snippet.get("categoryId", ""),
                "url": "https://www.youtube.com/watch?v=" + vid,
                "source": "YouTube"
            })

    return output

def photos():
    found = {}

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
                "gsrlimit": 50,
                "prop": "imageinfo",
                "iiprop": "url|extmetadata|mime|timestamp",
                "iiurlwidth": 800,
                "format": "json"
            }
        )

        pages = result.get("query", {}).get("pages", {})

        for page in pages.values():
            info = page.get("imageinfo", [{}])[0]
            meta = info.get("extmetadata", {})

            license_name = clean(
                meta.get("LicenseShortName", {}).get("value")
            )

            title = page["title"].replace("File:", "")

            if not TOPIC.search(title):
                continue

            if not info.get("mime", "").startswith("image/"):
                continue

            if not (
                license_name.startswith("CC BY")
                or license_name in ["CC0", "Public domain"]
            ):
                continue

            if not info.get("thumburl"):
                continue

            pid = str(page["pageid"])

            if pid in blocked:
                continue

            found[pid] = {
                "id": pid,
                "title": clean(title),
                "thumbnail": info["thumburl"],
                "url": info["descriptionurl"],
                "published": info.get("timestamp", ""),
                "artist": clean(
                    meta.get("Artist", {}).get("value")
                ),
                "license": license_name,
                "licenseUrl": meta.get(
                    "LicenseUrl", {}
                ).get("value", ""),
                "source": "Wikimedia Commons"
            }

    return list(found.values())

def save(name, items):
    items = sorted(
        items,
        key=lambda item: item.get("published", ""),
        reverse=True
    )

    path = DATA / (name + ".json")
    temp = path.with_suffix(".tmp")

    temp.write_text(
        json.dumps({
            "updated": datetime.now(timezone.utc).isoformat(),
            "items": items
        }, ensure_ascii=False, indent=2),
        encoding="utf-8"
    )

    temp.replace(path)
    print(name, len(items), "items")

music_ids = search([
    "Guru Ravidas Ji Shabad",
    "Guru Ravidass Bhajan",
    "Guru Ravidas Amritwani",
    "गुरु रविदास जी भजन",
    "ਗੁਰੂ ਰਵਿਦਾਸ ਜੀ ਸ਼ਬਦ"
])

video_ids = search([
    "Guru Ravidas Ji Katha",
    "Guru Ravidas Jayanti",
    "Guru Ravidass Ji Kirtan",
    "गुरु रविदास जी कथा"
])

channel = get_channel()

if channel:
    video_ids.update(search(["Ravidas"], channel))
    video_ids.update(search(["ਰਵਿਦਾਸ"], channel))

# Revalidate previous YouTube results.
# Removed/private videos will disappear.

for name, target in [
    ("music", music_ids),
    ("videos", video_ids)
]:
    old = read_json(
        DATA / (name + ".json"), {}
    )

    for item in old.get("items", [])[:500]:
        vid = str(item.get("id", ""))

        if re.fullmatch(r"[A-Za-z0-9_-]{11}", vid):
            target.add(vid)


from content_filter import classify, valid_photo

all_videos = details(music_ids | video_ids)

music = []
videos = []
seen = set()

for item in all_videos:
    vid = item.get("id")

    if not vid or vid in seen:
        continue

    kind = classify(item)

    if kind == "music":
        music.append(item)
        seen.add(vid)

    elif kind == "videos":
        videos.append(item)
        seen.add(vid)

gallery = [
    item for item in photos()
    if valid_photo(item)
]

music.sort(
    key=lambda x: x.get("published", ""),
    reverse=True
)

videos.sort(
    key=lambda x: x.get("published", ""),
    reverse=True
)

save("music", music[:500])
save("videos", videos[:500])
save("photos", gallery)

print("STRICT MULTIMEDIA SYNC COMPLETE")
