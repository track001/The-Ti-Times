from article_quality import usable_summary
from ai_editorial import ai_event_key

import re
from datetime import datetime
from difflib import SequenceMatcher


STOP_WORDS = set("""
a an the and or of in on at to for from by with
as is are was were be been has have had will
can could would should its their this that
new latest report reports news says after
over more about into during
""".split())


PRIORITY = {
    "critical": 0,
    "timeSensitive": 1,
    "developing": 2,
    "informational": 3,
    "learning": 4
}


ALIASES = {
    "servers": "server",
    "domains": "domain",
    "seized": "seizure",
    "seizes": "seizure",
    "seize": "seizure",
    "disrupted": "disruption",
    "disrupts": "disruption",
    "vulnerabilities": "vulnerability",
    "attacks": "attack",
    "launched": "launch",
    "launches": "launch"
}


def normalized(text):
    text = re.sub(
        r"[^a-z0-9]+",
        " ",
        str(text).lower()
    )

    return " ".join(text.split())


def tokens(text):
    words = normalized(text).split()

    return {
        ALIASES.get(word, word)
        for word in words
        if word not in STOP_WORDS
        and len(word) >= 3
    }


def timestamp(value):
    try:
        return datetime.fromisoformat(
            value.replace("Z", "+00:00")
        ).timestamp()
    except Exception:
        return 0


def event_signature(article):
    title = normalized(article.get("title", ""))

    groups = [
        "akira",
        "lockbit",
        "clop",
        "blackcat",
        "alphv",
        "scattered spider",
        "dragonforce",
        "qilin"
    ]

    for group in groups:
        if not re.search(
            r"\b" + re.escape(group) + r"\b",
            title
        ):
            continue

        if any(term in title for term in [
            "takedown",
            "takes down",
            "disrupted",
            "disruption",
            "seize",
            "seizure",
            "dismantle"
        ]):
            return group + ":infrastructure-takedown"

    return None


def cve_ids(article):
    return set(re.findall(
        r"CVE-\d{4}-\d{4,}",
        article.get("title", "").upper()
    ))


def climbing_key(article):
    title = normalized(article.get("title", ""))
    for key, patterns in [
        ("ondra-huga-chaga", ("adam ondra", "huga chaga")),
        ("woods-sword", ("daniel woods", "sword of damocles")),
        ("herson-sang-froid", ("herson", "sang froid")),
        ("roberts-nth-degree", ("aidan roberts", "nth degree")),
        ("pilz-omen-nomen", ("jessica pilz", "omen nomen")),
    ]:
        if all(p in title for p in patterns): return key
    return None

def climbing_title(article):
    title = article.get("title", "")
    title = re.sub(r"^UKC (News|Forums)\s*[-–:]\s*", "", title, flags=re.I)
    title = re.sub(r"\s*[-–]\s*(Gripped(?: Climbing Magazine)?|UKClimbing|Vertical-Life \| Climbing|Climbing Magazine)$", "", title, flags=re.I)
    return normalized(title)

def same_topic(first, second):
    if first.get("url") == second.get("url"):
        return True

    if first.get("category") != second.get("category"):
        return False

    first_date = timestamp(first.get("published", ""))
    second_date = timestamp(second.get("published", ""))

    if not first_date or not second_date:
        return False

    if first.get('category') == 'Climbing' and abs(first_date-second_date) <= 14*86400:
        a,b=climbing_title(first),climbing_title(second)
        if a and a==b: return True
        key=climbing_key(first)
        if key and key==climbing_key(second): return True

    if first.get("category")=="AI & Emerging Technology" and abs(first_date-second_date)<=7*86400:
        key=ai_event_key(first)
        if key and key==ai_event_key(second):return True

    # Avoid grouping unrelated developments weeks apart.
    if abs(first_date - second_date) > 48 * 3600:
        return False

    first_title = normalized(first.get("title", ""))
    second_title = normalized(second.get("title", ""))

    if first.get("category") == "Entertainment":
        def avengers_audience(t):
            return ("avengers" in t or "marvel" in t) and bool(re.search(r"\b(kids|children|younger audiences)\b",t)) and bool(re.search(r"\b(russo|director|interview|criticism)\b",t))
        if avengers_audience(first_title) and avengers_audience(second_title):
            return True
        def film_award(t):
            return "you can see everything" in t and ("toronto film critics" in t or "tfca" in t) and bool(re.search(r"award|best picture|best film", t))
        if film_award(first_title) and film_award(second_title):
            return True

    if first_title == second_title:
        return True

    first_event = event_signature(first)
    second_event = event_signature(second)

    if first_event and first_event == second_event:
        return True

    first_cves = cve_ids(first)
    second_cves = cve_ids(second)

    if first_cves and second_cves:
        if not first_cves.intersection(second_cves):
            return False

    a = tokens(first_title)
    b = tokens(second_title)

    if not a or not b:
        return False

    shared = len(a & b)
    union = len(a | b)

    jaccard = shared / union
    containment = shared / min(len(a), len(b))

    similarity = SequenceMatcher(
        None,
        first_title,
        second_title
    ).ratio()

    if similarity >= 0.86:
        return True

    if shared >= 4 and jaccard >= 0.55:
        return True

    if shared >= 5 and containment >= 0.85:
        return True

    return False


def source_snapshot(article):
    return {
        "title": article.get("title", ""),
        "url": article.get("url", ""),
        "source": article.get("source", ""),
        **({"feedSource": article["feedSource"]} if article.get("feedSource") else {}),
        **({"publisherUrl": article["publisherUrl"]} if article.get("publisherUrl") else {}),
        "summary": article.get("summary", ""),
        "category": article.get("category", ""),
        "published": article.get("published", ""),
        "priority": article.get(
            "priority",
            "informational"
        )
    }


def expand_stories(items):
    expanded = []

    for item in items:
        expanded.append(source_snapshot(item))

        for source in item.get("sources", []):
            expanded.append({
                **source_snapshot(item),
                **source
            })

    return expanded


def cluster_articles(items):
    unique = {}

    for item in expand_stories(items):
        url = item.get("url")

        if url:
            if url not in unique or usable_summary(item) or not usable_summary(unique[url]):
                unique[url] = item

    ordered = sorted(
        unique.values(),
        key=lambda item: timestamp(
            item.get("published", "")
        ),
        reverse=True
    )

    groups = []

    for item in ordered:
        matched = None

        for group in groups:
            if same_topic(item, group[0]):
                matched = group
                break

        if matched is None:
            groups.append([item])
        else:
            matched.append(item)

    stories = []

    for group in groups:
        # Prefer a publisher's own link over
        # a Google News discovery redirect.
        representative = max(
            group,
            key=lambda item: (
                usable_summary(item),
                "forums" not in item.get("title","").lower(),
                "news.google.com" not in item["url"],
                # Prefer the most recent substantive coverage for this incident.
                timestamp(item.get("published", "")) if ai_event_key(item) else 0,
                len(item.get("summary", "")),
                timestamp(item.get("published", ""))
            )
        )

        story = dict(representative)

        story["priority"] = min(
            (
                item.get("priority", "informational")
                for item in group
            ),
            key=lambda value: PRIORITY.get(value, 3)
        )


        story["sources"] = [
            source_snapshot(item)
            for item in group
        ]

        story["sourceCount"] = len(group)

        stories.append(story)

    print(
        f"Topic clustering: {len(ordered)} articles "
        f"-> {len(stories)} stories"
    )

    return stories


if __name__ == "__main__":
    samples = [
        {
            "title": "International law enforcement maneuver takes down Akira ransomware gang",
            "url": "https://example.com/a",
            "category": "Cyber & Tech",
            "published": "2026-12-14T17:09:00+00:00"
        },
        {
            "title": "Police Seize Over 300 Servers and Domains in Akira Ransomware Takedown",
            "url": "https://example.com/b",
            "category": "Cyber & Tech",
            "published": "2026-12-14T16:52:00+00:00"
        },
        {
            "title": "Akira ransomware disrupted in global takedown of 300 servers",
            "url": "https://example.com/c",
            "category": "Cyber & Tech",
            "published": "2026-12-14T16:36:00+00:00"
        },
        {
            "title": "NVIDIA announces new graphics architecture",
            "url": "https://example.com/d",
            "category": "Cyber & Tech",
            "published": "2026-12-14T16:30:00+00:00"
        }
    ]

    result = cluster_articles(samples)

    assert len(result) == 2
    assert result[0]["sourceCount"] == 3

    print("Story clustering self-test passed.")
