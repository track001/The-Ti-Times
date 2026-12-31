import datetime as dt
import json
import sys
import urllib.request

def check(data, runs, now):
    def recent(value):
        age = now - dt.datetime.fromisoformat(value.replace('Z', '+00:00'))
        return -dt.timedelta(minutes=5) <= age <= dt.timedelta(hours=30)
    if not any(r['conclusion'] == 'success' and recent(r['createdAt']) for r in runs):
        raise ValueError('No successful scheduled run in the last 30 hours')
    if not recent(data['generatedAt']):
        raise ValueError('The published edition is stale')
    if not (data["storyCount"] > 0):
        raise ValueError('No stories in the published edition')

if __name__ == '__main__':
    with open(sys.argv[1]) as f:
        runs = json.load(f)
    with urllib.request.urlopen('https://track001.github.io/The-Ti-Times/data/feed.json', timeout=30) as response:
        if not response.geturl().startswith('https://track001.github.io/The-Ti-Times/'):
            raise ValueError('Unexpected redirect')
        check(json.load(response), runs, dt.datetime.now(dt.timezone.utc))
    print('Published edition and scheduled runs are current.')
