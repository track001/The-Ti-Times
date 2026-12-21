import React,{useEffect,useState} from 'react';
import {downloadFile} from './logic.js';
export default function ExportShelf({workspace}){
 const [entry,setEntry]=useState(null),[status,setStatus]=useState('');
 useEffect(()=>{function receive(e){if(e.detail?.blob instanceof Blob){setEntry(e.detail);setStatus('')}}window.addEventListener('toolbelt-export',receive);return()=>window.removeEventListener('toolbelt-export',receive)},[]);
 useEffect(()=>{setEntry(null);setStatus('')},[workspace]);
 if(!entry)return null;
 const file=new File([entry.blob],entry.name,{type:entry.blob.type||'application/octet-stream'});
 let canShare=false;try{canShare=!!navigator.share&&!!navigator.canShare?.({files:[file]})}catch{}
 const saveAs=async()=>{try{const handle=await window.showSaveFilePicker({suggestedName:entry.name});const writer=await handle.createWritable();await writer.write(entry.blob);await writer.close();setStatus('Saved to your chosen location.')}catch(e){if(e.name!=='AbortError')setStatus('Save As unavailable. Try downloading the file instead.')}};
 const share=async()=>{try{await navigator.share({files:[file]});setStatus('File passed to the selected share destination.')}catch(e){if(e.name!=='AbortError')setStatus('File sharing unavailable. Download it instead.')}};
 return <section className="tb-export-shelf" aria-label="Export options"><div><h4>Save your copy</h4><p className="tb-small">{entry.name} · {(entry.blob.size/1024).toFixed(1)} KB</p></div><div className="tb-actions"><button onClick={()=>downloadFile(entry.blob,entry.name)}>Download again</button>{typeof window.showSaveFilePicker==='function'&&<button onClick={saveAs}>Save as…</button>}{canShare&&<button onClick={share}>Share / Save to Files</button>}<a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noopener noreferrer">Open Google Drive</a><button onClick={()=>{setEntry(null);setStatus('')}}>Clear copy</button></div><p className="tb-small">Choose Files, iCloud Drive, or Google Drive in your device’s share sheet if available. Otherwise upload the downloaded copy in Drive. The newspaper does not upload it automatically.</p>{status&&<p role="status">{status}</p>}</section>;
}
