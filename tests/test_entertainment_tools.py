import datetime as dt
import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from entertainment_tools import select_entertainment, lane_and_topic
from story_tools import cluster_articles

NOW = dt.datetime(2026, 12, 17, 19, tzinfo=dt.timezone.utc)

def story(title, idx, source='IGN', days=0, url=None, summary='', feed_source=None):
    result = dict(title=title, url=url or f'https://example.com/{idx}',
                  category='Entertainment', published=(NOW-dt.timedelta(days=days)).isoformat(),
                  source=source, summary=summary, priority='informational')
    if feed_source: result['feedSource'] = feed_source
    return result

class EntertainmentTests(unittest.TestCase):
    def test_flood_cannot_displace_gaming(self):
        flood = [story(f'Avengers Doomsday review: Marvel movie release {i}', i, 'Variety') for i in range(20)]
        games = [
            story('Fortnite Winterfest 2026 begins', 30, 'Fortnite'),
            story('Roblox reveals its first player preview', 31, 'Roblox'),
            story('GTA VI announces new game update', 32, 'PC Gamer'),
            story('BioShock remake announced', 33),
            story('Spyro gets a gameplay trailer and launch date', 34),
            story('Minecraft expansion revealed', 35),
            story('Fortnite launches new season', 36),
        ]
        films = [
            story('How to Train Your Dragon 2 release date moved up', 40, 'Entertainment Weekly'),
            story('Live action HTTYD sequel official trailer', 41, 'IGN'),
            story('Hunger Games film wins box office weekend', 42, 'AP'),
            story('Critics Association picks You Can See Everything as Best Film', 43, 'THR'),
            story('Dune Part Three premieres', 44, 'Variety'),
        ]
        picks = select_entertainment(flood + films + games, now=NOW)
        self.assertEqual(len(picks), 10)
        topics = [p['entertainmentTopic'] for p in picks]
        # Separate gaming and film representation, not a flood of reviews.
        self.assertGreaterEqual(sum(p['entertainmentLane']=='gaming' for p in picks),5)
        self.assertGreaterEqual(sum(p['entertainmentLane']=='film' for p in picks),4)
        for topic in ('avengers-marvel','fortnite','how-to-train-your-dragon'):
            self.assertLessEqual(topics.count(topic),1)
        self.assertEqual(len(topics),len(set(topics)))

    def test_prefer_meaningful_and_primary(self):
        rows = [
            story('Fortnite Winterfest arrives today', 1, 'Epic Games',
                  url='https://www.fortnite.com/news/winterfest'),
            story('Fortnite Winterfest rumor could be huge', 2, 'Blog'),
            story('Fortnite patch notes update', 3, 'Blog'),
            story('Fortnite announces trailer', 4, 'IGN'),
        ]
        picks = select_entertainment(rows, now=NOW)
        self.assertEqual(len(picks),1)
        self.assertEqual(picks[0]['source'],'Epic Games')

    def test_direct_gaming_titles_without_game_keyword(self):
        rows = [story('Aetherfall officially unveils expansion', 1, 'PC Gamer'),
                story('Great Castle comes to stores on its launch day', 2, 'Publisher', feed_source='Gaming official studio announcements')]
        self.assertEqual([x['entertainmentLane'] for x in select_entertainment(rows, now=NOW)],['gaming','gaming'])
        self.assertEqual(lane_and_topic(story('How to Train Your Dragon 2 film trailer',3,'IGN')),('film','how-to-train-your-dragon'))

    def test_unlisted_topic_duplicate(self):
        rows = [story('Celestial Harbor launches expansion', 1, 'PC Gamer'),
                story('Official Celestial Harbor trailer revealed', 2, 'PC Gamer'),
                story('Outer Frontier launches teaser', 3, 'PC Gamer')]
        self.assertEqual(len(select_entertainment(rows, now=NOW)),2)

    def test_caps_and_freshness(self):
        films = [story(f'Film {name} release date announced', i, 'Variety') for i,name in enumerate(
            ['Archer','Bluebell','Canyon','Daylight','Echo','Firelight','Glacier','Harbour','Island','Juniper'])]
        self.assertEqual(len(select_entertainment(films, now=NOW)),6)
        self.assertEqual(select_entertainment([story('GTA VI launch',0,days=15)],now=NOW),[])
        self.assertEqual(select_entertainment([story('Fortnite minor update patch notes',1)],now=NOW),[])

    def test_feed_source_survives_clustering(self):
        row = story('Starbound Realm release date announced',1,'Publisher',feed_source='Gaming official announcements')
        clustered=cluster_articles([row])
        self.assertEqual(clustered[0]['feedSource'],'Gaming official announcements')
        self.assertEqual(select_entertainment(clustered,now=NOW)[0]['entertainmentLane'],'gaming')

    def test_cultural_interview_is_retained_with_reporting(self):
        interview=story("Russo Brothers address Avengers criticism: these are kids' movies",1,"People",url="https://people.com/verified",summary="The director explained why younger audiences should be able to understand complex themes while discussing the movie's reception.")
        release=story("Avengers film breaks box office records",2,"Variety")
        gossip=story("Avengers fan theory and casting rumors",3,"Unknown")
        picks=select_entertainment([interview,release,gossip],now=NOW)
        self.assertEqual(len(picks),1)
        self.assertTrue(picks[0]["culturalCommentary"])
        self.assertEqual(picks[0]["url"],interview["url"])

    def test_unverified_commentary_does_not_win(self):
        opinion=story("Avengers director says movie is for kids",1,"Unknown",url="https://random.invalid/story")
        self.assertEqual(select_entertainment([opinion],now=NOW),[])

if __name__ == '__main__':
    unittest.main()
