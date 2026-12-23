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
 const response=await fetcher(endpoint,{method:'GET',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+token,Accept:'application/json'}});
 if(response.status===401||response.status===403)throw Error('Google Docs access is unavailable. Connect read-only Docs access or import a fresh text file.');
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
