import re

TOPIC = re.compile(
    r"ravi\s*dass?|raidas|raidass|"
    r"रविदास|रैदास|ਰਵਿਦਾਸ|ਰਵਿਦਾਸੁ",
    re.I
)

MUSIC = re.compile(
    r"\b(shabad|shabd|bhajan|kirtan|"
    r"keertan|song|songs|music|amritwani|"
    r"amritvani|gurbani|hymn)\b|"
    r"शबद|शब्द|भजन|कीर्तन|अमृतवाणी|"
    r"गुरबाणी|गुरुवाणी|गीत|"
    r"ਸ਼ਬਦ|ਸ਼ਬਦ|ਸਬਦ|ਕੀਰਤਨ|ਭਜਨ|"
    r"ਗੁਰਬਾਣੀ|ਬਾਣੀ|ਗੀਤ",
    re.I
)

VIDEO = re.compile(
    r"\b(katha|pravachan|speech|"
    r"documentary|jayanti|history|"
    r"satsang|procession|biography)\b|"
    r"कथा|प्रवचन|जयंती|इतिहास|"
    r"जीवनी|सत्संग|शोभायात्रा|"
    r"ਕਥਾ|ਪ੍ਰਵਚਨ|ਇਤਿਹਾਸ|"
    r"ਜਯੰਤੀ|ਜਨਮ ਦਿਹਾੜਾ",
    re.I
)

UNWANTED = re.compile(
    r"\b(prank|roast|gaming|trailer|"
    r"reaction|controversy|fight|"
    r"politics|election|remix|"
    r"meme|comedy|dj)\b|"
    r"विवाद|राजनीति|चुनाव|"
    r"ਲੜਾਈ|ਵਿਵਾਦ",
    re.I
)

def classify(item):
    title = str(item.get("title", ""))

    if not TOPIC.search(title):
        return None

    if UNWANTED.search(title):
        return None

    music = bool(MUSIC.search(title))
    video = bool(VIDEO.search(title))

    # Ambiguous content is excluded.
    if music and video:
        return None

    if music:
        return "music"

    if video and str(
        item.get("category", "")
    ) != "10":
        return "videos"

    return None

def valid_photo(item):
    title = str(item.get("title", ""))
    license_name = str(item.get("license", ""))
    url = str(item.get("thumbnail", ""))

    return (
        bool(TOPIC.search(title))
        and not UNWANTED.search(title)
        and url.startswith(
            "https://upload.wikimedia.org/"
        )
        and (
            license_name.startswith("CC BY")
            or license_name in [
                "CC0", "Public domain"
            ]
        )
    )
