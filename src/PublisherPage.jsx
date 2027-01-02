import React, {useState} from 'react';

// Load a publisher page only at the reader's request. Keep the local text available.
export default function PublisherPage({item}){
 const [opened,setOpened]=useState(false);
 let url;
 try { url=new URL(item.url); } catch { return null; }
 if(url.protocol!=='https:'||url.username||url.password||url.port||url.hostname==='news.google.com'||url.hostname===window.location.hostname)return null;
 if(/(^|\.)arxiv\.org$/i.test(url.hostname)){
  return item.abstractText?<details className="inline-publisher"><summary>Read the Abstract</summary><p style={{whiteSpace:'normal',lineHeight:1.6}}>{item.abstractText}</p></details>:null;
 }
 return <details className="inline-publisher" onToggle={e=>setOpened(e.currentTarget.open)}>
  <summary>View Publisher Page Here</summary>
  {opened&&<>
   <small>If {item.source||'the publisher'} blocks the preview, <a href={url.href} target="_blank" rel="noopener noreferrer">open the original in a new tab</a>.</small>
   <iframe title={'Publisher page for '+item.title} sandbox="" referrerPolicy="no-referrer" src={url.href} style={{display:'block',width:'100%',height:'65vh',border:0,background:'white',marginTop:8}}/>
  </>}
 </details>;
}
