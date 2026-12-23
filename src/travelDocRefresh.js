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
export async function fetchTravelDocument(url,token,fetcher=fetch){
 const safe=privateDocURL(url);if(!safe||!token)throw Error('Connect Google Docs and save a restricted document link first.');
 const id=safe.split('/')[5];const endpoint='https://docs.googleapis.com/v1/documents/'+encodeURIComponent(id)+'?includeTabsContent=true';
 const options={method:'GET',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+token,Accept:'application/json'}};
 const response=await fetcher(endpoint,options);
 if(response.status===401)throw Error('Google Docs access expired. Reconnect Google Docs with the account that can open the document.');
 if(response.status===403){
  const exported=await fetcher('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'/export?mimeType=text%2Fplain',{...options,headers:{...options.headers,Accept:'text/plain'}});
  if(exported.ok){
   const text=(await exported.text()).trim();
   if(!text||text.length>500000||/^<!doctype html/i.test(text))throw Error('Check that the linked document has readable text under 500,000 characters.');
   return text;
  }
  throw Error('Google Docs access denied. Open the document to check sharing, then reconnect Docs with that same account or use the options below.');
 }
 if(response.status===404)throw Error('Document unavailable. Check the saved link and Google account.');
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
