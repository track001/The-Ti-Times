"""Refresh only public publisher video metadata. No accounts, no private data."""
import json, os, re, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
PATH=Path('public/data/climbing-video-feed.json')
CHANNELS={'Tension Climbing':'UCes1HC9b15MBUR5PaWd-Iqw','World Climbing':'UC2MGuhIaOP6YLpUx106kTQw','BetaBreakerz':'UCJv-BK7-da0NsWAt7Yie2GA'}
NS={'a':'http://www.w3.org/2005/Atom','yt':'http://www.youtube.com/xml/schemas/2015','m':'http://search.yahoo.com/mrss/'}
def get(url):
    req=urllib.request.Request(url,headers={'User-Agent':'Newspaper public video feed/1.0'})
    with urllib.request.urlopen(req,timeout=12) as response:
        return response.read(2_000_000)
def parse_feed(content,channel):
    entries=[]
    root=ET.fromstring(content)
    if root.findtext('a:title','',NS).strip().casefold()!=channel.casefold(): raise ValueError('channel mismatch')
    for e in root.findall('a:entry',NS)[:8]:
        ident=e.findtext('yt:videoId','',NS)
        if not re.fullmatch(r'[A-Za-z0-9_-]{11}',ident): continue
        title=e.findtext('a:title','',NS).strip()
        if not title: continue
        entries.append({'id':ident,'title':title[:220],'channel':channel,'published':e.findtext('a:published','',NS),'description': 'Official channel upload. Watch the original for details.'})
    return entries
def main():
    try: old=json.loads(PATH.read_text())
    except (ValueError,OSError): old={'videos':[]}
    now=datetime.now(timezone.utc).isoformat()
    rows=[]; status={}
    for name,ident in CHANNELS.items():
        try:
            new=parse_feed(get('https://www.youtube.com/feeds/videos.xml?channel_id='+ident),name)
            if not new: raise ValueError('no entries')
            rows+=new; status[name]='ok'
        except Exception:
            rows += [{**v,'live':False} for v in old.get('videos',[]) if v.get('channel')==name and re.fullmatch(r'[A-Za-z0-9_-]{11}',str(v.get('id','')))]
            status[name]='unavailable; previous metadata retained'
    # Only mark live if the official Data API explicitly verifies current status.
    key=os.getenv('YOUTUBE_DATA_API_KEY')
    checked=None
    if key:
        try:
            channels=dict(CHANNELS)
            info=json.loads(get('https://www.googleapis.com/youtube/v3/channels?'+urlencode({'part':'id','forHandle':'USAClimbingofficial','key':key})))
            if info.get('items'): channels['USA Climbing']=info['items'][0]['id']
            for name,ident in channels.items():
                query=urlencode({'part':'snippet','channelId':ident,'eventType':'live','type':'video','maxResults':5,'key':key})
                result=json.loads(get('https://www.googleapis.com/youtube/v3/search?'+query))
                for item in result.get('items',[]):
                    vid=item.get('id',{}).get('videoId','')
                    sn=item.get('snippet',{})
                    if not re.fullmatch(r'[A-Za-z0-9_-]{11}',vid) or sn.get('liveBroadcastContent')!='live': continue
                    rows=[v for v in rows if v['id']!=vid]
                    rows.append({'id':vid,'title':str(sn.get('title','Live broadcast'))[:220],'channel':name,'published':sn.get('publishedAt',''),'description':'Live at the official API check; may have ended.','live':True})
            checked=now
        except Exception:
            rows=[{**v,'live':False} for v in rows]
    rows.sort(key=lambda v:v.get('published',''),reverse=True)
    PATH.parent.mkdir(parents=True,exist_ok=True)
    PATH.write_text(json.dumps({'checkedAt':now,'liveCheckedAt':checked,'sources':status,'videos':rows},ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
