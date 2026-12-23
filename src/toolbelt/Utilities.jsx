import SavedInputs from '../SavedInputs.jsx'
import {loadWordReader} from './wordReader.js';
import React,{useState,useRef,useEffect} from 'react';
import {Field,Actions,Status,FileInput,Copy,useTask} from './Common.jsx';
import {password,UNITS,convertUnits,download,checkFile,stem,latexDocument} from './logic.js';
import DOMPurify from 'dompurify';
import {diffLines,diffWordsWithSpace} from 'diff';
import {marked} from 'marked';
import {MARKDOWN_LIMIT,importMarkdown,markdownLink} from './markdownLogic.js';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import {pdfExtract,loadPDF} from './pdf.js';

export function PasswordTool(){const [length,L]=useState(24),[sets,S]=useState([true,true,true,true]),[out,O]=useState(''),task=useTask();const groups=['abcdefghijklmnopqrstuvwxyz','ABCDEFGHIJKLMNOPQRSTUVWXYZ','0123456789','!@#$%^&*()-_=+[]{}:;,.?'];return <><section className="lab-tip">
<strong>Bitwarden · generate, save, and autofill</strong>
<p>Use a different secret for each login. Bitwarden can keep those secrets in an encrypted vault. This newspaper cannot open your vault.</p>
<Actions><a className="lab-brand" href="https://bitwarden.com/password-generator/" target="_blank" rel="noreferrer">Open Bitwarden generator</a>
<a href="https://bitwarden.com/help/getting-started-browserext/" target="_blank" rel="noreferrer">Extension setup</a></Actions>
<div className="lab-steps">
<div><b>01 · Set up</b><p>Install the official extension, create or sign in to your account, and pin it. Choose a unique master passphrase. Enable two-step login and store your recovery code offline.</p></div>
<div><b>02 · Choose</b><p>In Generator, choose Password for a login you autofill. For a secret you type often, choose Passphrase and generate several random words. A passphrase is a secret. Encryption protects it inside the vault.</p></div>
<div><b>03 · Save and test</b><p>On the correct website, create a login in the extension. Generate the secret, finish changing it on the website, and save the matching login. Check the domain before autofilling.</p></div>
</div><a href="https://bitwarden.com/help/generator/" target="_blank" rel="noreferrer">Bitwarden generator guide</a></section>
<h4>Quick local generator</h4><p className="tb-small">This independent option works without a vault account. Copying places the secret on your clipboard. Save it in a password manager before leaving.</p><p className="tb-muted">Cryptographically random generation on your device. Passwords are not stored or sent anywhere.</p><Field label="Length"><input type="number" min="8" max="128" value={length} onChange={e=>{O("");L(+e.target.value)}}/></Field>{['Lowercase','Uppercase','Numbers','Symbols'].map((n,i)=><label className="tb-check" key={n}><input type="checkbox" checked={sets[i]} onChange={e=>{O('');S(s=>s.map((v,j)=>j===i?e.target.checked:v))}}/>{n}</label>)}<Actions><button onClick={()=>task.run(()=>O(password(length,groups.filter((_,i)=>sets[i]).join(''))))}>Generate password</button><Copy value={out}/></Actions><Field label="Generated password"><input className="tb-code" readOnly value={out} autoComplete="off"/></Field><Status error={task.error}>{task.message}</Status></>}
// Keep literal numbers, escaped strings, and key order intact.
function jsonLayout(value,spaces){
 JSON.parse(value);
 const tokens=value.match(/"(?:[^"\\]|\\.)*"|[{}\[\],:]|[^\s{}\[\],:"]+/g);
 if(!spaces)return tokens.join('');
 let depth=0,result='';
 const newline=()=>'\n'+' '.repeat(depth*spaces);
 for(let i=0;i<tokens.length;i++){
   const t=tokens[i];
   if(t==='{'||t==='['){
     result+=t;
     if(['}',']'].includes(tokens[i+1]))result+=tokens[++i];
     else {if(++depth>100)throw Error('Use compact mode for more than 100 levels.');result+=newline()}
   }else if(t==='}'||t===']'){depth--;result+=newline()+t}
   else result+=t===','?','+newline():t===':'?': ':t;
   if(result.length>5000000)throw Error('Formatted output exceeds 5 MB.');
 }
 return result;
}
export function JSONTool(){
 const [raw,R]=useState(''),[pretty,P]=useState(''),[indent,I]=useState(2),[error,E]=useState(''),[side,T]=useState(0),task=useTask();
 const value=side?pretty:raw;
 function change(v,from,n=indent){
   T(from);(from?P:R)(v);
   if(!v.trim()){if(!v){P('');R('');E('')}else E('Enter a JSON value.');return}
   try{const other=jsonLayout(v,from?0:n);(from?R:P)(other);E('')}
   catch(e){E((from?'Formatted':'Source')+' needs attention. '+e.message+' The other pane is paused.')}
 }
 return <>
 <div className="lab-tip"><strong>Read an API response</strong><p>Objects use braces and pair each double-quoted key with a value. Arrays use brackets. Try changing 18 to 30, then change true to false. Quotes turn a number or boolean into text.</p>
 <button onClick={()=>{if(!value||confirm('Replace this JSON with the example?'))change('{"device":"router","online":true,"latencyMs":18,"ports":[1,2],"note":null}',0)}}>Try a network example</button></div>
 <SavedInputs kind="json" label="JSON" value={value?{value}:null} title={value.slice(0,50)} restore={v=>change(v.value,0)}/><FileInput label="Open JSON file" accept=".json,application/json" onChange={f=>f.length&&task.run(async()=>change(await checkFile(f[0],2e6).text(),0))}/>
 <Actions><Field label="Indentation"><select disabled={!!error} value={indent} onChange={e=>{const n=+e.target.value;I(n);change(raw,0,n)}}><option value="2">2 spaces</option><option value="4">4 spaces</option></select></Field>
 <button disabled={!value||!!error} onClick={()=>change(jsonLayout(value,indent),0)}>Validate and format</button>
 <button disabled={!value||!!error} onClick={()=>change(jsonLayout(value,0),0)}>Minify</button></Actions>
 <Status error={!!error}>{error||(value?'Valid JSON · Both panes are editable':'Type in either pane. Use double quotes and omit trailing commas.')}</Status>
 <div className="tb-grid2 lab-pair">{[raw,pretty].map((v,i)=><div key={i}><Field label={i?'Formatted JSON':'JSON'}><textarea aria-label={i?"Formatted JSON":"JSON"} className="tb-code" rows={14} spellCheck={false} maxLength={5000000} value={v} onChange={e=>change(e.target.value,i)}/></Field><Copy value={v} label={i?'Copy formatted':'Copy source'}/></div>)}</div>
 <Actions><button disabled={!value||!!error} onClick={()=>download(jsonLayout(value,indent),'formatted.json','application/json')}>Download JSON</button></Actions>
 <Status error={task.error}>{task.message}</Status></>
}
function Formula({cat,from,to,amount,result}){
 const factors=UNITS[cat],base=Object.keys(factors)[0]
 const c={C:'x',F:'(x − 32) × 5/9',K:'x − 273.15'}[from]
 const y={C:'c',F:'c × 9/5 + 32',K:'c + 273.15'}[to]
 return <details className="unit-formula"><summary>Formula and variables</summary>
 <p>x is the input in {from}. y is the result in {to}.</p>
 {cat==='Temperature'?<p>c is the temperature in Celsius.<br/>c = {c}<br/>y = {y}</p>:<p>y = x × a ÷ b<br/>a = {factors[from]} {base} per {from}<br/>b = {factors[to]} {base} per {to}</p>}
 {result&&<strong>{amount} {from} ≈ {result} {to}</strong>}</details>
}
export function UnitTool(){const [cat,C]=useState('Length'),[from,F]=useState('m'),[to,T]=useState('ft'),[amount,A]=useState('1');let result='',error='';try{if(amount.trim())result=Number(convertUnits(cat,Number(amount),from,to).toPrecision(12)).toLocaleString('en-US',{maximumSignificantDigits:12})}catch(e){error=e.message}if(result.includes('∞')){result='';error='Result exceeds the supported numeric range.'}return <><Field label="Measurement"><select value={cat} onChange={e=>{const v=e.target.value;C(v);const k=Object.keys(UNITS[v]);F(k[0]);T(k[1])}}>{Object.keys(UNITS).map(x=><option key={x}>{x}</option>)}</select></Field><Field label="Value"><input type="number" value={amount} onChange={e=>A(e.target.value)}/></Field><div className="tb-grid2"><Field label="From"><select value={from} onChange={e=>F(e.target.value)}>{Object.keys(UNITS[cat]).map(x=><option key={x}>{x}</option>)}</select></Field><Field label="To"><select value={to} onChange={e=>T(e.target.value)}>{Object.keys(UNITS[cat]).map(x=><option key={x}>{x}</option>)}</select></Field></div><div className="tb-result" role="status">{result?result+' '+to:error||'Enter a value'}</div><Formula {...{cat,from,to,amount,result}}/><Copy value={result?result+' '+to:''}/></>}
async function comparisonText(file){checkFile(file,10*1024*1024);if(/\.pdf$/i.test(file.name))return pdfExtract(await (await loadPDF(file)).save());if(/\.docx$/i.test(file.name)){const m=await loadWordReader();return (await (m.default||m).extractRawText({arrayBuffer:await file.arrayBuffer()})).value}return file.text()}
function sideBySide(changes){
 const rows=[];let left=0,right=0;
 const lines=v=>v.replace(/\n$/,'').split('\n');
 for(let i=0;i<changes.length;i++){
   const x=changes[i],changed=x.removed||x.added;
   const a=x.added?[]:lines(x.value),b=x.removed?(changes[i+1]?.added?lines(changes[++i].value):[]):lines(x.value);
   for(let j=0;j<Math.max(a.length,b.length);j++){
     const parts=changed&&a[j]&&b[j]&&a[j].length+b[j].length<3000?diffWordsWithSpace(a[j],b[j],{timeout:20}):null;
     rows.push({changed,cells:[a[j],b[j]].map((v,k)=>v===undefined?null:{
       n:k?++right:++left,
       body:parts?parts.filter(p=>k?!p.removed:!p.added).map((p,h)=>p.added||p.removed?<mark key={h}>{p.value}</mark>:p.value):v
     })});
   }
 }
 return rows;
}
function Changes({diff}){
 const [only,O]=useState(false),[limit,L]=useState(300);
 const rows=React.useMemo(()=>sideBySide(diff),[diff]),shown=only?rows.filter(r=>r.changed):rows;
 return <>
 <Actions><strong>{diff.filter(x=>x.added).reduce((n,x)=>n+x.count,0)} added lines · {diff.filter(x=>x.removed).reduce((n,x)=>n+x.count,0)} removed lines</strong>
 <label className="tb-check"><input type="checkbox" checked={only} onChange={e=>O(e.target.checked)}/>Changes only</label></Actions>
 {!rows.some(r=>r.changed)&&<p>No differences found.</p>}
 <div className="lab-diff"><div><b>Original</b><b>Revised</b></div>
 {shown.slice(0,limit).map((row,i)=><div key={i}>{row.cells.map((c,k)=><div key={k} className={row.changed&&c?k?'gain tb-added':'loss tb-removed':''}>{c&&<><small>{c.n} {row.changed?k?'+':'−':''}</small><span>{c.body}</span></>}</div>)}</div>)}</div>
 {shown.length>limit&&<button onClick={()=>L(limit+300)}>Show more lines</button>}</>
}
export function CompareTool(){const [a,A]=useState(''),[b,B]=useState(''),[diff,D]=useState(null),task=useTask();return <><p className="tb-muted">Compare text, DOCX, or text-based PDF files line by line. This compares text and ignores line ending style and a single final newline. Scanned images need OCR.</p><div className="tb-grid2">{[[a,A,'Original'],[b,B,'Revised']].map(([v,set,label])=><div key={label}><FileInput label={label+' file'} accept=".txt,.md,.docx,.pdf" onChange={f=>f.length&&task.run(async()=>{set(await comparisonText(f[0]));D(null)})}/><Field label={label+' text'}><textarea rows={7} value={v} onChange={e=>{set(e.target.value);D(null)}}/></Field></div>)}</div><SavedInputs kind="comparison" label="comparison" value={a||b?{a,b}:null} title={(a||b).slice(0,50)} restore={v=>{A(v.a);B(v.b);D(null)}}/><button onClick={()=>task.run(()=>{if(a.length+b.length>400000)throw Error('Compare up to 400,000 characters at once.');if(!a&&!b)throw Error('Add text or open a file on at least one side.');const normalize=text=>text.replace(/\r\n?/g,'\n').replace(/([^\n])$/,'$1\n');const result=diffLines(normalize(a),normalize(b),{timeout:3000});if(!result)throw Error('Too many differences. Compare shorter sections.');D(result)})}>Compare documents</button><Status error={task.error}>{task.message}</Status>{diff&&<><Changes diff={diff}/><button onClick={()=>download(diff.map(x=>x.value.replace(/\n$/,'').split('\n').map(l=>(x.added?'+ ':x.removed?'- ':'  ')+l+'\n').join('')).join(''),'document-diff.txt','text/plain')}>Download comparison</button></>}</>}
function markdownFrom(node){
 if(node.nodeType===3)return node.data.replace(/([\\*_~\[\]<>])/g,'\\$1');
 const tag=node.nodeName,inner=Array.from(node.childNodes).map(markdownFrom).join('');
 const tick=String.fromCharCode(96);
 if(/^H[1-6]$/.test(tag))return '#'.repeat(+tag[1])+' '+inner.trim()+'\n\n';
 switch(tag){
 case 'BR':return '  \n';
 case 'DIV':case 'P':return inner+'\n\n';
 case 'B':case 'STRONG':return '**'+inner+'**';
 case 'I':case 'EM':return '*'+inner+'*';
 case 'DEL':case 'S':case 'STRIKE':return '~~'+inner+'~~';
 case 'A':return node.getAttribute('href')?'['+inner+']('+node.getAttribute('href')+')':inner;
 case 'PRE':return tick.repeat(3)+'\n'+node.textContent.trimEnd()+'\n'+tick.repeat(3)+'\n\n';
 case 'CODE':return tick+node.textContent+tick;
 case 'HR':return '\n---\n\n';
 case 'BLOCKQUOTE':return inner.trim().split('\n').map(x=>'> '+x).join('\n')+'\n\n';
 case 'LI':return inner.trim();
 case 'OL':case 'UL':return Array.from(node.children).map((item,i)=>(tag==='UL'?'- ':(i+1)+'. ')+markdownFrom(item).replace(/\n/g,'\n  ')).join('\n')+'\n\n';
 default:return inner;
 }
}
export function MarkdownTool(){
 const [source,S]=useState('# Notes\n\nWrite in **Markdown**.'),editor=useRef(),input=useRef(),visual=useRef(false),last=useRef('source');
 const [readOnly,R]=useState(false),[linkLabel,LL]=useState(''),[linkURL,LU]=useState(''),[importURL,IU]=useState(''),[message,M]=useState(''),[busy,B]=useState(false);
 const remote=useRef(null),version=useRef(0);
 useEffect(()=>()=>remote.current?.abort(),[]);
 function changeSource(value){version.current++;S(value)}
 function insertFragment(value){const el=input.current,a=el.selectionStart,b=el.selectionEnd;const next=source.slice(0,a)+value+source.slice(b);if(next.length>MARKDOWN_LIMIT){M('Document limit reached.');return}last.current='source';changeSource(next);el.focus();requestAnimationFrame(()=>el.setSelectionRange(a+value.length,a+value.length))}
 async function loadRemote(){if(busy)return;const rev=version.current;const ac=new AbortController();remote.current=ac;B(true);M('Importing public Markdown…');const timeout=setTimeout(()=>ac.abort(),15000);try{const text=await importMarkdown(importURL,ac.signal);if(ac.signal.aborted)return;if(rev!==version.current||!window.confirm('Replace the current document with this imported file?')){M('Import canceled. Your document is unchanged.');return}changeSource(text);M('Markdown imported.')}catch(e){if(!ac.signal.aborted)M(e.message+' You can also open a local Markdown file.');else M('Import timed out or was canceled.')}finally{clearTimeout(timeout);if(remote.current===ac){remote.current=null;B(false)}}}
 const html=DOMPurify.sanitize(marked.parse(source,{async:false}),{ALLOWED_TAGS:['p','br','strong','b','i','em','s','del','ul','ol','li','a','hr','h1','h2','h3','h4','h5','h6','blockquote','pre','code','table','thead','tbody','tr','th','td','input'],ALLOWED_ATTR:['href','type','checked','disabled'],ALLOWED_URI_REGEXP:/^(?:https:\/\/|#)/i});
 const complex=/<table|<img|!\[|^\s*[-*] \[[ x]\]/im.test(source)||html.includes('<table');
 useEffect(()=>{if(!visual.current){editor.current.innerHTML=html;editor.current.querySelectorAll('input').forEach(el=>{if(el.type!=='checkbox')el.remove();else el.disabled=true});editor.current.querySelectorAll('a[href]').forEach(el=>{el.target='_blank';el.rel='noopener noreferrer'})}visual.current=false},[source,html,readOnly]);
 const sync=()=>{
   const next=Array.from(editor.current.childNodes).map(markdownFrom).join('').trimEnd();
   if(next!==source){visual.current=true;changeSource(next)}
 };
 function apply(cmd,prefix,suffix='',block){
   if(last.current==='preview'&&!complex&&!readOnly){
     const el=editor.current;el.focus();
     document.execCommand(cmd,false,block||null);return;
   }
   const el=input.current,a=el.selectionStart,b=el.selectionEnd,start=block||cmd.includes('List')?source.lastIndexOf('\n',a-1)+1:a;
   const selected=source.slice(start,b)||(!block?'text':'');
   const replacement=block||cmd.includes('List')?selected.split('\n').map((s,i)=>(prefix==='1. '?i+1+'. ':prefix)+s.replace(/^(?:#{1,6} |[-*] |\d+\. |> )/,'')).join('\n'):prefix+selected+suffix;
   changeSource(source.slice(0,start)+replacement+source.slice(b));
   el.focus();requestAnimationFrame(()=>el.setSelectionRange(start+prefix.length,start+replacement.length-suffix.length));
 }
 return <>
 <details className="tb-details tb-markdown-options"><summary>Links, imports, and formatting</summary>
 <Field label="Link text"><input value={linkLabel} onChange={e=>LL(e.target.value)} placeholder="Link description"/></Field><Field label="Link URL"><input type="url" value={linkURL} onChange={e=>LU(e.target.value)} placeholder="https://…"/></Field><Actions><button disabled={!linkURL.trim()} onClick={()=>{try{insertFragment(markdownLink(linkLabel||source.slice(input.current.selectionStart,input.current.selectionEnd),linkURL));M('Link inserted. Switch to Read preview to open it.')}catch(e){M(e.message)}}}>Insert link</button></Actions>
 <Actions><button onClick={()=>insertFragment('\n- [ ] Task\n')}>Task list</button><button onClick={()=>insertFragment('\n```text\ncode\n```\n')}>Code block</button><button onClick={()=>insertFragment('\n| Column | Column |\n| --- | --- |\n| Value | Value |\n')}>Table</button></Actions>
 <FileInput label="Open Markdown file" accept=".md,.markdown,.txt,text/plain,text/markdown" onChange={async f=>{if(!f.length)return;const rev=version.current;try{if(f[0].size>MARKDOWN_LIMIT*4)throw Error('Choose a file under 100,000 characters.');const text=await f[0].text();if(text.length>MARKDOWN_LIMIT)throw Error('Choose a file under 100,000 characters.');if(rev===version.current&&window.confirm('Replace the current document?')){changeSource(text);M('File opened.')}}catch(e){M(e.message)}}}/>
 <Field label="Import from public GitHub URL"><input type="url" value={importURL} onChange={e=>IU(e.target.value)} placeholder="https://github.com/owner/repo/blob/main/README.md"/></Field><Actions><button disabled={busy||!importURL.trim()} onClick={loadRemote}>{busy?'Importing…':'Import URL'}</button>{busy&&<button onClick={()=>remote.current?.abort()}>Cancel import</button>}</Actions><p className="tb-small">Public GitHub Markdown files only. For other sites, download the file and open it locally. No newspaper identity or document contents are sent.</p>
 </details>{message&&<Status>{message}</Status>}
 <p className="tb-small">Type in either pane. Select words to format them. Visual edits normalize basic Markdown. Use source for tables, images, task lists, or advanced syntax.</p>
 <Actions><select aria-label="Paragraph style" value="" onChange={e=>{const tag=e.target.value;apply('formatBlock',tag==='p'?'':'#'.repeat(+tag[1])+' ','',tag)}}>
 <option disabled value="">Text style</option><option value="p">Normal text</option>{[1,2,3,4,5,6].map(n=><option key={n} value={'h'+n}>Heading {n}</option>)}</select>
 {['Bold','Italic','Strike','Bullets','Numbered','Quote'].map((label,i)=><button key={label} onMouseDown={e=>e.preventDefault()} onClick={()=>apply(...[['bold','**','**'],['italic','*','*'],['strikeThrough','~~','~~'],['insertUnorderedList','- '],['insertOrderedList','1. '],['formatBlock','> ','','blockquote']][i])}>{label}</button>)}</Actions>
 <div className="tb-grid2 lab-pair"><Field label="Markdown source"><textarea ref={input} aria-label="Markdown source" className="tb-code" rows={15} value={source} onFocus={()=>last.current='source'} onChange={e=>changeSource(e.target.value)} maxLength={MARKDOWN_LIMIT}/></Field>
 <div><Actions><button aria-pressed={readOnly} onClick={()=>R(v=>!v)}>{readOnly?'Enable visual editing':'Read preview (open links)'}</button></Actions><strong>{complex||readOnly?'Preview · edit in source':'Live preview · editable'}</strong><div className="tb-preview lab-paper tb-markdown-view"  ref={editor} role="textbox" aria-label="Markdown preview" aria-multiline="true" contentEditable={!complex&&!readOnly} suppressContentEditableWarning onFocus={()=>last.current='preview'} onInput={sync} onDrop={e=>e.preventDefault()} onPaste={e=>{if(!readOnly&&!complex){e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))}}}/></div></div>
 <SavedInputs kind="markdown" label="Markdown" value={source||importURL?{source,importURL}:null} title={source.slice(0,55)||importURL} restore={v=>{changeSource(v.source);IU(v.importURL)}}/><Actions><button onClick={()=>download(source,'notes.md','text/markdown')}>Download Markdown</button><button onClick={()=>download('<!doctype html><meta charset="UTF-8">'+html,'notes.html','text/html')}>Download HTML</button><Copy value={source}/></Actions></>
}
const report=String.raw`\documentclass[11pt]{article}
\usepackage{amsmath}
\title{Network latency after a routing change}
\author{Your name}
\date{\today}
\begin{document}
\maketitle
\begin{abstract}
In this illustrative lab, median round-trip time fell from 24 to 18 ms.
Repeat the test during peak traffic before changing production routing.
\end{abstract}
\section{Question}
Does a shorter route improve round-trip time to the same destination?
\section{Method}
Compare 30 probes per route, one second apart, using the same endpoints.
Record packet loss separately.
\section{Results}
Table~\ref{tab:times} summarizes the example data.
\begin{table}[h]
\centering
\begin{tabular}{lr}
Route & Median (ms) \\ \hline
Before & 24 \\
After & 18
\end{tabular}
\caption{Round-trip time by route}\label{tab:times}
\end{table}
\begin{equation}
\frac{24-18}{24}\times100\%=25\%.
\end{equation}
\section{Limitations and recommendation}
Traffic load could explain part of the change. Repeat at matched loads.
% Cite actual measurements and sources before publishing.
\end{document}`;
function Lessons({loadMath,loadReport}){
 return <section className="lab-tip">
 <a href="https://www.overleaf.com/learn/latex/Learn_LaTeX_in_30_minutes" target="_blank" rel="noreferrer" className="lab-brand"><svg aria-hidden="true" fill="#84ca69" width="22" height="22" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>Overleaf</title><path d="M22.3515.7484C19.1109-.5101 7.365-.982 7.3452 6.0266c-3.4272 2.194-5.6967 5.768-5.6967 9.598a8.373 8.373 0 0 0 13.1225 6.898 8.373 8.373 0 0 0-1.7668-14.7194c-.6062-.2339-1.9234-.6481-2.9753-.559-1.5007.9544-3.3308 2.9155-4.1949 4.8693 2.5894-3.082 7.5046-2.425 9.1937 1.2287 1.6892 3.6538-.9944 7.8237-5.0198 7.7998a5.4995 5.4995 0 0 1-4.1949-1.9328c-1.485-1.7483-1.8678-3.6444-1.5615-5.4975 1.057-6.4947 8.759-10.1894 14.486-11.6094-1.8677.989-5.2373 2.6134-7.5948 4.3837C18.015 9.1382 19.1308 3.345 22.3515.7484z"/></svg> Overleaf · Learn LaTeX</a>
 <details open><summary>Write your first equation</summary>
 <p>Try a pattern, then change a number in the editor. A backslash starts a command. Braces group everything that belongs together. The preview already uses math mode.</p>
 <div className="lab-steps">{[['01 · Powers and indices','x_{12}^{2}','Use _ for a subscript and ^ for a power. Try cubing x.'],['02 · Fractions','\\frac{18}{24}','The top group is divided by the bottom. Change 18 to 6.'],['03 · Roots','\\sqrt{x^2+y^2}','The entire group sits under the radical. Substitute 3 and 4.'],['04 · Signals','s(t)=A\\sin(2\\pi f t)','Use commands for Greek letters and functions. Double the frequency.']].map(([title,expr,tip])=><div key={title}><b>{title}</b><p>{tip}</p><button onClick={()=>loadMath(expr)}><code>{expr}</code></button></div>)}</div></details>
 <details><summary>Write a technical report</summary>
 <p><b>Lead with the result.</b> Name the change, measurement, and consequence. Replace “it ran faster” with “median latency fell from 24 to 18 ms.”</p>
 <p><b>Make it repeatable.</b> Use <code>{'\\section{Method}'}</code> for the setup, sample size, and controls. Use <code>{'\\(x^2\\)'}</code> in a sentence or an equation environment on its own line.</p>
 <p><b>Separate evidence from inference.</b> Give tables units and captions, add a label, and cite the table with <code>{'\\ref{tab:times}'}</code>. State a limitation and what you would test next.</p>
 <button onClick={loadReport}>Use sample report</button> <span className="tb-small">Replace the illustrative data before publishing. Compile in Overleaf.</span></details>
 </section>
}
export function LatexTool(){
 const [source,S]=useState(String.raw`\frac{d}{dx}x^2=2x`),[display,D]=useState(true),[mode,M]=useState('math'),[doc,Doc]=useState(null),task=useTask();
 const project=mode==='document'?(doc??latexDocument(source,display)):latexDocument(source,display);
 let html='',error='';
 if(mode==='math'){try{html=katex.renderToString(source,{displayMode:display,throwOnError:true,trust:false,maxExpand:500,maxSize:20,output:'htmlAndMathml'})}catch(e){error=e.message}}
 function switchMode(next){if(next==='document'&&doc===null)Doc(latexDocument(source,display));M(next)}
 return <>
   <p className="tb-muted">Preview equations locally, or prepare a complete LaTeX document for Overleaf.</p>
   <SavedInputs kind="tex" label="LaTeX" title={(mode==='math'?source:project).slice(0,60)} value={{source,mode,doc,display}} restore={v=>{S(v.source);M(v.mode);Doc(v.doc);D(v.display)}}/><Lessons loadMath={x=>{S(x);M('math')}} loadReport={()=>{if(doc===null||confirm('Replace your current document with the sample?')){Doc(report);M('document')}}}/>
   <Actions><button type="button" aria-pressed={mode==='math'} onClick={()=>switchMode('math')}>Math preview</button><button type="button" aria-pressed={mode==='document'} onClick={()=>switchMode('document')}>Full document</button></Actions>
   {mode==='math'?<>
     <Field label="LaTeX expression"><textarea className="tb-code" rows={6} maxLength={10000} value={source} onChange={e=>S(e.target.value)} spellCheck={false}/></Field>
     <label className="tb-check"><input type="checkbox" checked={display} onChange={e=>D(e.target.checked)}/> Display math</label>
     <Status error>{error}</Status>{html&&<div className="tb-preview tb-math" aria-label="Equation preview" dangerouslySetInnerHTML={{__html:html}}/>}
     <Actions><Copy value={source} label="Copy equation"/><button type="button" onClick={()=>download(source,'equation.tex','text/plain')}>Download equation</button></Actions>
   </>:<>
     <p className="tb-muted">Edit the full TeX source here, or open an existing .tex file. Compile and edit the PDF in Overleaf. Math preview is for equations only.</p>
     <FileInput label="Open TeX file" accept=".tex,text/plain" onChange={files=>files.length&&task.run(async()=>{const text=await checkFile(files[0],400000).text();if(text.length>100000)throw Error('Open a TeX document up to 100,000 characters.');Doc(text)})}/>
     <Field label="Document source"><textarea className="tb-code" rows={14} maxLength={100000} value={project} onChange={e=>Doc(e.target.value)} spellCheck={false}/></Field>
     <Status error={task.error}>{task.message}</Status>
   </>}
   <section className="tb-subpanel tb-overleaf">
     <h4>Overleaf project</h4>
     <p className="tb-muted">Open a new project in your Overleaf account, with this source already filled in. The source stays on your device until you click Open in Overleaf. You may need to sign in; Overleaf's own free-plan limits apply.</p>
     <form action="https://www.overleaf.com/docs" method="post" target="_blank" rel="noopener noreferrer" className="tb-actions">
       <input type="hidden" name="snip" value={project}/>
       <button type="submit" disabled={!(mode==='math'?source:project).trim()}>Open in Overleaf</button>
     </form>
     <Actions><button type="button" disabled={!project.trim()} onClick={()=>download(project,'main.tex','text/plain')}>Download main.tex</button><Copy value={project} label="Copy full document"/></Actions>
   </section>
 </>
}
