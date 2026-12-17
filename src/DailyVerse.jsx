import React,{useState,useEffect,useRef} from 'react';
import {Star,BookOpen,PenLine,ExternalLink} from 'lucide-react';
// World English Bible is public-domain Scripture. Reflection prompts are original.
const readings=[
  [
    "Psalm 34:18",
    "Yahweh is near to those who have a broken heart, and saves those who have a crushed spirit.",
    "Comfort",
    "What would it look like to let yourself be cared for today?"
  ],
  [
    "1 John 4:19",
    "We love him, because he first loved us.",
    "Love",
    "Remember that love begins with being loved, not with performing for it."
  ],
  [
    "Matthew 11:28",
    "“Come to me, all you who labor and are heavily burdened, and I will give you rest.",
    "Rest",
    "What is one burden you can bring to God today?"
  ],
  [
    "Psalm 56:3",
    "When I am afraid, I will put my trust in you.",
    "Trust",
    "What small act of trust is available to you right now?"
  ],
  [
    "Lamentations 3:22-23",
    "It is because of Yahweh’s loving kindnesses that we are not consumed, because his mercies don’t fail. They are new every morning. Great is your faithfulness.",
    "Hope",
    "What might a fresh beginning look like today?"
  ],
  [
    "Psalm 139:14",
    "I will give thanks to you, for I am fearfully and wonderfully made. Your works are wonderful. My soul knows that very well.",
    "Worth",
    "Name something about yourself you can appreciate without having to earn it."
  ],
  [
    "Isaiah 41:10",
    "Don’t you be afraid, for I am with you. Don’t be dismayed, for I am your God. I will strengthen you. Yes, I will help you. Yes, I will uphold you with the right hand of my righteousness.",
    "Courage",
    "Where could you ask for help instead of carrying everything alone?"
  ],
  [
    "Psalm 147:3",
    "He heals the broken in heart, and binds up their wounds.",
    "Comfort",
    "Give yourself the same patience you would offer someone you love."
  ],
  [
    "John 14:27",
    "Peace I leave with you. My peace I give to you; not as the world gives, I give to you. Don’t let your heart be troubled, neither let it be fearful.",
    "Peace",
    "Take a moment for stillness, without needing to fix everything."
  ],
  [
    "Psalm 46:1",
    "God is our refuge and strength, a very present help in trouble.",
    "Refuge",
    "What helps you remember that you do not have to face everything alone?"
  ],
  [
    "Romans 15:13",
    "Now may the God of hope fill you with all joy and peace in believing, that you may abound in hope in the power of the Holy Spirit.",
    "Hope",
    "What is one thing you hope for, even if it feels distant?"
  ],
  [
    "1 Peter 5:7",
    "casting all your worries on him, because he cares for you.",
    "Care",
    "Name one worry you can share honestly with God."
  ],
  [
    "Galatians 6:9",
    "Let’s not be weary in doing good, for we will reap in due season if we don’t give up.",
    "Perseverance",
    "What small, manageable act of goodness matters today?"
  ],
  [
    "Romans 8:38-39",
    "For I am persuaded that neither death, nor life, nor angels, nor principalities, nor things present, nor things to come, nor powers, nor height, nor depth, nor any other created thing will be able to separate us from God’s love which is in Christ Jesus our Lord.",
    "Love",
    "How might you remember that God's love is not measured by how you feel today?"
  ],
  [
    "Psalm 55:22",
    "Cast your burden on Yahweh and he will sustain you. He will never allow the righteous to be moved.",
    "Trust",
    "What can you release from your shoulders for a little while?"
  ],
  [
    "Psalm 27:14",
    "Wait for Yahweh. Be strong, and let your heart take courage. Yes, wait for Yahweh.",
    "Patience",
    "Give yourself permission to grow at a human pace."
  ],
  [
    "Hebrews 11:1",
    "Now faith is assurance of things hoped for, proof of things not seen.",
    "Faith",
    "What part of faith can you practice even when you don't feel certain?"
  ],
  [
    "Psalm 23:4",
    "Even though I walk through the valley of the shadow of death, I will fear no evil, for you are with me. Your rod and your staff, they comfort me.",
    "Presence",
    "What does it mean to be accompanied through a difficult season?"
  ],
  [
    "Isaiah 40:31",
    "but those who wait for Yahweh will renew their strength. They will mount up with wings like eagles. They will run, and not be weary. They will walk, and not faint.",
    "Renewal",
    "What would nourishing your spirit look like today?"
  ],
  [
    "Psalm 62:5",
    "My soul, wait in silence for God alone, for my expectation is from him.",
    "Stillness",
    "Make space for a quiet moment without demanding an answer."
  ],
  [
    "1 John 3:1",
    "See how great a love the Father has given to us, that we should be called children of God! For this cause the world doesn’t know us, because it didn’t know him.",
    "Belonging",
    "Consider what it means to belong before you accomplish anything."
  ],
  [
    "Psalm 121:1-2",
    "I will lift up my eyes to the hills. Where does my help come from? My help comes from Yahweh, who made heaven and earth.",
    "Help",
    "Let the world around you remind you of something larger than today's worries."
  ],
  [
    "Psalm 42:11",
    "Why are you in despair, my soul? Why are you disturbed within me? Hope in God! For I shall still praise him, the saving help of my countenance, and my God.",
    "Honesty",
    "You can bring difficult feelings into prayer without pretending they are not there."
  ],
  [
    "Zephaniah 3:17",
    "Yahweh, your God, is among you, a mighty one who will save. He will rejoice over you with joy. He will calm you in his love. He will rejoice over you with singing.",
    "Love",
    "Imagine being cherished without having to prove your worth."
  ],
  [
    "Hebrews 4:16",
    "Let’s therefore draw near with boldness to the throne of grace, that we may receive mercy and may find grace for help in time of need.",
    "Grace",
    "What would it mean to approach God exactly as you are today?"
  ],
  [
    "Romans 12:12",
    "rejoicing in hope, enduring in troubles, continuing steadfastly in prayer,",
    "Endurance",
    "A small prayer is still a prayer."
  ],
  [
    "2 Timothy 1:7",
    "For God didn’t give us a spirit of fear, but of power, love, and self-control.",
    "Courage",
    "What gentle act of courage could you choose today?"
  ],
  [
    "Psalm 118:24",
    "This is the day that Yahweh has made. We will rejoice and be glad in it!",
    "Gratitude",
    "Notice one ordinary thing worth appreciating, without pressuring yourself to feel happy."
  ],
  [
    "Matthew 6:34",
    "Therefore don’t be anxious for tomorrow, for tomorrow will be anxious for itself. Each day’s own evil is sufficient.",
    "Presence",
    "What is actually yours to attend to today, and what can wait?"
  ],
  [
    "Joshua 1:9",
    "Haven’t I commanded you? Be strong and courageous. Don’t be afraid. Don’t be dismayed, for Yahweh your God is with you wherever you go.”",
    "Courage",
    "Take the next small step rather than trying to see the whole journey."
  ]
];
const verses=readings.map(([reference,text,theme,reflection])=>({id:reference,reference,text,theme,reflection}));
const anchor=Date.UTC(2026,11,17)/86400000;
export function denverDay(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const get=t=>Number(parts.find(p=>p.type===t)?.value);
 return Date.UTC(get('year'),get('month')-1,get('day'))/86400000;
}
export function verseForDay(day){return verses[((day-anchor)%verses.length+verses.length)%verses.length];}
const passage=(v,version='NIV')=>'https://www.biblegateway.com/passage/?search='+encodeURIComponent(v.reference)+'&version='+version;
const css=`.verse-masthead{display:flex;justify-content:center;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 4px;padding:7px 4px 6px;border-bottom:1px solid #c9a66c44;color:#f4e7d6;text-align:center;font-family:Georgia,serif;font-size:13px;line-height:1.5}.verse-masthead .verse-inline{flex:1 1 0;min-width:0;font:italic 13px/1.5 Georgia,serif;max-width:100%;overflow-wrap:anywhere}.verse-masthead .verse-inline a{font-style:normal;text-decoration:none;color:#d6bc90!important;white-space:normal}.verse-masthead .verse-mini-actions{display:inline-flex;align-items:center;gap:3px;flex-shrink:0}.verse-masthead .verse-mini-actions button{display:inline-flex;align-items:center;justify-content:center;color:#e3c891;background:transparent;border:1px solid transparent;border-radius:5px;padding:3px;min-width:26px;min-height:26px}.verse-masthead .verse-mini-actions button:hover,.verse-masthead .verse-mini-actions button:focus-visible{border-color:#c9a66c80}.verse-masthead .verse-mini-actions button[aria-pressed=true]{color:#f1c37f}.verse-masthead .verse-note{width:min(100%,480px);text-align:left;flex-basis:100%;margin-inline:auto}.verse-masthead .verse-inline-label{color:#d6bc90;font-size:11px;font-style:normal;letter-spacing:.02em}.verse-masthead .verse-cite-inline{font-size:11px}.verse-masthead .verse-note label{font-family:Georgia,serif}.verse-masthead .verse-reflect{font-size:12px;margin:0}.verse-masthead .verse-inline small{font-size:11px;color:#d6bc90}@media(max-width:520px){.verse-masthead{gap:4px;padding-inline:0}.verse-masthead .verse-inline{font-size:12px}}.daily-verse{border:1px solid #cba47b66;border-left:3px solid #ca9b83;background:linear-gradient(112deg,#291b25e8,#181821e8);border-radius:12px;padding:16px 18px;margin:12px 0 16px;min-width:0}.verse-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}.verse-top h2{font-size:14px;color:#e9c7a8;display:flex;align-items:center;gap:7px;margin:0}.verse-theme{font-size:11px;color:#d4ac9b}.verse-quote{font-family:Georgia,serif;font-size:clamp(17px,2.1vw,22px);line-height:1.55;color:#f4e9e0;margin:10px 0}.verse-cite{display:inline-flex;gap:4px;align-items:center;color:#e5bca0!important;font-size:12px;text-decoration:none}.verse-reflect{font-size:12px;margin:10px 0 0;color:#c9b5b0;line-height:1.55}.verse-actions{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.verse-actions button,.verse-note button{font-size:12px;padding:6px 9px;display:inline-flex;align-items:center;gap:5px;background:#b7856240;border:1px solid #cba47b66;border-radius:7px;color:#f1d2ae}.verse-actions button[aria-pressed=true]{color:#f1c37f;background:#cba47b2b}.verse-note{display:grid;gap:7px;margin:10px 0 0}.verse-note textarea{width:100%;min-width:0;box-sizing:border-box;resize:vertical;font:inherit;font-size:13px;color:#efe6de;background:#101018;border:1px solid #cba47b55;padding:10px;border-radius:8px}.verse-note button{justify-self:start}.verse-note small{font-size:11px;color:#c8b9ab}.verse-desk{margin:24px 0;display:grid;gap:10px}.verse-desk h2{margin:0}.verse-desk .daily-verse{margin:0}.verse-desk-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:12px}.verse-desk .verse-quote{font-size:17px}.verse-note-preview{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;color:#e2d4ca;margin:8px 0}.verse-note-status{font-size:11px;color:#bdcfad!important}.verse-empty{font-size:13px;color:#bfadae}`;
function NoteEditor({entry,onNote}){
 const [draft,D]=useState(entry.note||''),[status,S]=useState('');
 useEffect(()=>{D(entry.note||'')},[entry.id,entry.note]);
 function save(){if(onNote(entry.id,draft))S('Note updated.');}
 return <div className="verse-note"><label htmlFor={'verse-note-'+entry.id.replace(/[^a-z0-9]/gi,'-')}>Your private reflection</label><textarea id={'verse-note-'+entry.id.replace(/[^a-z0-9]/gi,'-')} aria-label={'Reflection on '+entry.reference} rows={3} maxLength={10000} value={draft} onChange={e=>{D(e.target.value);S('')}} placeholder="A thought, a prayer, or something you want to remember…"/><button type="button" onClick={save} disabled={draft===(entry.note||'')}>Save note</button><small className="verse-note-status" role="status">{status}</small></div>;
}
const nivFrame="<!doctype html><html><head><meta charset=\"utf-8\"><meta name=\"referrer\" content=\"no-referrer\"></head><body><script>\nfunction plain(value){var doc=new DOMParser().parseFromString(String(value||''),'text/html');return (doc.body.textContent||'').replace(/\\s+/g,' ').trim();}\nwindow.BG={votdWriteCallback:function(payload){var v=payload&&payload.votd||payload||{};parent.postMessage({kind:'ti-niv-daily',reference:plain(v.display_ref||v.reference),text:plain(v.content||v.text),copyright:plain(v.copyright)},'*');}};\n</script><script src=\"https://www.biblegateway.com/votd/get/?format=json&version=NIV&callback=BG.votdWriteCallback\"></script></body></html>";
const nivCredit='https://www.biblegateway.com/';
function useNivDaily(day){
 const iframe=useRef(null),[result,setResult]=useState(null),[failed,setFailed]=useState(false);
 useEffect(()=>{setResult(null);setFailed(false);const receive=e=>{if(e.source!==iframe.current?.contentWindow||e.origin!=='null'||e.data?.kind!=='ti-niv-daily')return;const {reference,text,copyright}=e.data;if(typeof reference!=='string'||!reference.trim()||reference.length>150||typeof text!=='string'||!text.trim()||text.length>8000)return;setResult({id:'NIV:'+reference,reference,text,translation:'NIV',copyright:typeof copyright==='string'?copyright.slice(0,1000):'',theme:'Daily Scripture'});setFailed(false);};window.addEventListener('message',receive);const timer=setTimeout(()=>setFailed(true),12000);return()=>{window.removeEventListener('message',receive);clearTimeout(timer)}},[day]);
 return {iframe,result,failed};
}
function CompactVerse({verse,savedEntry,toggle,onNote}){
 const [editing,E]=useState(false),isSaved=Boolean(savedEntry);
 return <section className="verse-masthead" aria-label="Verse of the day"><div className="verse-inline"><span className="verse-inline-label">Verse of the day · </span>{verse.text} <a className="verse-cite-inline" href={passage(verse,verse.translation||'WEB')} target="_blank" rel="noopener noreferrer">({verse.reference} · {verse.translation||'WEB'})</a>{' '}{verse.translation==='NIV'?<a className="verse-cite-inline" title={verse.copyright||'NIV verse supplied by Bible Gateway'} href={nivCredit} target="_blank" rel="noopener noreferrer">Powered by BibleGateway.com</a>:<a className="verse-cite-inline" href={passage(verse)} target="_blank" rel="noopener noreferrer">Read NIV ↗</a>}</div><div className="verse-mini-actions"><button type="button" title={isSaved?'Remove saved verse':'Save to My Desk'} aria-label={(isSaved?'Remove saved verse: ':'Save verse: ')+verse.reference} aria-pressed={isSaved} onClick={()=>{if(isSaved&&savedEntry.note&&!window.confirm('Remove this saved verse and its private note?'))return;if(toggle(verse)&&isSaved)E(false)}}><Star size={15} fill={isSaved?'currentColor':'none'}/></button>{isSaved&&<button type="button" title={savedEntry.note?'Edit note':'Add note'} aria-label={savedEntry.note?'Edit verse note':'Add verse note'} aria-expanded={editing} onClick={()=>E(!editing)}><PenLine size={14}/></button>}</div>{isSaved&&editing&&<div className="verse-note">{verse.reflection&&<p className="verse-reflect">{verse.reflection}</p>}<NoteEditor key={savedEntry.id} entry={savedEntry} onNote={onNote}/></div>}</section>;
}
function VerseCard({verse,savedEntry,toggle,onNote,daily=false}){
 const [editing,E]=useState(false),isSaved=Boolean(savedEntry);
 const shown=savedEntry||verse;
 return <article className="daily-verse"><div className="verse-top"><div><h2><BookOpen size={16}/>{daily?'Verse of the day':shown.reference}</h2><small className="verse-theme">{shown.theme}</small></div><div className="verse-actions"><button type="button" aria-label={(isSaved?'Remove saved verse: ':'Save verse: ')+shown.reference} aria-pressed={isSaved} onClick={()=>{if(isSaved&&savedEntry.note&&!window.confirm('Remove this saved verse and its private note?'))return;if(toggle(shown)&&isSaved)E(false)}}><Star size={15} fill={isSaved?'currentColor':'none'}/>{isSaved?'Saved':'Save'}</button>{isSaved&&<button type="button" aria-expanded={editing} onClick={()=>E(!editing)}><PenLine size={14}/>{editing?'Close note':savedEntry.note?'Edit note':'Add note'}</button>}</div></div><p className="verse-quote">{shown.text}</p><a className="verse-cite" href={passage(shown,shown.translation||'WEB')} target="_blank" rel="noopener noreferrer">{shown.reference} · {shown.translation||'WEB'} <ExternalLink size={11}/></a>{' '}{shown.translation==='NIV'?<><a className="verse-cite" href={nivCredit} target="_blank" rel="noopener noreferrer">Powered by BibleGateway.com</a>{shown.copyright&&<small className="verse-empty" style={{display:'block'}}>{shown.copyright}</small>}</>:<a className="verse-cite" href={passage(shown)} target="_blank" rel="noopener noreferrer">Read NIV <ExternalLink size={11}/></a>}{daily&&<p className="verse-reflect">{shown.reflection}</p>}{!daily&&savedEntry?.note&&!editing&&<p className="verse-note-preview">{savedEntry.note}</p>}{isSaved&&editing&&<NoteEditor key={savedEntry.id} entry={savedEntry} onNote={onNote}/>}</article>;
}
export function DailyVerse({saved,toggle,onNote}){
 const [day,D]=useState(()=>denverDay());
 useEffect(()=>{const refresh=()=>D(denverDay());const id=setInterval(refresh,30000);window.addEventListener('focus',refresh);return()=>{clearInterval(id);window.removeEventListener('focus',refresh)}},[]);
 const {iframe,result,failed}=useNivDaily(day);
 const fallback=verseForDay(day);
 return <><style>{css}</style><iframe key={day} ref={iframe} title="Bible Gateway daily verse feed" sandbox="allow-scripts" srcDoc={nivFrame} referrerPolicy="no-referrer" style={{display:'none'}} aria-hidden="true"/>{result?<CompactVerse key={result.id} verse={result} savedEntry={saved.find(v=>v.id===result.id)} toggle={toggle} onNote={onNote}/>:<section className="verse-masthead" aria-label="Verse of the day"><div className="verse-inline"><span className="verse-inline-label">Verse of the day · </span>{failed?<><a href="https://www.biblegateway.com/reading-plans/verse-of-the-day/?version=NIV" target="_blank" rel="noopener noreferrer">Read today's NIV verse ↗</a> · <a href={passage(fallback)} target="_blank" rel="noopener noreferrer">Encouragement: {fallback.reference} (NIV)</a></>:<span>Loading today's NIV reading…</span>}</div></section>}</>;
}
export function SavedVerses({saved,toggle,onNote,openFeed}){
 return <section className="verse-desk"><style>{css}</style><div className="verse-top"><h2>Saved verses ({saved.length})</h2><div className="verse-actions"><button type="button" onClick={openFeed}>Today's verse ›</button></div></div>{saved.length?<div className="verse-desk-grid">{[...saved].sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt))).map(verse=><VerseCard key={verse.id} verse={verse} savedEntry={verse} toggle={toggle} onNote={onNote}/>)}</div>:<p className="verse-empty">Star a daily verse to keep it here with your own private reflections.</p>}<small className="verse-empty">Daily NIV readings are supplied by <a href={nivCredit} target="_blank" rel="noopener noreferrer">Bible Gateway</a>. Earlier saved verses use <a href="https://ebible.org/bible/details.php?id=engwebp" target="_blank" rel="noopener noreferrer">World English Bible (public domain)</a>.</small></section>;
}
