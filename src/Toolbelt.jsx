import {releaseLazy} from './releaseRecovery.jsx';
import {accountStorage,getAccountSnapshot,subscribeAccount} from './accountStorage.js';
import ExportShelf from './toolbelt/ExportShelf.jsx';
import React,{useEffect,useRef,useState} from 'react';
import {Wrench,FileText,FilePenLine,FileStack,ScanText,Image,FileDiff,KeyRound,Braces,BookOpen,Calculator,Briefcase,Utensils,QrCode,Newspaper,Code2,Sigma,Film,PenTool,Presentation,Table2,LayoutTemplate,AudioLines,Ruler} from 'lucide-react';
import './toolbelt/toolbelt.css';

const lazy=(load,key)=>releaseLazy(()=>load().then(m=>({default:m[key]})));
const docs=()=>import('./toolbelt/Documents.jsx'),images=()=>import('./toolbelt/Images.jsx'),utils=()=>import('./toolbelt/Utilities.jsx'),online=()=>import('./toolbelt/Online.jsx');
const qr=()=>import('./toolbelt/QRStudio.jsx');
const Craft=releaseLazy(()=>import('./toolbelt/CraftWorkspace.jsx'));
let prepared=false;
function prepareTools(){
 if(prepared)return;
 prepared=true;
 // Load modules only on opening Toolbelt. They do not mount tools or run searches.
 Promise.allSettled([docs(),images(),utils(),online(),qr(),import('./toolbelt/pdf.js').then(m=>m.pdfEngine()),import('tesseract.js')]).then(results=>{
  if(results.some(result=>result.status==='rejected'))prepared=false;
 });
}
const tools=[
 ['craft-photocraft','PhotoCraft','Layered photo editing, masks, typography, and PSD files.',Image,Craft,'Craft suite','photoshop photo image layers psd graphics'],
 ['craft-vectorcraft','VectorCraft','Draw logos, icons, and scalable vector illustrations.',PenTool,Craft,'Craft suite','illustrator vector svg paths logo art design'],
 ['craft-filmcraft','FilmCraft','Cut video, arrange clips, and work with audio.',Film,Craft,'Craft suite','premiere video edit movie timeline clips'],
 ['craft-pdfcraft','PdfCraft','Read, organize, annotate, and work with PDF documents.',FilePenLine,Craft,'Craft suite','acrobat pdf read merge organize protect'],
 ['craft-wordcraft','WordCraft','Create and edit rich documents, including DOCX.',FileText,Craft,'Craft suite','word docx document office formatting writing'],
 ['craft-deckcraft','DeckCraft','Make and edit slide presentations.',Presentation,Craft,'Craft suite','powerpoint pptx presentation slides deck'],
 ['craft-gridcraft','GridCraft','Work with spreadsheets, cells, and data.',Table2,Craft,'Craft suite','excel xlsx csv spreadsheet data table finance'],
 ['craft-figcraft','FigCraft','Design interface mockups and prototypes.',LayoutTemplate,Craft,'Craft suite','figma ui ux interface web app prototype'],
 ['craft-soundcraft','SoundCraft','Edit audio and arrange tracks.',AudioLines,Craft,'Craft suite','audition audio sound music recording mixing'],
 ['craft-cadcraft','CADCraft','Create technical drawings and CAD designs.',Ruler,Craft,'Craft suite','cad drafting engineering technical drawing architecture dxf'],
 ['qr','QR code maker','Create a free static QR code with colors, optional center icon, and printable PNG or SVG.',QrCode,releaseLazy(qr),'Sharing & QR','qrcode qr code generate maker logo icon url static free svg png print scorecard'],
 ['pdf','PDF editor','Edit visible text, fill forms, sign, and organize pages.',FilePenLine,lazy(docs,'PDFStudio'),'Files & documents','acrobat dochub edit replace text form signature combine rotate extract page'],
 ['word','Word editor','Write a document, revise DOCX text, and export to Word or PDF.',FileText,lazy(docs,'WordStudio'),'Files & documents','microsoft docx document text resume letter'],
 ['convert','File converter','Convert PDF, Word, text, and images, or compress a PDF.',FileStack,lazy(docs,'FileConverter'),'Files & documents','docx txt png jpeg jpg export compress transform reduce file size'],
 ['ocr','OCR & searchable PDFs','Turn scanned pages and photos into searchable text.',ScanText,lazy(images,'OCRStudio'),'Images & scanning','scan scanned image screenshot copy extract text recognition tesseract'],
 ['image','Image studio','Live color adjustments, resizing, and transparent PNG backgrounds.',Image,lazy(images,'ImageStudio'),'Images & scanning','transparent background maker remove opacity sharpness saturation tone jpg jpeg png webp transparent background photo compression'],
 ['compare','Document comparison','See added, removed, or changed text between two versions.',FileDiff,lazy(utils,'CompareTool'),'Files & documents','diff compare document revision versions text docx pdf'],
 ['share','PDF sharing & QR','Create an expiring PDF link or generate a QR code for any text or URL.',QrCode,lazy(online,'ShareTool'),'Sharing & QR','pdf to link qrcode qr code generate share upload url'],
 ['dictionary','Word finder','Describe a forgotten word, or find synonyms, rhymes, and antonyms.',BookOpen,lazy(online,'WordFinder'),'Writing & research','onelook reverse dictionary thesaurus vocabulary spelling word meaning'],
 ['articles','Open article finder','Find authorized free copies of research and related reporting.',Newspaper,lazy(online,'OpenArticles'),'Writing & research','open access research paper article title doi public source news'],
 ['markdown','Markdown editor','Draft formatted notes with a live preview, then save Markdown or HTML.',Code2,lazy(utils,'MarkdownTool'),'Writing & research','md readme github notes html formatting'],
 ['latex','LaTeX math editor','Preview equations, edit TeX documents, or open a project in Overleaf.',Sigma,lazy(utils,'LatexTool'),'Writing & research','tex math formula equation notation mathematical overleaf document compile'],
 ['json','JSON formatter','Format messy JSON, check its validity, or minify an API response.',Braces,lazy(utils,'JSONTool'),'Developer & security','json validate validator formatter minify pretty print api response'],
 ['password','Password generator','Generate strong random passwords locally, without uploading them.',KeyRound,lazy(utils,'PasswordTool'),'Developer & security','password passcode random secure credential'],
 ['units','Unit converter','Convert measurements, temperatures, data sizes, and more.',Calculator,lazy(utils,'UnitTool'),'Everyday & career','metric imperial feet meters inches pounds kilograms celsius fahrenheit bytes distance speed'],
 ['jobs','Job watch','Find matching openings by role and location, with optional background alerts.',Briefcase,lazy(online,'JobWatch'),'Everyday & career','first2apply career jobs employment hiring job alerts greenhouse openings push notifications background'],
 ['recipe','Recipe reader','Paste a recipe link, extract the steps, and check off ingredients.',Utensils,lazy(online,'RecipeReader'),'Everyday & career','justtherecipe cooking meal ingredient instructions recipe url']
];
const groups=['Files & documents','Images & scanning','Craft suite','Writing & research','Developer & security','Sharing & QR','Everyday & career'];
const palette={'Craft suite':'#b9c9ef','Files & documents':'#efb5ca','Images & scanning':'#8ddad0','Writing & research':'#c6b2ef','Developer & security':'#9ec8f6','Sharing & QR':'#f1ca8c','Everyday & career':'#a8daa1'};
const searchTerms=value=>value.toLowerCase().trim().split(/[^a-z0-9]+/).filter(term=>term&&!['to','a','an','the','and','for','of','in'].includes(term));
const searchable=t=>[t[1],t[2],t[5],t[6]].join(' ').toLowerCase();

export default function Toolbelt(props){
 const auth=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot);
 if(auth.state!=='signed-in'||!auth.user?.id||auth.diningOnly)return <section className="panel tb-shell" aria-label="Toolbelt"><h2>Toolbelt</h2><p role="status">Sign in with an eligible newspaper account to use the Toolbelt.</p></section>;
 return <SignedToolbelt key={auth.user.id} {...props}/>;
}
function SignedToolbelt(props){
 useEffect(prepareTools,[]);
 const fromPush=new URLSearchParams(window.location.search).get('jobwatch')==='1';
 const [open,O]=useState(true),[selected,S]=useState(fromPush?'jobs':null),[query,Q]=useState('');
 const auth=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot);const favKey='ti-toolbelt-favorites-v1';let favs=[];try{favs=JSON.parse(accountStorage.getItem(favKey)||'[]');if(!Array.isArray(favs))favs=[]}catch{}const [filter,F]=useState(''),[favNotice,N]=useState(''),[,setRevision]=useState(0);const favorite=async id=>{N(await accountStorage.setItem(favKey,JSON.stringify(favs.includes(id)?favs.filter(v=>v!==id):[...favs,id]))?'Favorites updated.':'Could not save favorite.');setRevision(v=>v+1)};
 const root=useRef(null),heading=useRef(null),searchInput=useRef(null),lastTool=useRef(null),navigate=useRef(fromPush);
 function clearPushLink(){const url=new URL(window.location.href);if(url.searchParams.has('jobwatch')){url.searchParams.delete('jobwatch');window.history.replaceState(null,'',url.href)}}
 const active=tools.find(t=>t[0]===selected),terms=searchTerms(query);
 const matches=tools.filter(t=>(!filter||t[5]===filter)&&terms.every(term=>searchable(t).includes(term))),Active=active?.[4];
 function choose(id){clearPushLink();lastTool.current=id;navigate.current=true;S(id)}
 const dirty=useRef(false);
 function allTools(){
   if(dirty.current&&!window.confirm('Leave this editor? Your working copy will close. Downloaded files are safe.'))return;
   dirty.current=false;clearPushLink();navigate.current=true;S(null)}
 function clearSearch(){Q('');searchInput.current?.focus()}
 
 useEffect(()=>{
   if(!open||!navigate.current)return;
   navigate.current=false;
   const target=selected?heading.current:root.current?.querySelector('[data-tool-id="'+lastTool.current+'"]')||searchInput.current;
   if(target){target.focus({preventScroll:true});target.scrollIntoView({block:selected?'start':'nearest',behavior:'auto'})}
 },[selected,open]);
 return <section ref={root} className="panel tb-shell" aria-label="Toolbelt">
   <div className="tb-head">
     <div><h2><Wrench size={20} aria-hidden="true"/> Toolbelt</h2><p className="tb-muted">Free browser tools for documents, creative work, writing, research, and everyday tasks.</p></div>
     
   </div>
   {open&&<div className="tb-content">{!active?<>
     <div className="tb-search"><label className="tb-field">Find a tool<input ref={searchInput} type="search" value={query} onChange={e=>Q(e.target.value)} placeholder="Try edit PDF, PhotoCraft, slides, or QR code" /></label>{query&&<button type="button" onClick={clearSearch} aria-label="Clear tool search">Clear</button>}</div>
     <label className="tb-field">Category<select value={filter} onChange={e=>F(e.target.value)}><option value="">All categories</option>{groups.map(g=><option key={g}>{g}</option>)}</select></label>{auth.state==='signed-in'&&favs.length>0&&<section className="tb-group" style={{'--tool-color':'#f0cd85'}}><h3>Favorites</h3><div className="tb-tool-grid">{matches.filter(t=>favs.includes(t[0])).map(([id,title,description,Icon])=><button key={id} type="button" className="tb-tool" onClick={()=>choose(id)}><Icon size={21}/><span className="tb-tool-copy"><strong>{title}</strong><small>{description}</small></span></button>)}</div></section>}{query.trim()&&<p className="tb-small" role="status">{matches.length} matching {matches.length===1?'tool':'tools'}</p>}
     {groups.filter(group=>matches.some(t=>t[5]===group)).map(group=><section key={group} className="tb-group" style={{'--tool-color':palette[group]}}>
       <h3>{group}</h3>
       <div className="tb-tool-grid">{matches.filter(t=>t[5]===group).map(([id,title,description,Icon])=><button type="button" key={id} data-tool-id={id} onClick={()=>choose(id)} className="tb-tool"><Icon size={21} aria-hidden="true"/><span className="tb-tool-copy"><strong>{title}</strong><small>{description}</small></span></button>)}</div>
     </section>)}
     {!matches.length&&<p className="tb-muted">No tools match. Try a shorter task or choose a suggested tool below.</p>}
     {!matches.length&&terms.length>0&&<div className="tb-group"><h3>Suggested tools</h3>{tools.map(t=>[t,terms.filter(word=>searchable(t).includes(word)).length]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([t])=><button key={t[0]} onClick={()=>choose(t[0])}>{t[1]}</button>)}<p className="tb-muted">External options: <a href="https://www.overleaf.com/" target="_blank" rel="noreferrer">Overleaf (LaTeX)</a> · <a href="https://www.photopea.com/" target="_blank" rel="noreferrer">Photopea (image editing)</a> · <a href="https://tools.pdf24.org/" target="_blank" rel="noreferrer">PDF24 (PDF utilities)</a>. Review their privacy and pricing before uploading files.</p></div>}{props.openStreaming&&(!terms.length||terms.some(word=>/^(iptv|tv|television|stream|streaming|live|netflix|hulu|youtube|prime)$/.test(word)))&&<button className="tb-streaming-shortcut" type="button" onClick={props.openStreaming}>Live television is in Streaming</button>}
   </>:<div className="tb-workspace" key={(auth.user?.id||auth.state)+selected} onInputCapture={e=>{
   if(['pdf','word','markdown','latex','json','image','ocr','compare'].includes(selected)&&e.target.type!=='file')dirty.current=true
 }}>
     <div className="tb-head tb-workspace-head"><div><h3 ref={heading} tabIndex={-1}>{active[1]}</h3><p className="tb-small">Download or copy your work before leaving this tool.</p></div><div className="tb-actions">{auth.state==='signed-in'&&<button type="button" aria-pressed={favs.includes(selected)} onClick={()=>favorite(selected)}>{favs.includes(selected)?'Remove favorite':'Save to favorites'}</button>}<button type="button" onClick={allTools} style={{border:"1px solid var(--tool-color, #e3c8a1)",color:"#fff7e9",background:"#443b32",boxShadow:"0 0 14px #e3c8a166, inset 0 0 8px #e3c8a133",fontWeight:700,minHeight:44,whiteSpace:"nowrap"}}>‹ Back to Tools</button></div><small role="status">{favNotice}</small></div>
     <React.Suspense fallback={<p role="status">Loading tool…</p>}><Active {...props} craftId={selected} openQuickTool={choose} markDirty={value=>{dirty.current=value}}/></React.Suspense><ExportShelf workspace={selected}/>
   </div>}</div>}
 </section>
}

