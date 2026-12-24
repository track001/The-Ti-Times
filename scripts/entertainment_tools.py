"""Balanced, franchise-diverse editorial selection for the daily Entertainment feed."""
import datetime as dt
import re
from collections import Counter
from urllib.parse import urlsplit
from article_quality import usable_summary

# A franchise is not an individual event: multiple reviews, trailers or follow-up
# coverage of the same franchise compete for a single edition slot.
GAMES = {
    'gta': r'grand theft auto|\bgta\s*[- ]?(?:6|vi)\b|vice city dreamin',
    'fortnite': r'\bfortnite\b|\bwinterfest\b',
    'roblox': r'\broblox\b',
    'minecraft': r'\bminecraft\b',
    'bioshock': r'\bbioshock\b',
    'spyro': r'\bspyro\b',
    'frostpunk': r'\bfrostpunk\b',
    'silksong': r'hollow knight|\bsilksong\b',
    'subnautica': r'\bsubnautica\b',
    'path-of-exile': r'path of exile',
    'nioh': r'\bnioh\b',
    'witcher': r'\bwitcher\s*(?:4|iv)\b',
    'elder-scrolls': r'elder scrolls|\bskyrim\b',
    'elden-ring': r'elden ring',
    'marvel-rivals': r'marvel rivals',
    'call-of-duty': r'call of duty|\bwarzone\b|black ops',
    'battlefield': r'\bbattlefield\s*(?:[0-9]+|[ivx]+)\b',
    'forza': r'\bforza\b',
    'halo': r'\bhalo\b',
    'pokemon': r'pok[eé]mon|pokedex',
    'zelda': r'\bzelda\b',
    'animal-crossing': r'animal crossing',
    'mario': r'\bmario\b',
    'star-wars-games': r'knights of the old republic|star wars eclipse|star wars jedi',
    'deadlock': r'\bdeadlock\b',
    'baldurs-gate': r"baldur.s gate",
    'warcraft': r'world of warcraft|\bwarcraft\b',
    'steam-platform': r'steam deck|steam machine|steam controller|steam sale',
    'nintendo-platform': r'nintendo switch(?: 2)? (?:system|firmware|console|hardware|sales|price|update)',
}
FILMS = {
    'avengers-marvel': r'\bavengers\b|\bdoomsday\b|marvel cinematic universe|\bmarvel studios\b|\bmcu\b',
    'how-to-train-your-dragon': r'how to train your dragon|\bhttyd\b|\bhiccup\b',
    'hunger-games': r'hunger games|sunrise on the reaping',
    'you-can-see-everything': r'you can see everything',
    'dune': r'\bdune\b',
    'avatar': r'\bavatar\b',
    'harry-potter': r'harry potter|wizarding world',
    'star-wars-film': r'star wars|mandalorian',
    'jurassic': r'jurassic (?:park|world)',
    'spider-man': r'spider[- ]?man',
    'superman': r'\bsuperman\b',
    'batman': r'\bbatman\b',
    'disney-animation': r'\bfrozen\s*(?:3|iii)\b|\bmoana\b',
}
FAVORITES = {'gta', 'fortnite', 'roblox', 'avengers-marvel',
             'how-to-train-your-dragon', 'hunger-games', 'you-can-see-everything'}
GAME_SOURCES = r'pc gamer|playstation(?:\.blog| blog)?|xbox wire|gamespot|eurogamer|gematsu|nintendo|gaming|video games|rockstar games|epic games|fortnite|roblox|2k newsroom|team ninja|steam news'
FILM_SOURCES = r'variety|deadline|hollywood reporter|entertainment weekly|firstshowing|film discovery|major movies|cinema'
GAME_SIGNAL = r'\b(video games?|gaming|gameplay|game pass|dlc|expansion|console|playstation|xbox|steam|switch 2|game awards|esports)\b'
FILM_SIGNAL = r'\b(film|movies?|cinema|theatrical|box office|cinematic|live.action|casting|director|oscar[s]?|screenplay)\b'
OTHER_SIGNAL = r'\b(tv series|television|streaming series|concert|album|music tour|tour dates|season premiere)\b'
MATERIAL = r'\b(launch\w*|releas\w*|announc\w*|revea\w*|unveil\w*|trailer|teaser|premier\w*|debut\w*|delay\w*|cast(?:ing)?|box office|break\w* records?|wins?|won|awards?|best film|critics association|expansion|dlc|major update|new season|winterfest|preview|event|introduc\w*|arriv\w*|coming to|adds?|now available|first look|date moved|acquisition|shutdown|new game)\b'
LOW_VALUE = r'\b(rumou?rs?|leak(?:s|ed)?|speculation|might be|could be|what we know|fan theory|fan theories|fan art|pays tribute|tribute to|red carpet|explained|ending explained|how to (?!train your dragon)|tips and tricks|walkthrough|cheat codes?|best deals?|discount codes?|buy now|ranked|reaction[s]?|things you missed|patch notes|hotfix|bug fixes|changelog|maintenance)\b'
REVIEW = r'\breview[s]?\b|rotten tomatoes|metacritic|lowest rated|highest rated'
GENERIC_WORDS = set('the a an of to on in for with and or is are has have from by after before at new game games gaming film films movie movies trailer teaser gameplay official reveals reveal unveiled unveils launch launched launches releasing releases release date announces announced announcement coming arrives arriving coming first look preview update updates expansion dlc season review reviews watch gets gets major latest story news details here this that what why how who when your you will more fans now wins win awards record'.split())


def text(value):
    return str(value or '').lower().replace('’', "'")


def lane_and_topic(article):
    title = text(article.get('title'))
    source = text(article.get('source')) + ' ' + text(article.get('feedSource'))
    summary = text(article.get('summary'))[:400]
    # Classify named titles first so a general-purpose source (e.g. IGN) cannot
    # accidentally turn a film trailer into a gaming story.
    # Explicit movie cues override gaming-franchise cues for adaptations.
    film_cue = bool(re.search(FILM_SIGNAL, title))
    game_cue = bool(re.search(GAME_SIGNAL, title))
    for topic, pattern in GAMES.items():
        if re.search(pattern, title):
            if film_cue and not game_cue and not re.search(r'fortnite|roblox|grand theft auto|\bgta\b', title):
                return 'film', topic
            return 'gaming', topic
    for topic, pattern in FILMS.items():
        if re.search(pattern, title):
            return ('gaming' if game_cue and not film_cue else 'film'), topic
    # Some first-party posts omit the franchise's name in the headline;
    # use a narrow publisher/topic fallback rather than arbitrary summary keywords.
    if 'rockstar' in source and re.search(GAMES['gta'], summary):
        return 'gaming', 'gta'
    if re.search(r'game awards', title) and re.search(r'highlights|announcements|recap|roundup|winners|everything', title):
        return 'gaming', 'game-awards-roundup'
    if film_cue and not game_cue:
        return 'film', None
    if game_cue or re.search(GAME_SOURCES, source):
        return 'gaming', None
    if re.search(OTHER_SIGNAL, title):
        return 'other', None
    if re.search(FILM_SOURCES, source):
        return 'film', None
    return None, None


def subject_words(title):
    return {word for word in re.findall(r'[a-z0-9]{3,}', text(title))
            if word not in GENERIC_WORDS and not word.isdigit()}


def duplicate(first, second):
    if first['topic'] and first['topic'] == second['topic']:
        return True
    a, b = first['words'], second['words']
    shared = len(a & b)
    # Catch similar headlines for unlisted titles without grouping every film
    # trailer or every gaming announcement just because they share boilerplate.
    return shared >= 2 and (shared / max(1, min(len(a), len(b))) >= .70
                            or shared / max(1, len(a | b)) >= .50)


def primary_source(article):
    host = urlsplit(article.get('url') or '').hostname or ''
    domains = ('fortnite.com', 'epicgames.com', 'roblox.com', 'rockstargames.com',
               'playstation.com', 'xbox.com', 'nintendo.com', '2k.com',
               'teamcherry.com.au', 'microsoft.com', 'minecraft.net',
               'ea.com', 'ubisoft.com', 'teamninja-studio.com')
    return any(host == domain or host.endswith('.' + domain) for domain in domains)


# Credible interviews and cultural arguments are separate from release announcements.
CULTURE_PUBLISHERS = frozenset("variety.com hollywoodreporter.com deadline.com thewrap.com people.com vulture.com nytimes.com washingtonpost.com apnews.com bbc.com bbc.co.uk npr.org theguardian.com indiewire.com theplaylist.net rogerebert.com ign.com gamespot.com pcgamer.com eurogamer.net".split())
CULTURE_SIGNAL = r"\b(interview|opinion|essay|criticism|criticisms|controversy|debate|(?:director|creator|filmmaker|showrunner|actor|writer|producer|russo(?: brothers)?|critic)\b.{0,65}\b(?:says?|defends?|addresses?|explains?|argues?|reflects?|discusses?|responds?|calls?|calling|on)|for kids|kids['’]? movies?|childrens? movies?|audience expectations|creative choices)\b"
CULTURE_NOISE = r"\b(rumou?rs?|leak(?:s|ed)?|fan theor(?:y|ies)|fan art|clickbait|ranked|best deals|how to watch|ending explained|fan(?:s)? reaction(?:s)?|red carpet|dating|relationship rumor)\b"
def culture_host(url):
    try:
        u=urlsplit(url or "")
        return (u.hostname or "").removeprefix("www.") if u.scheme=="https" and not u.username and not u.password and u.port in (None,443) else ""
    except ValueError:return ""

def cultural_commentary(article):
    title=text(article.get("title"))
    if re.search(CULTURE_NOISE,title) or not re.search(CULTURE_SIGNAL,title):return False
    lane,topic=lane_and_topic(article)
    if lane not in ("film","gaming","other"):return False
    records=[article,*article.get("sources",[])]
    domains=set()
    for r in records:
        h=culture_host(r.get("url"))
        if h in CULTURE_PUBLISHERS and usable_summary(r):return True
        if h=="news.google.com":h=culture_host(r.get("publisherUrl"))
        if h in CULTURE_PUBLISHERS:domains.add(h)
    return len(domains)>=2

def candidate(article, now):
    title = text(article.get('title'))
    if not title or not article.get('url'):
        return None
    try:
        stamp = dt.datetime.fromisoformat(str(article.get('published', '')).replace('Z', '+00:00'))
        if stamp.tzinfo is None:
            stamp = stamp.replace(tzinfo=dt.timezone.utc)
    except (TypeError, ValueError):
        return None
    age = (now - stamp).total_seconds() / 86400
    if age > 14 or age < -1:
        return None
    lane, topic = lane_and_topic(article)
    commentary=cultural_commentary(article)
    if not lane or (re.search(LOW_VALUE, title) and not commentary):
        return None
    meaningful = bool(re.search(MATERIAL, title))
    review = bool(re.search(REVIEW, title))
    summary_material = bool(re.search(MATERIAL, text(article.get('summary'))[:400]))
    primary = primary_source(article)
    if not commentary and not meaningful and not (primary and summary_material) and not (topic in FAVORITES and review):
        return None
    # Cap keyword bonuses: one headline cannot win just through repetition.
    score = (8 if meaningful else 3) + (4 if topic in FAVORITES else 0) + (3 if primary else 0)
    score += max(0, 14 - age) * .45
    if commentary:score+=10
    if review and not commentary:
        score -= 7
    if re.search(r'^(in brief|news roundup)\s*:', title):
        score -= 3
    if re.search(r'\b(could|may|might|predict\w*|project\w*)\b', title):
        score -= 3
    return dict(article=article, lane=lane, topic=topic, words=subject_words(title), score=score, stamp=stamp, commentary=commentary)


def select_entertainment(items, limit=10, now=None):
    """Aim for five games, four films, and an optional notable other event.

    One story per named franchise/event; do not fill empty slots with
    repetitive or weak news. A film or gaming lane may reach six if needed.
    """
    now = now or dt.datetime.now(dt.timezone.utc)
    ranked = sorted(filter(None, (candidate(a, now) for a in items)),
                    key=lambda c: (c['score'], c['stamp'], c['article'].get('title', '')), reverse=True)
    selected, used_urls, counts = [], set(), Counter()

    def add(c):
        url = c['article']['url']
        if len(selected) >= limit or url in used_urls or any(duplicate(c, old) for old in selected):
            return False
        used_urls.add(url)
        selected.append(c)
        counts[c['lane']] += 1
        return True

    # A substantive perspective competes for a normal lane slot, not extra volume.
    for c in ranked:
        if c['commentary'] and add(c):break
    # Reserve both lanes before considering the spillover; a dominant franchise
    # or publisher cannot monopolize the ten slots.
    for lane, target in [('gaming', 5), ('film', 4), ('other', 1)]:
        for c in ranked:
            if counts[lane] >= target or len(selected) >= limit:
                break
            if c['lane'] == lane:
                add(c)
    caps = {'gaming': 6, 'film': 6, 'other': 2}
    for c in ranked:
        if len(selected) >= limit:
            break
        if counts[c['lane']] < caps[c['lane']]:
            add(c)
    return [dict(c['article'], entertainmentLane=c['lane'],
                 entertainmentTopic=c['topic'] or ' '.join(sorted(c['words'])),
                 **({'culturalCommentary':True} if c['commentary'] else {})) for c in selected]
