import React,{useState,useRef,useEffect} from 'react';
import {Field,Actions,Status,FileInput,Copy,useTask} from './Common.jsx';
import {password,UNITS,convertUnits,download,checkFile,stem,latexDocument} from './logic.js';
import DOMPurify from 'dompurify';
import {diffLines} from 'diff';
import {marked} from 'marked';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import {pdfExtract,loadPDF} from './pdf.js';

export function PasswordTool(){const [length,L]=useState(24),[sets,S]=useState([true,true,true,true]),[out,O]=useState(''),task=useTask();const groups=['abcdefghijklmnopqrstuvwxyz','ABCDEFGHIJKLMNOPQRSTUVWXYZ','0123456789','!@#$%^&*()-_=+[]{}:;,.?'];return <><p className="tb-muted">Cryptographically random generation on your device. Passwords are not stored or sent anywhere.</p><Field label="Length"><input type="number" min="8" max="128" value={length} onChange={e=>L(+e.target.value)}/></Field>{['Lowercase','Uppercase','Numbers','Symbols'].map((n,i)=><label className="tb-check" key={n}><input type="checkbox" checked={sets[i]} onChange={e=>S(s=>s.map((v,j)=>j===i?e.target.checked:v))}/>{n}</label>)}<Actions><button onClick={()=>task.run(()=>O(password(length,groups.filter((_,i)=>sets[i]).join(''))))}>Generate password</button><Copy value={out}/></Actions><Field label="Generated password"><input className="tb-code" readOnly value={out} autoComplete="off"/></Field><Status error={task.error}>{task.message}</Status></>}
export function JSONTool(){const [value,V]=useState(''),task=useTask();const format=min=>task.run(status=>{const parsed=JSON.parse(value);V(JSON.stringify(parsed,null,min?0:2));status('Valid JSON.')});return <><FileInput label="Open JSON file" accept=".json,application/json" onChange={f=>f.length&&task.run(async()=>V(await checkFile(f[0],2e6).text()))}/><Field label="JSON"><textarea className="tb-code" rows={12} value={value} onChange={e=>V(e.target.value)} placeholder='{"key":"value"}'/></Field><Actions><button onClick={()=>format(false)}>Validate and format</button><button onClick={()=>format(true)}>Minify</button><Copy value={value}/><button disabled={!value} onClick={()=>task.run(()=>{JSON.parse(value);download(value,'formatted.json','application/json')})}>Download JSON</button></Actions><Status error={task.error}>{task.message}</Status></>}
export function UnitTool(){const [cat,C]=useState('Length'),[from,F]=useState('m'),[to,T]=useState('ft'),[amount,A]=useState('1');let result='',error='';try{if(amount.trim())result=Number(convertUnits(cat,Number(amount),from,to).toPrecision(12)).toLocaleString('en-US',{maximumSignificantDigits:12})}catch(e){error=e.message}return <><Field label="Measurement"><select value={cat} onChange={e=>{const v=e.target.value;C(v);const k=Object.keys(UNITS[v]);F(k[0]);T(k[1])}}>{Object.keys(UNITS).map(x=><option key={x}>{x}</option>)}</select></Field><Field label="Value"><input type="number" value={amount} onChange={e=>A(e.target.value)}/></Field><div className="tb-grid2"><Field label="From"><select value={from} onChange={e=>F(e.target.value)}>{Object.keys(UNITS[cat]).map(x=><option key={x}>{x}</option>)}</select></Field><Field label="To"><select value={to} onChange={e=>T(e.target.value)}>{Object.keys(UNITS[cat]).map(x=><option key={x}>{x}</option>)}</select></Field></div><div className="tb-result" role="status">{result?result+' '+to:error||'Enter a value'}</div><Copy value={result?result+' '+to:''}/></>}
async function comparisonText(file){checkFile(file,10*1024*1024);if(/\.pdf$/i.test(file.name))return pdfExtract(await (await loadPDF(file)).save());if(/\.docx$/i.test(file.name)){const m=await import('mammoth/mammoth.browser.js');return (await (m.default||m).extractRawText({arrayBuffer:await file.arrayBuffer()})).value}return file.text()}
export function CompareTool(){const [a,A]=useState(''),[b,B]=useState(''),[diff,D]=useState(null),task=useTask();return <><p className="tb-muted">Compare text, DOCX, or text-based PDF files line by line. This compares content, not layout or scanned images.</p><div className="tb-grid2">{[[a,A,'Original'],[b,B,'Revised']].map(([v,set,label])=><div key={label}><FileInput label={label+' file'} accept=".txt,.md,.docx,.pdf" onChange={f=>f.length&&task.run(async()=>{set(await comparisonText(f[0]));D(null)})}/><Field label={label+' text'}><textarea rows={7} value={v} onChange={e=>{set(e.target.value);D(null)}}/></Field></div>)}</div><button onClick={()=>task.run(()=>{if(a.length+b.length>400000)throw Error('Compare up to 400,000 characters at once.');D(diffLines(a,b,{timeout:3000})||[])})}>Compare documents</button><Status error={task.error}>{task.message}</Status>{diff&&<><p>{diff.filter(x=>x.added).reduce((n,x)=>n+x.count,0)} added lines · {diff.filter(x=>x.removed).reduce((n,x)=>n+x.count,0)} removed lines</p><pre className="tb-diff">{diff.map((x,i)=><span key={i} className={x.added?'tb-added':x.removed?'tb-removed':''}>{x.value}</span>)}</pre><button onClick={()=>download(diff.map(x=>x.value.split('\n').map(l=>(x.added?'+ ':x.removed?'- ':'  ')+l).join('\n')).join(''),'document-diff.txt','text/plain')}>Download comparison</button></>}</>}
export function MarkdownTool(){const [source,S]=useState('# Notes\n\nWrite in **Markdown**.');const html=DOMPurify.sanitize(marked.parse(source.slice(0,100000),{async:false}),{FORBID_TAGS:['img','iframe','video','audio','style','form'],FORBID_ATTR:['style'],ALLOWED_URI_REGEXP:/^(?:https:\/\/|#)/i});return <><Field label="Markdown source"><textarea className="tb-code" rows={10} value={source} onChange={e=>S(e.target.value)} maxLength={100000}/></Field><div className="tb-preview" aria-label="Markdown preview" dangerouslySetInnerHTML={{__html:html}}/><Actions><button onClick={()=>download(source,'notes.md','text/markdown')}>Download Markdown</button><button onClick={()=>download('<!doctype html><meta charset="UTF-8">'+html,'notes.html','text/html')}>Download HTML</button><Copy value={source}/></Actions></>}
export function LatexTool(){
 const [source,S]=useState(String.raw`\frac{d}{dx}x^2=2x`),[display,D]=useState(true),[mode,M]=useState('math'),[doc,Doc]=useState(null),task=useTask();
 const project=mode==='document'?(doc??latexDocument(source,display)):latexDocument(source,display);
 let html='',error='';
 if(mode==='math'){try{html=katex.renderToString(source,{displayMode:display,throwOnError:true,trust:false,maxExpand:500,maxSize:20,output:'htmlAndMathml'})}catch(e){error=e.message}}
 function switchMode(next){if(next==='document'&&doc===null)Doc(latexDocument(source,display));M(next)}
 return <>
   <p className="tb-muted">Preview equations locally, or prepare a complete LaTeX document for Overleaf.</p>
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
