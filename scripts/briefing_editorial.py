"""Topic-balanced editorial selection. A finite budget is a ceiling, not a quota."""
import datetime as dt
import re
from collections import Counter
from urllib.parse import urlsplit
from article_quality import usable_summary, trusted_url
from defense_briefing import select_defense
from entertainment_tools import select_entertainment, cultural_commentary
from story_tools import tokens, cve_ids
from ai_editorial import major_evidence

LIMITS = {"Cyber & Tech":24,"Climbing":24,"DoD · Space & Cyber":10,"AI & Emerging Technology":10,"Space & Aviation":10,"Finance":10,"Entertainment":10}
NOISE = re.compile(r"\b(climbing jobs weekly|job boards?|job listings?|job postings?|now hiring|is hiring|apply now|help wanted|climb insider|sponsored|advertorial|discount|coupon|best deals|best gloves|buy now|pre.order|product review|gift guide|patch notes|hotfix|changelog|minor update|maintenance update|driver update|on this day in space|calorie diet|extreme diet|termination of enforcement action|enforcement actions? with|former employee|photo gallery|rumou?rs?|conference registration|webinar registration|platinum status|preferred supplier|suppliers say|launch(?:es|ed)? .* live updates)\b",re.I)
SETTING = re.compile(r"\b(routesett\w*|route setting|hold shaping|climbing holds|climbing macros|climbing volumes|hold brands|flathold|secret holds|kilter grips|crux forged|teknik handholds|setting team|setting clinic)\b",re.I)
LANES = {
 "Cyber & Tech": [
   ("Vulnerabilities", r"\b(cve[- ]\d|exploits?|exploited|vulnerabilit\w*|zero.day|security advisories|security advisory|authentication bypass|remote code execution|security flaw)\b",8),
   ("Threat intelligence", r"\b(ransomware|malware|phishing|breach|cyberattack|cyber attack|botnet|threat (?:intelligence|actor|campaign)|espionage|intrusion|data theft|data leak|hacker[s]?|takedown|supply.chain attack|wiper)\b",6),
   ("Security engineering", r"\b(cryptograph\w*|encryption|cryptanalysis|pki|digital signature|authentication|identity|privilege|reverse engineering|network security|zero trust|post.quantum|security research|security framework|privacy framework|security standard|nist|cisa|secure coding|hardening|penetration test\w*)\b",5),
   ("Computing & systems", r"\b(semiconductor[s]?|chip[s]?|gpu[s]?|cpu[s]?|processors?|hardware|software engineering|compiler[s]?|linux|kernel|networking|distributed systems|operating systems|open.source|cloud computing|data center[s]?|computer science|memory|architecture|systems engineering|quantum computing|nvidia|amd|intel|tsmc|asml)\b",5),
 ],
 "Climbing": [
   ("Elite ascents", r"\b(v(?:1[0-9]|20)|5\.1[345][a-d]?|[89][abc]\+?|first ascent|hardest (?:move|climb|boulder)|world record|send of|flashed|climbs? (?:new|the|a|in)|climbs? .*trad|ondra|keirsch|kiersch|herson|schubert|will bosi|daniel woods|jessica pilz|díaz.rullo)\b",9),
   ("Competitions", r"\b(world cup|championship[s]?|olympic[s]?|la28|qualifier[s]?|finals|usa climbing|climbing competition|competition climbing|world climbing|ifsc|paraclimbing|ice climbing cup)\b",5),
   ("Routesetting", SETTING.pattern + r"|\b(hold design|climbing hold|setting mentorship|setter[s]?|board climbing|tension board|kilter board|moonboard|artline)\b",5),
   ("Access & local", r"\b(front range|colorado springs|longmont|south platte|boulder county|climbing access|access fund|stewardship|conservation|access closure|climbing area|gym access)\b",3),
   ("Coaching & culture", r"\b(climbing coach\w*|climbing training|first.time climber[s]?|training for climbing|climbing technique|climbing research|climbing community|climbing safety|climbing gym|climbing gyms|climbing (?:culture|history)|climber[s]?|boulder\w*)\b",2),
 ],
 "AI & Emerging Technology": [
   ("Research & evaluations", r"\b(benchmark[s]?|evaluation[s]?|inference|reasoning|architecture|neural|machine learning|multimodal|language model|llm[s]?|diffusion|model[s]?|agent[s]?|agentic|deep learning|research|training)\b",5),
   ("AI safety & governance", r"\b(ai safety|prompt injection|ai security|ai governance|ai regulation|ai risk|human oversight|red.team|model security|ai vulnerability|ai platform|exploited|reliability|privacy|goal drift|misalignment|agent behavior|agent behaviour|containment|safety cases?|virtual (?:group )?wedding)\b",3),
   ("Industry & tools", r"\b(openai|anthropic|claude|gemini|gpt|deepmind|hugging face|ai|artificial intelligence|open.weight|open.source|copilot|compute|robotics|accelerator[s]?)\b",2),
 ],
 "Space & Aviation": [
   ("Missions & launches", r"\b(launch\w*|mission[s]?|spacecraft|rocket[s]?|starship|artemis|spacex|nasa|space station|orbital|mars|moon|satellite[s]?|space telescope|astronaut[s]?)\b",5),
   ("Aviation & safety", r"\b(faa|airspace|airworthiness|aviation|aircraft|airport operations|airline safety|flight safety|air traffic|aerospace|ntsb|boeing|airbus|flight test)\b",3),
   ("Space systems", r"\b(space systems|satellite communications|space debris|propulsion|thruster[s]?|space policy|space industry|space force|space weather|ground station|space infrastructure)\b",2),
 ],
 "Finance": [
   ("Inflation & rates", r"\b(federal reserve|fomc|monetary policy|interest rates?|rate (?:cut|hike|decision)|inflation|consumer price[s]?|cpi|producer price[s]?|pce|price index|policy rate|mortgage rate[s]?)\b",4),
   ("Economy & employment", r"\b(gdp|gross domestic product|personal income|consumer spending|personal consumption|employment|unemployment|payroll[s]?|jobs report|job openings|labor market|real earnings|wages|productivity|economic growth|economic outlook|balance of payments|trade deficit|retail sales)\b",3),
   ("Financial literacy & markets", r"\b(financial literacy|investing fundamentals|index funds?|retirement|consumer credit|credit card[s]?|savings|budgeting|investor alert|financial education|market outlook|corporate profits|earnings report|stock market|s&p 500|nasdaq)\b",3),
 ]
}
COMPILED = {category:[(name,re.compile(pat,re.I),target) for name,pat,target in lanes] for category,lanes in LANES.items()}
URGENT = re.compile(r"\b(actively exploited|zero.day|ransomware|critical vulnerability|emergency|first ascent|world record|registration deadline|rate decision|security directive)\b",re.I)
DIRECT_EXTRA = frozenset("therecord.media krebsonsecurity.com arstechnica.com ieee.org spectrum.ieee.org nvidia.com blogs.nvidia.com security.googleblog.com microsoft.com usaclimbing.org worldclimbing.com accessfund.org spacenews.com bls.gov bea.gov apps.bea.gov investor.gov consumerfinance.gov sec.gov".split())
STOP = {"vulnerability","exploit","exploited","critical","attack","attacks","hackers","warns","flaw","flaws","security","climbing","climb","new"}
PRODUCTS = re.compile(r"\b(barracuda(?: esg| email security gateway)?|fortiweb|vmware vcenter|sonicwall sma 1000|servicenow ai platform|pingam|acronis backup|mitel micollab)\b",re.I)
VULN = re.compile(r"\b(exploit\w*|flaw[s]?|vulnerabilit\w*|bypass|zero.day|cve)\b",re.I)
def stamp(item):
    try:
        d=dt.datetime.fromisoformat(str(item.get("published","")).replace("Z","+00:00"))
        return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)
    except (TypeError,ValueError): return None

def direct(item):
    if trusted_url(item.get("url","")): return True
    try:
        url=urlsplit(item.get("url","")); host=url.hostname or ""
        return url.scheme=="https" and not url.username and not url.password and url.port in (None,443) and any(host==x or host=="www."+x for x in DIRECT_EXTRA)
    except ValueError: return False

def evidence(item):
    return usable_summary(item) or item.get("priority") in ("critical","timeSensitive") or (direct(item) and len(str(item.get("title","")).strip())>=24)

def lane_for(category,title,summary):
    # Match title first. More specific routesetting, policy, and systems lanes
    # take precedence over generic category language.
    lanes=COMPILED.get(category,[])
    if category=="Climbing":
        lanes=[lanes[2],lanes[3],lanes[0],lanes[1],lanes[4]]
    elif category=="Space & Aviation":
        lanes=[lanes[1],lanes[2],lanes[0]]
    elif category=="AI & Emerging Technology":
        lanes=[lanes[1],lanes[0],lanes[2]]
    for name,pattern,_ in lanes:
        if pattern.search(title):return name,True
    # A genuine publisher excerpt may provide context missing in a headline.
    for name,pattern,_ in lanes:
        if pattern.search(summary):return name,False
    return None,False

def duplicate(item,old):
    if item.get("url")==old.get("url"):return True
    a,b=item.get("title",""),old.get("title","")
    aa,bb=tokens(a)-STOP,tokens(b)-STOP
    if aa and bb and len(aa & bb)>=3 and len(aa & bb)/max(1,len(aa | bb))>=.64:return True
    ca,cb=cve_ids(item),cve_ids(old)
    if ca and cb and ca & cb:return True
    # Avoid merging separate vulnerability IDs on the same product.
    if ca and cb and not ca & cb:return False
    if item.get("category")=="Space & Aviation":
        flight=re.compile(r"\b(?:starship|spacex).*?\bflight\s*(\d+)\b",re.I)
        fa,fb=flight.search(a),flight.search(b)
        if fa and fb and fa.group(1)==fb.group(1):return True
        # Prelaunch stacking/fueling headlines are updates on the same mission.
        prelaunch=re.compile(r"\b(fuels up|stacks|prepares|ahead of|launching|live updates)\b",re.I)
        if "starship" in a.lower() and "starship" in b.lower() and prelaunch.search(a) and prelaunch.search(b):
            da,db=stamp(item),stamp(old)
            if da and db and abs((da-db).total_seconds())<=3*86400:return True
    if item.get("category")=="Cyber & Tech" and VULN.search(a) and VULN.search(b):
        pa,pb=PRODUCTS.search(a),PRODUCTS.search(b)
        da,db=stamp(item),stamp(old)
        if pa and pb and (pa.group(1).lower()==pb.group(1).lower() or (pa.group(1).lower().startswith('barracuda') and pb.group(1).lower().startswith('barracuda'))) and da and db and abs((da-db).total_seconds())<=7*86400:return True
    return False

def choose(items,category,now,limit=None):
    limit=LIMITS[category] if limit is None else limit
    admitted=[]
    for a in items:
        title=str(a.get("title",""))
        date=stamp(a)
        major,corroboration=major_evidence(a) if category=="AI & Emerging Technology" else ("",0)
        if not date or not title or not a.get("url") or NOISE.search(title) or not (evidence(a) or major or (category=='Entertainment' and cultural_commentary(a))):continue
        age=(now-date).total_seconds()/86400
        window=90 if category=="Climbing" and SETTING.search(title) else 30 if category in ("Finance","Climbing","DoD · Space & Cyber") else 21
        if category=="Entertainment":window=14
        if not -1<=age<=window:continue
        if category in ("DoD · Space & Cyber","Entertainment"):
            admitted.append(a);continue
        summary=a.get("summary","") if usable_summary(a) else ""
        lane,title_match=lane_for(category,title,summary)
        if major:
            lane="AI safety & governance" if major!="Major model & industry news" else "Industry & tools"
            title_match=True
        if not lane or (not title_match and not summary):continue
        # Generic gym-opening and industry promotions are not useful by
        # themselves; include meaningful access, education, or setting context.
        if category=="Climbing" and lane=="Coaching & culture" and re.search(r"\b(opening|opens?|rebrand|business analyst|market analysis|pizza|platinum status|podcast)\b",title,re.I) and not re.search(r"\b(coaching|training|safety|access|routesetting|first.time)\b",title,re.I):continue
        if category=="Finance" and re.search(r"\b(enforcement|individual employee|bank application|approval of application|bank merger|cease and desist|sec charges|sec settles)\b",title,re.I):continue
        if category=="Climbing" and re.search(r"\b(my journey|climber.s guide|mountaineer survives)\b",title,re.I):continue
        if category=="AI & Emerging Technology" and not major and not re.search(r"\b(ai|artificial intelligence|llm|language model|gpt|agentic|agent[s]?|machine learning|inference|qwen\w*|deep learning|neural|model[s]?|openai|anthropic|gemini|claude|multimodal)\b",title,re.I):continue
        research="arxiv" in str(a.get("source","")).lower()
        score=(6 if title_match else 2)+(3 if summary else 0)+(2 if direct(a) else 0)+(4 if URGENT.search(title) else 0)+(1 if age<=7 else 0)
        # Major coverage stays eligible for seven days, then returns to ordinary ranking.
        if major and age<=7:
            score+=18+corroboration*2+(4 if major=="AI safety & oversight" else 0)
            a={**a,"majorStory":True,"majorKind":major}
        else:
            a={k:v for k,v in a.items() if k not in ("majorStory","majorKind")}
        admitted.append((score,date,lane,research,a))
    if category=="DoD · Space & Cyber":return select_defense(admitted,now,limit=limit)
    if category=="Entertainment":return select_entertainment(admitted,limit=limit,now=now)
    ranked=sorted(admitted,key=lambda r:(r[0],r[1]),reverse=True)
    selected=[]; counts=Counter(); sources=Counter(); papers=0
    targets={name:target for name,_,target in COMPILED[category]}
    def add(r,spill=False,featured=False):
        nonlocal papers
        _,_,lane,research,a=r
        source=str(a.get("source","")).lower()
        if len(selected)>=limit or any(duplicate(a,b) for b in selected):return False
        if research and papers>=3:return False
        if sources[source]>= (9 if category in ("Cyber & Tech","Climbing") else 5):return False
        if counts[lane]>=targets[lane]+(3 if spill else 0):return False
        if not featured:a={k:v for k,v in a.items() if k not in ("majorStory","majorKind")}
        selected.append({**a,"editorialLane":lane})
        counts[lane]+=1;sources[source]+=1;papers+=int(research)
        return True
    # Reserve up to two headline slots, not additional cards; then balance the rest.
    if category=="AI & Emerging Technology":
        for r in [r for r in ranked if r[4].get("majorStory")][:2]:add(r,featured=True)
    # Reserve a variety of topics before admitting qualified overflow.
    for lane in targets:
        for r in ranked:
            if counts[lane]>=targets[lane] or len(selected)>=limit:break
            if r[2]==lane:add(r)
    for r in ranked:
        if len(selected)>=limit:break
        add(r,spill=True)
    return selected
