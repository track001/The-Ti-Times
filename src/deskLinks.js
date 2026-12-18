// Save full publisher titles where known; never invent article metadata.
export const MAX_DESK_TITLE=1000;
const TRACKING=/^(utm_.*|fbclid|gclid|msclkid|gh_src|lever-source|trk|trackingId)$/i;
const SECRET=/^(access_token|id_token|refresh_token|oauth_token|password|client_secret|samlrequest|samlresponse|signature|x-amz-signature)$/i;
export function parseDeskURL(text){
 const raw=String(text||'').trim();
 if(!raw||raw.length>4096||/\s/.test(raw))throw Error('Paste one complete website URL.');
 let u;
 try{u=new URL(/^[a-z][a-z\d+.-]*:/i.test(raw)?raw:'https://'+raw)}catch{throw Error('Enter a valid website URL.')}
 if(!['https:','http:'].includes(u.protocol)||!u.hostname.includes('.')||u.username||u.password)throw Error('Use an ordinary HTTP or HTTPS website link without login credentials.');
 if([...u.searchParams.keys(),...new URLSearchParams(u.hash.slice(1)).keys()].some(k=>SECRET.test(k)))throw Error('Use the public posting or article link, not a sign-in or temporary access link.');
 return u;
}
export function deskURLIdentity(url,kind='article'){
 try{
  const u=parseDeskURL(url);
  if(kind==='job'){
   const gh=u.searchParams.get('gh_jid')||(/(^|\.)greenhouse\.io$/i.test(u.hostname)?u.pathname.match(/\/jobs\/(\d+)/)?.[1]:null);
   if(gh&&/^\d+$/.test(gh))return 'greenhouse:'+gh;
   if(/(^|\.)indeed\.com$/i.test(u.hostname)&&u.searchParams.get('jk'))return 'indeed:'+u.searchParams.get('jk');
   if(/(^|\.)linkedin\.com$/i.test(u.hostname)){const id=u.pathname.match(/\/jobs\/view\/(?:[^/]*-)?(\d+)\/?$/)?.[1]||u.searchParams.get('currentJobId');if(id&&/^\d+$/.test(id))return 'linkedin:'+id}
  }
  for(const k of [...u.searchParams.keys()])if(TRACKING.test(k)||kind==='job'&&/^(source|ref)$/i.test(k))u.searchParams.delete(k);
  u.hash='';u.searchParams.sort();
  return u.toString().replace(/\/$/,'');
 }catch{return String(url||'')}
}
export const sameDeskURL=(a,b,kind='article')=>!!a&&!!b&&deskURLIdentity(a,kind)===deskURLIdentity(b,kind);
export function isSubstackURL(url){
 try{const u=url instanceof URL?url:parseDeskURL(url);return /(^|\.)substack\.com$/i.test(u.hostname)}catch{return false}
}
// Derived when displaying saved reading, so old bookmarks need no account migration.
export function savedReadingTopic(item){
 if(item?.deskTopicOverride&&item.category)return item.category;
 if(item?.category==='Substack'||isSubstackURL(item?.url)||/(?:^|[·|])\s*Substack\s*(?:$|[·|])/i.test(item?.source||''))return 'Substack';
 return item?.category||'Uncategorized';
}
export function inferDeskKind(u){
 if(isSubstackURL(u))return 'article';
 const h=u.hostname.toLowerCase(),p=u.pathname.toLowerCase();
 if(/(^|\.)(greenhouse\.io|lever\.co|ashbyhq\.com|myworkdayjobs\.com|icims\.com|applicantpro\.com|smartrecruiters\.com|usajobs\.gov|indeed\.com|clearancejobs\.com|clearedjobs\.net|ziprecruiter\.com|joinhandshake\.com)$/.test(h))return 'job';
 if(/(?:^|\/)(?:jobs?|careers?|vacancies|employment|requisitions|job-posting)(?:\/|$)/.test(p)||/^jobs\.|^careers\./.test(h))return 'job';
 return 'article';
}
export function inferDeskTopic(u,topics=[]){
 if(isSubstackURL(u))return 'Substack';
 const text=(u.hostname+u.pathname).toLowerCase();
 const has=(r)=>r.test(text);
 const suggestions=has(/climbing|bouldering|8a\.nu|planetmountain|accessfund|routesett/)?['Climbing','Competition Climbing']:
 has(/cyber|infosec|securityweek|krebs|cisa\.gov|thehackernews/)?['Cyber & Tech','AI & Emerging Technology']:
 has(/nasa\.gov|spaceflight|spacenews|aviation|faa\.gov/)?['Space & Aviation','Electrical Engineering']:
 has(/fpga|signal-processing|dsp|allaboutcircuits|electrical/)?['Electrical Engineering','Digital Signal Processing','Systems Engineering']:
 has(/arxiv\.org|ieee\.org|acm\.org|research/)?['Learning','Electrical Engineering','AI & Emerging Technology']:
 has(/chess\.com|lichess\.org/)?['Chess','Learning']:
 has(/gaming|steam|ign\.com|gamespot|movie|cinema/)?['Entertainment','Gaming']:
 has(/biblegateway|bible\.com|thegospelcoalition/)?['Learning','The Human Element']:
 has(/reuters\.com|apnews\.com|bbc\.com/)?['Current Events']:[];
 return suggestions.find(t=>topics.includes(t))||'General reading';
}
export function suggestedTitle(u,kind){
 const path=u.pathname.split('/').filter(Boolean);
 let slug=path.at(-1)||'';
 try{slug=decodeURIComponent(slug)}catch{}
 slug=slug.replace(/\.(html?|aspx?|php)$/i,'').replace(/[-_]\d{4,}$/,'');
 if(!/[a-z]{3}/i.test(slug)||!/[\s_-]/.test(slug)||/^[0-9a-f-]{20,}$/i.test(slug)||slug.length>MAX_DESK_TITLE)return (kind==='job'?'Job posting':'Saved article')+' · '+u.hostname.replace(/^www\./,'');
 return slug.replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim().replace(/^./,s=>s.toUpperCase());
}
export function matchDeskRecord(url,records,kind){
 return (records||[]).find(r=>sameDeskURL(r?.url,url,kind));
}
export function makeDeskRecord({url,kind='auto',topic='',topicOverride=false,title='',resolvedTitle='',note='',topics=[],jobs=[],articles=[]}){
 const u=parseDeskURL(url);const link=u.href;
 const existingJob=matchDeskRecord(link,jobs,'job'),existingArticle=matchDeskRecord(link,articles,'article');
 const actual=kind==='auto'?(isSubstackURL(u)?'article':existingJob?'job':existingArticle?'article':inferDeskKind(u)):kind;
 if(!['job','article'].includes(actual))throw Error('Choose a job posting or an article.');
 const found=actual==='job'?existingJob:existingArticle;
 const source=u.hostname.replace(/^www\./,'');
 const supplied=title.trim();if(supplied.length>MAX_DESK_TITLE)throw Error('Enter a title of up to '+MAX_DESK_TITLE+' characters.');
 const publisher=typeof resolvedTitle==='string'&&resolvedTitle.trim().length<=MAX_DESK_TITLE?resolvedTitle.trim():'';
 const record={...(found||{}),url:found?.url||link,title:supplied||found?.title||publisher||suggestedTitle(u,actual),titleSource:supplied?'manual':found?.title?'feed':publisher?'publisher':'url',kind:actual,deskLink:true,savedAt:new Date().toISOString(),note:note.trim().slice(0,1000)};
 if(title.trim())record.deskTitleOverride=true;
 if(!found)Object.assign(record,{manual:true,source,category:actual==='article'?(topic||inferDeskTopic(u,topics)):'Career'});
 else if(actual==='article'&&topic)record.category=topic;
 if(actual==='article'){
  if(!record.category)record.category=inferDeskTopic(u,topics);
  if(topicOverride&&topic)record.deskTopicOverride=true;
  else if(savedReadingTopic(record)==='Substack')record.category='Substack';
 }
 return record;
}
export function findExistingLink(url,records,kind){
 return records.find(r=>r?.url&&sameDeskURL(r.url,url,kind||r.kind||'article'));
}

// Edit only the reader's own URL bookmarks, without changing their URL or saved metadata.
export const canRenameDeskRecord=record=>!!record&&!!(record.manual||record.deskLink)&&record.kind!=='job'&&!record.recipe&&record.category!=='Recipes';
export function renameDeskRecord(record,title,source='manual'){
 if(!canRenameDeskRecord(record))throw Error('This item is not an editable article bookmark.');
 const next=String(title??'').trim();
 if(!next||next.length>MAX_DESK_TITLE)throw Error('Enter a title from 1 to '+MAX_DESK_TITLE+' characters.');
 return {...record,title:next,titleSource:source,...(source==='manual'?{deskTitleOverride:true}:{})};
}

// Old bookmarks did not mark whether the displayed title was guessed. Match
// the generated slug/fallback exactly so custom titles are never overwritten.
export function canRefreshDeskTitle(record){
 if(!canRenameDeskRecord(record)||record.deskTitleOverride||['publisher','feed','manual'].includes(record.titleSource))return false;
 if(record.titleSource==='url')return true;
 try{const u=parseDeskURL(record.url);return record.title===suggestedTitle(u,'article')||record.title==='Saved article · '+u.hostname.replace(/^www\./,'')}catch{return false}
}
export function upgradeDeskTitle(record,title,source='publisher'){
 return canRefreshDeskTitle(record)&&typeof title==='string'&&title.trim()&&title.trim().length<=MAX_DESK_TITLE?renameDeskRecord(record,title,source):record;
}
export async function collectDeskTitleUpdates(records,lookup,articles=[]){
 const candidates=records.filter(canRefreshDeskTitle).slice(0,12),updates=[];
 // Bound concurrency and work per button press; never send custom titles.
 for(let i=0;i<candidates.length;i+=3){
  const rows=await Promise.all(candidates.slice(i,i+3).map(async item=>{
   const known=matchDeskRecord(item.url,articles,'article');
   try{const title=known?.title||await lookup(item.url);return typeof title==='string'&&title.trim()&&title.length<=MAX_DESK_TITLE?{url:item.url,title,source:known?.title?'feed':'publisher'}:null}catch{return null}
  }));
  updates.push(...rows.filter(Boolean));
 }
 return {updates,checked:candidates.length};
}
