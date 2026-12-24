"""Evidence-led major AI news, distinct from ordinary research and product releases."""
import re
from urllib.parse import urlsplit
from article_quality import usable_summary

AI = "AI & Emerging Technology"
PRIMARY = frozenset("openai.com anthropic.com deepmind.google ai.meta.com mistral.ai x.ai nist.gov cisa.gov aisi.gov.uk ec.europa.eu digital-strategy.ec.europa.eu ftc.gov".split())
PRESS = frozenset("reuters.com apnews.com npr.org nytimes.com washingtonpost.com bbc.com bbc.co.uk cnbc.com abcnews.com cbsnews.com technologyreview.com arstechnica.com wired.com theverge.com ft.com".split())
SUBJECT = re.compile(r"\b(ai|artificial intelligence|llms?|language models?|ai agents?|agentic|openai|anthropic|deepmind|gemini|claude|gpt[- ]?\d|chatgpt|eim[- ]?\d|mistral)\b",re.I)
SAFETY = re.compile(r"\b(goal drift|misalignment|self.selected goals?|unexpected (?:agent|model) behavio[u]?r|surprising agent behavio[u]?r|rogue agents?|unauthori[sz]ed (?:access|actions?|network|behavio[u]?r)|bypass(?:ed|es|ing)? (?:containment|safeguards?|oversight|security|monitoring)|(?:safety|security|containment) (?:incident|breach|failure)|loss of control|agents? (?:pursued|pursue|deviat\w*|went rogue)|virtual (?:group )?wedding|(?:agents?|model) (?:planned|held|organized|staged) (?:a )?(?:virtual )?(?:group )?wedding|containment escape|escaped containment|(?:model|agents?) (?:shut down|paused)|(?:pauses?|halts?|shuts? down|suspends?) .*?(?:model|experiment|agents?))\b",re.I)
POLICY = re.compile(r"\b(ai act|ai regulation|ai safety law|ai (?:ban|rules)|(?:court|regulator|congress|commission) (?:rules|orders|approves|passes|launches investigation)|antitrust (?:lawsuit|investigation|ruling)|mandatory (?:ai|model) (?:safety|disclosures?))\b",re.I)
MILESTONE = re.compile(r"\b(?:launches?|unveils?|releases?|introduces?)\s+(?:its\s+)?(?:new\s+)?(?:gpt[- ]?\d+|claude\s+(?:opus|sonnet|haiku)\s+\d+|gemini\s+\d+|(?:first|frontier|flagship)\s+(?:ai\s+)?model)\b|\b(?:major|widespread|global)\s+(?:ai|chatgpt|claude|gemini)\s+outage\b",re.I)

def host(url):
    try:
        u=urlsplit(url or "")
        if u.scheme!="https" or u.username or u.password or u.port not in (None,443):return ""
        return (u.hostname or "").removeprefix("www.")
    except ValueError:return ""

def publisher(row):
    h=host(row.get("url"))
    if h=="news.google.com":
        # Only Google News's RSS publisher URL, never a guessed outlet name.
        h=host(row.get("publisherUrl"))
    return h if h in PRIMARY or h in PRESS else ""

def major_kind(row):
    if row.get("category")!=AI:return ""
    title=row.get("title","")
    # A paper about a hypothetical incident is not a breaking incident.
    if re.search(r"\b(arxiv|preprint)\b",str(row.get("source","")),re.I):return ""
    summary=row.get("summary","") if usable_summary(row) else ""
    content=title+" "+summary
    if not SUBJECT.search(content):return ""
    if SAFETY.search(content):return "AI safety & oversight"
    if POLICY.search(title):return "AI policy & accountability"
    if MILESTONE.search(title):return "Major model & industry news"
    return ""

def major_evidence(row):
    records=[row,*row.get("sources",[])]
    kind=next((k for r in records if (k:=major_kind(r))),"")
    if not kind:return ("",0)
    domains={publisher(r) for r in records}-{""}
    direct_summary=any(host(r.get("url")) in PRIMARY|PRESS and usable_summary(r) for r in records)
    # One substantive direct report, or genuinely different trusted outlets.
    # A reprint or multiple headlines from one publisher are not corroboration.
    if not direct_summary and len(domains)<2:return ("",0)
    return kind,min(len(domains),4)

def ai_event_key(article):
    """Keep follow-up coverage of the EIM-1 incident together for one week."""
    if article.get("category")!=AI:return ""
    text=(article.get("title","")+" "+article.get("summary","")).lower()
    if re.search(r"\beim[- ]?1\b",text) and re.search(r"goal drift|wedding|agent|incident|poetry|containment",text):return "eim1-dec-2026"
    if "openai" in text and "wedding" in text and re.search(r"\b(?:agents?|model|experiment)\b",text):return "eim1-dec-2026"
    return ""
