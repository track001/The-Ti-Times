"""Refresh a compact US weekend box-office chart; retain the dated cache if unavailable."""
from datetime import date, timedelta
from html.parser import HTMLParser
from pathlib import Path
import json
import urllib.request
import urllib.error
import re

DATA=Path(__file__).resolve().parents[1]/"public/data/film-chart.json"
class TableParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows=[]; self.row=None; self.cell=None
    def handle_starttag(self,tag,attrs):
        if tag=='tr': self.row=[]
        elif tag in ('td','th') and self.row is not None: self.cell=[]
    def handle_data(self,data):
        if self.cell is not None: self.cell.append(data)
    def handle_endtag(self,tag):
        if tag in ('td','th') and self.cell is not None and self.row is not None:
            self.row.append(' '.join(' '.join(self.cell).split())); self.cell=None
        elif tag=='tr' and self.row is not None:
            self.rows.append(self.row); self.row=None; self.cell=None

def parse_chart(html):
    parser=TableParser(); parser.feed(html)
    chart=[]
    for row in parser.rows:
        if len(row)<6 or not re.fullmatch(r'[1-9]\d*',row[0]) or not row[2] or not re.fullmatch(r'[\d,]+',row[5]):
            continue
        rank=int(row[0]); theaters=int(row[5].replace(',',''))
        if rank!=len(chart)+1 or rank>6 or theaters<1: continue
        chart.append({"rank":rank,"title":row[2][:160],"theaters":theaters})
        if len(chart)>=6: break
    return chart

def refresh(today=None):
    today=today or date.today()
    sunday=today-timedelta(days=(today.weekday()+1)%7)
    year,week,_=sunday.isocalendar()
    url=f"https://www.boxofficemojo.com/weekend/{year}W{week:02d}/"
    try:
        request=urllib.request.Request(url,headers={"User-Agent":"The Ti Times editorial box-office chart; public weekly metadata"})
        with urllib.request.urlopen(request,timeout=15) as response:
            if not response.geturl().startswith("https://www.boxofficemojo.com/weekend/"): raise ValueError("Unexpected source")
            chart=parse_chart(response.read(2_000_000).decode("utf-8",errors="replace"))
        if len(chart)<3: raise ValueError("No verified chart rows")
        next_data={"weekend":sunday.isoformat(),"source":url,"items":chart}
        DATA.write_text(json.dumps(next_data,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
        print(f"Film chart: {len(chart)} rows ending {sunday}")
    except (OSError,ValueError,urllib.error.URLError) as err:
        print(f"Film chart unavailable; keeping last dated snapshot ({err})")
if __name__=='__main__': refresh()
