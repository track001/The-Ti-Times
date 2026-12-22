"""Public-interest sources only, including stories retained from an earlier edition."""
import re
from urllib.parse import urlsplit

INSTITUTIONS = {
    "federalreserve.gov", "libertystreeteconomics.newyorkfed.org", "bea.gov", "bls.gov",
    "sec.gov", "consumer.ftc.gov", "consumerfinance.gov", "investor.gov", "fdic.gov",
    "nist.gov", "csrc.nist.gov", "bis.org", "ecb.europa.eu", "bankunderground.co.uk",
}
PITCH = re.compile(
    r"\b(?:sponsored|advertorial|affiliate|paid partnership|partner content|promo code|"
    r"referral (?:code|link|bonus)|pre.?order|buy (?:my|our|the) book|book review|"
    r"bestsell(?:er|ing)|masterclass|webinar|free trial|join my team|downline|"
    r"recruit (?:members|friends)|network marketing|multi.level marketing|mlm|"
    r"get.rich.quick|guaranteed (?:income|returns?|profits?)|passive income|"
    r"stock picks?|hot stocks?|stocks to buy|price target|double your money|"
    r"sign.up bonus|sponsor(?:ship)?|apply now|limited.time offer|coaching program)\b", re.I)
SUBJECT = re.compile(
    r"\b(?:inflation|prices?|cpi|gdp|income|wages?|employment|jobs report|consumer spending|"
    r"consumption|labor market|economic (?:outlook|projections|growth)|fomc|monetary|"
    r"open market committee|interest rates?|credit|budgeting|savings?|retirement|"
    r"investor (?:education|alert|bulletin)|diversification|lending|loans?|mortgages?|"
    r"debt|financial literacy|financial stability|deposits?|capital requirements?|"
    r"banking|banks?|payment\w*|settlement systems?|fraud|scams?|identity theft|"
    r"quantum|digital signatures?|cryptographic agility|tokenized money|stablecoins?)\b", re.I)


def allowed(item):
    try:
        url = urlsplit(item.get("url") or "")
        if url.scheme != "https" or url.netloc.lower().removeprefix("www.") not in INSTITUTIONS:
            return False
    except ValueError:
        return False
    text = " ".join(item.get(k) or "" for k in ("title", "summary", "subtitle", "intro"))
    return bool(SUBJECT.search(text) and not PITCH.search(text))
