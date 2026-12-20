import React,{useState} from 'react';
import {Wrench,FileText,FilePenLine,FileStack,ScanText,Image,FileDiff,KeyRound,Braces,BookOpen,Calculator,Briefcase,Utensils,QrCode,Newspaper,Tv,Code2,Sigma} from 'lucide-react';
import './toolbelt/toolbelt.css';
const lazy=(load,key)=>React.lazy(()=>load().then(m=>({default:m[key]})));
const docs=()=>import('./toolbelt/Documents.jsx'),images=()=>import('./toolbelt/Images.jsx'),utils=()=>import('./toolbelt/Utilities.jsx'),online=()=>import('./toolbelt/Online.jsx');
const tools=[
 ['pdf','PDF editor','Annotate, sign, fill, merge, and split',FilePenLine,lazy(docs,'PDFStudio'),'Files & documents'],
 ['word','Word editor','Open and edit DOCX files',FileText,lazy(docs,'WordStudio'),'Files & documents'],
 ['convert','File converter','Convert, extract, and compress',FileStack,lazy(docs,'FileConverter'),'Files & documents'],
 ['ocr','OCR & searchable PDFs','Recognize scanned text',ScanText,lazy(images,'OCRStudio'),'Files & documents'],
 ['image','Image studio','Convert, resize, and remove solid backgrounds',Image,lazy(images,'ImageStudio'),'Files & documents'],
 ['compare','Document comparison','Compare original and revised text',FileDiff,lazy(utils,'CompareTool'),'Files & documents'],
 ['share','PDF sharing & QR','Create expiring links and QR codes',QrCode,lazy(online,'ShareTool'),'Files & documents'],
 ['dictionary','Word finder','Reverse dictionary and thesaurus',BookOpen,lazy(online,'WordFinder'),'Writing & research'],
 ['articles','Open article finder','Find open-access research and related news',Newspaper,lazy(online,'OpenArticles'),'Writing & research'],
 ['markdown','Markdown editor','Write and preview Markdown',Code2,lazy(utils,'MarkdownTool'),'Writing & research'],
 ['latex','LaTeX math editor','Preview and export equations',Sigma,lazy(utils,'LatexTool'),'Writing & research'],
 ['json','JSON formatter','Validate, format, and minify',Braces,lazy(utils,'JSONTool'),'Everyday utilities'],
 ['password','Password generator','Create random passwords locally',KeyRound,lazy(utils,'PasswordTool'),'Everyday utilities'],
 ['units','Unit converter','Convert measurements and data',Calculator,lazy(utils,'UnitTool'),'Everyday utilities'],
 ['jobs','Job watch','Monitor matching roles and employer boards',Briefcase,lazy(online,'JobWatch'),'Everyday utilities'],
 ['recipe','Recipe reader','Extract recipes and check off ingredients',Utensils,lazy(online,'RecipeReader'),'Everyday utilities'],
 ['tv','Live television','Watch public broadcaster streams',Tv,lazy(online,'TVPlayer'),'Everyday utilities']
];
export default function Toolbelt(props){const [open,O]=useState(false),[selected,S]=useState(null),[query,Q]=useState('');const active=tools.find(t=>t[0]===selected);const matches=tools.filter(t=>(t[1]+' '+t[2]).toLowerCase().includes(query.toLowerCase()));const Active=active?.[4];return <section className="panel tb-shell" aria-label="Toolbelt"><div className="tb-head"><div><h2><Wrench size={20} aria-hidden="true"/> Toolbelt</h2><p className="tb-muted">Free browser tools for documents, writing, research, and everyday tasks.</p></div><button type="button" aria-expanded={open} onClick={()=>O(v=>!v)}>{open?'Collapse Toolbelt':'Open Toolbelt'}</button></div>{open&&<div className="tb-content">{!active?<><label className="tb-field">Find a tool<input value={query} onChange={e=>Q(e.target.value)} placeholder="PDF, OCR, recipes, jobs…"/></label>{[...new Set(matches.map(t=>t[5]))].map(group=><section key={group} className="tb-group"><h3>{group}</h3><div className="tb-tool-grid">{matches.filter(t=>t[5]===group).map(([id,title,description,Icon])=><button type="button" key={id} onClick={()=>S(id)} className="tb-tool"><Icon size={21} aria-hidden="true"/><span><strong>{title}</strong><small>{description}</small></span></button>)}</div></section>)}{!matches.length&&<p>No matching tools.</p>}</>:<div className="tb-workspace" key={selected}><div className="tb-head"><div><h3>{active[1]}</h3><p className="tb-small">Download or copy your work before leaving this tool.</p></div><button onClick={()=>S(null)}>All tools</button></div><React.Suspense fallback={<p role="status">Loading tool…</p>}><Active {...props}/></React.Suspense></div>}</div>}</section>}
