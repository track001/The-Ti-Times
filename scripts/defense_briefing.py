"""Rank meaningful defense cyber stories, with a dated 30-day fallback."""
import re
import datetime as dt
CYBER = re.compile(r'\b(cyber\w*|cmmc|rmf|stigs?|zero[ -]trust|disa|defensive cyber|mission assurance|information assurance|network defense|post[ -]quantum|cloud breach|critical vulnerabilit\w*)\b', re.I)
DEFENSE = re.compile(r'\b(space force|usspacecom|space command|space systems command|missile defense|satellite control|ground system|contract award|military space|defense acquisition|mission readiness|operational capability)\b', re.I)
NOISE = re.compile(r'\b(\[image\s+\d|photo gallery|visits?|ceremony|commissions?|graduation|promotion|change of command|retirement|award ceremony|opinion|podcast|webinar|event details|sponsored|press release)\b', re.I)
def theme(title):
    if re.search(r'\bcmmc\b', title, re.I): return 'cmmc'
    if re.search(r'cloud one|air force cloud breach', title, re.I): return 'cloud-one'
    if re.search(r'pentagon.*cyber.*strategy|cyber strategy.*pentagon', title, re.I): return 'strategy'
    return ''
def select_defense(items, now, limit=8):
    ranked = []
    for item in items:
        title = item.get('title', '')
        try:
            stamp = dt.datetime.fromisoformat(item.get('published', '').replace('Z', '+00:00'))
            if stamp.tzinfo is None: stamp = stamp.replace(tzinfo=dt.timezone.utc)
            age = (now - stamp).total_seconds() / 86400
        except (TypeError, ValueError, AttributeError):
            continue
        cyber = bool(CYBER.search(title))
        if not -1 <= age <= 30 or NOISE.search(title) or not (cyber or DEFENSE.search(title)):
            continue
        words = set(re.findall(r'[a-z0-9]{3,}', title.lower())) - {'the','and','for','with','over','from','after','about'}
        ranked.append((not cyber, age > 14, age, theme(title), words, item))
    selected = []
    for row in sorted(ranked, key=lambda x: x[:3]):
        _, _, _, subject, words, item = row
        if any(item.get('url') == old[5].get('url') or (subject and subject == old[3]) or len(words & old[4])/max(1,len(words | old[4])) >= .55 for old in selected):
            continue
        selected.append(row)
        if len(selected) >= limit: break
    return [row[5] for row in selected]
