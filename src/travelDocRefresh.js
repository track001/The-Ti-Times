// Reads a single user-selected, restricted Google Doc directly from Google's API.
// No travel content is sent to the newspaper backend or persisted here.
import {privateDocURL} from './travelDeskData.js';
export function textFromGoogleDoc(doc){
 const lines=[];let size=0;
 const add=s=>{if(typeof s!=='string')return;size+=s.length;if(size>500000)throw Error('The travel document is too large.');lines.push(s)};
 function content(items){for(const item of items||[]){if(item.paragraph){const text=(item.paragraph.elements||[]).map(e=>e.textRun?.content||'').join('');if(text)add(text.endsWith('\n')?text:text+'\n')}else if(item.table){for(const row of item.table.tableRows||[])for(const cell of row.tableCells||[])content(cell.content)}else if(item.tableOfContents)content(item.tableOfContents.content)}}
 function tabs(items,depth=0){if(depth>20)throw Error('Too many nested document tabs.');for(const tab of items||[]){content(tab.documentTab?.body?.content);tabs(tab.childTabs,depth+1)}}
 if(Array.isArray(doc?.tabs)&&doc.tabs.length)tabs(doc.tabs);else content(doc?.body?.content);
 const text=lines.join('').trim();if(!text)throw Error('No readable text was found.');return text;
}
async function refusal(response){
 try{
  const {error}=await response.json()
  const reasons=[...(error?.details||[]),...(error?.errors||[])].map(x=>x.reason)
  if(error?.status==='RESOURCE_EXHAUSTED')return 'limit'
  if(reasons.some(x=>['SERVICE_DISABLED','accessNotConfigured'].includes(x)))return 'disabled'
  if(/insufficient authentication scopes/i.test(error?.message||'')||reasons.some(x=>['ACCESS_TOKEN_SCOPE_INSUFFICIENT','insufficientPermissions'].includes(x)))return 'scope'
  if(reasons.some(x=>['RATE_LIMIT_EXCEEDED','rateLimitExceeded','userRateLimitExceeded'].includes(x)))return 'limit'
 }catch{}
 return 'access'
}
export async function fetchTravelDocument(url,token,fetcher=fetch){
 const safe=privateDocURL(url);if(!safe||!token)throw Error('Connect Google Docs and save a restricted document link first.');
 const id=safe.split('/')[5];const endpoint='https://docs.googleapis.com/v1/documents/'+encodeURIComponent(id)+'?includeTabsContent=true';
 const options={method:'GET',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+token,Accept:'application/json'}};
 const response=await fetcher(endpoint,options).catch(()=>({status:0}));
 if(response.status===401)throw Error('Google Docs access expired. Reconnect Google Docs with the account that can open the document.');
 if(response.status===403||response.status===404||response.status>=500||response.status===0){
  const reason=await refusal(response);
  const exported=await fetcher('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'/export?mimeType=text%2Fplain',{...options,headers:{...options.headers,Accept:'text/plain'},signal:AbortSignal.timeout(15000)}).catch(()=>{throw Error('Could not reach Google Drive. Check your connection or import text for this session.')});
  if(exported.ok){
   const text=(await exported.text()).trim();
   if(!text||text.length>500000||/^<!doctype html/i.test(text))throw Error('Check that the linked document has readable text under 500,000 characters.');
   return text;
  }
  const drive=await refusal(exported)
  const diagnostic=' [Docs '+response.status+' '+reason+' / Drive '+exported.status+' '+drive+']'
  if(response.status===0)throw Error('Google Docs could not be reached. Check the network and retry.'+diagnostic)
  if(response.status===404)throw Error('Document unavailable. Check the saved link and Google account.'+diagnostic)
  if(response.status>=500)throw Error('Google Docs is temporarily unavailable. Retry shortly.'+diagnostic)
  if(exported.status===401)throw Error('Google Docs access expired. Reconnect with Google.')
  if(reason==='disabled'&&drive==='scope')throw Error('Google Docs API disabled in the newspaper’s Google Cloud project. Try read-only Google Drive below or import text.'+diagnostic)
  if(reason==='disabled'||drive==='disabled'){
   const service=reason==='disabled'?(drive==='disabled'?'Google Docs and Drive APIs':'Google Docs API'):'Google Drive API'
   throw Error('Google Docs access failed. '+service+' disabled for this newspaper’s Google Cloud project. Enable the listed API in Google Cloud or use the session import.'+diagnostic)
  }
  if(reason==='limit'||drive==='limit')throw Error('Google Docs access temporarily limited. Retry later or import text.'+diagnostic)
  if(reason==='scope')throw Error('Google Docs access was not granted to this session. Reconnect and select permission to view Google Docs.'+diagnostic)
  if(drive==='scope')throw Error('Google Docs access failed. Check document sharing or choose read-only Drive access below.'+diagnostic)
  throw Error('Google Docs access denied. Open the original with your newspaper account to check access. If it opens, use the session import while the API is unavailable.'+diagnostic)
 }

 if(!response.ok)throw Error('Could not refresh the document. Your existing vault is unchanged.');
 const raw=await response.text();if(raw.length>8000000)throw Error('The document response is too large.');return textFromGoogleDoc(JSON.parse(raw));
}

// Use the owner-preferred link first, then the existing access-controlled family link.
export async function resolveTravelDocumentLink(pairLink,familyLink){
 for(const getLink of [pairLink,familyLink]){
  try{const link=privateDocURL(await getLink());if(link)return link}catch{}
 }
 return '';
}
