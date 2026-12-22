import React,{useState} from 'react';
export function FileInput({label,accept,multiple=false,onChange,disabled}){return <label className="tb-field">{label}<input type="file" accept={accept} multiple={multiple} disabled={disabled} onChange={e=>{onChange(Array.from(e.target.files||[]));e.target.value=''}}/></label>}
export function Field({label,children}){return <label className="tb-field">{label}{children}</label>}
export function Status({children,error=false}){return children?<p className={'tb-status'+(error?' tb-error':'')} role={error?'alert':'status'}>{children}</p>:null}
export function useTask(){const [busy,B]=useState(false),[message,M]=useState(''),[error,E]=useState(false);const running=React.useRef(false);const run=async fn=>{if(running.current)return;running.current=true;B(true);M('');E(false);try{await fn(M)}catch(e){E(true);M(e?.message||'Unable to finish this task.')}finally{running.current=false;B(false)}};return {busy,message,error,run,setMessage:M}}
export function Copy({value,label='Copy'}){const [status,S]=useState('');return <><button type="button" disabled={!value} onClick={async()=>{try{await navigator.clipboard.writeText(value);S('Copied.')}catch{S('Copy unavailable. Select the text manually.')}}}>{label}</button>{status&&<span role="status" className="tb-small">{status}</span>}</>}
export function Actions({children}){return <div className="tb-actions">{children}</div>}

// Ignore late file results after changing tools or accounts.
export function useLocalDownload(send){
 const active=React.useRef(true);
 React.useLayoutEffect(()=>{active.current=true;return()=>{active.current=false}},[]);
 return (...args)=>{if(active.current)return send(...args)};
}
