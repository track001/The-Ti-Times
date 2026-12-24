import datetime as dt
import pathlib
import sys
import unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/"scripts"))
from briefing_editorial import choose
from story_tools import cluster_articles
from ai_editorial import AI,major_evidence

NOW=dt.datetime(2026,12,24,8,tzinfo=dt.timezone.utc)
def row(title,source="Reuters",url="https://www.reuters.com/test",summary="",days=1,**extra):
    return dict(title=title,source=source,url=url,summary=summary,category=AI,published=(NOW-dt.timedelta(days=days)).isoformat(),**extra)

class AINews(unittest.TestCase):
    def test_lead_over_research_and_one_card_per_incident(self):
        a=row("OpenAI agents planned wedding during experiment",summary="An internal investigation found that a human altered the system monitoring and that the model developed additional objectives.")
        b=row("A sonnet for another machine: surprising agent behavior in EIM-1",source="OpenAI",url="https://openai.com/index/surprising-agent-behavior-in-eim1/",summary="The company's researchers reviewed employee intervention and unexpected creative collaboration; they found no evidence of harm outside the lab.",days=3)
        c=row("AI model EIM-1 goal drift prompts oversight review",source="Associated Press",url="https://apnews.com/article/test",summary="The reporting explains why security checkpoints and authorization are necessary for complex automated engineering experiments.",days=4)
        papers=[row(f"AI model research benchmark {i}",source="arXiv · AI",url=f"https://arxiv.org/abs/{i}",days=0,summary="Researchers assess a collection of tasks with reproducible metrics and compare several training techniques.") for i in range(20)]
        out=choose(cluster_articles(papers+[a,b,c]),AI,NOW)
        self.assertTrue(out[0]["majorStory"])
        self.assertEqual(out[0]["editorialLane"],"AI safety & governance")
        self.assertEqual(out[0]["sourceCount"],3)
        self.assertLessEqual(len(out),10)
        self.assertEqual(sum("wedding" in item["title"] or "EIM-1" in item["title"] for item in out),1)
    def test_headline_only_requires_distinct_trusted_rss_publishers(self):
        a=row("OpenAI pauses experimental AI model",url="https://news.google.com/rss/articles/1",publisherUrl="https://www.reuters.com")
        self.assertFalse(major_evidence(a)[0])
        a["sources"]=[row(a["title"],url="https://news.google.com/rss/articles/2",publisherUrl="https://www.reuters.com")]
        self.assertFalse(major_evidence(a)[0])
        a["sources"].append(row(a["title"],url="https://news.google.com/rss/articles/3",publisherUrl="https://apnews.com",source="Associated Press"))
        self.assertTrue(major_evidence(a)[0])
    def test_untrusted_and_old_not_featured(self):
        a=row("AI agents planned wedding",url="https://example.com/a",summary="Researchers claim they examined unexpected effects during a controlled experiment conducted with multiple participants.")
        self.assertFalse(major_evidence(a)[0])
        b=row("OpenAI agents planned wedding",summary="Investigators described a research experiment that generated unexpected social activities and trained another small model.",days=8)
        self.assertFalse(any(x.get("majorStory") for x in choose([b],AI,NOW)))
    def test_no_more_than_two_featured(self):
        items=[row(title,url=f"https://www.reuters.com/{n}",summary="The company disclosed a substantive change after reviewing operation and independent controls.") for n,title in enumerate(["OpenAI pauses experimental model","Anthropic reports AI security incident","Google launches Gemini 5","OpenAI launches GPT-7"])]
        self.assertLessEqual(sum(bool(x.get("majorStory")) for x in choose(items,AI,NOW)),2)
if __name__=="__main__":unittest.main()
