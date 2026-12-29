import React,{useEffect,useState} from 'react'
import {ExternalLink} from 'lucide-react'
import {getSharedRecipePDF} from './accountStorage.js'

const asLines=value=>Array.isArray(value)?value.map(v=>typeof v==='string'?v:JSON.stringify(v)):[]
export function archivedPDFBlob(value){
 if(typeof value!=='string'||value.length>400000||!value.startsWith('JVBERi0'))throw Error('Invalid PDF archive')
 const data=Uint8Array.from(atob(value),c=>c.charCodeAt(0))
 if(data.length<8||String.fromCharCode(...data.slice(0,5))!=='%PDF-')throw Error('Invalid PDF archive')
 return new Blob([data],{type:'application/pdf'})
}
export default function RecipePrintReader({recipe}){
 const [pdf,setPDF]=useState({url:'',status:'loading'})
 useEffect(()=>{
  let active=true,blobURL=''
  setPDF({url:'',status:'loading'})
  getSharedRecipePDF(recipe.id).then(value=>{
   if(!active)return
   if(!value){setPDF({url:'',status:'missing'});return}
   blobURL=URL.createObjectURL(archivedPDFBlob(value))
   setPDF({url:blobURL,status:'ready'})
  }).catch(()=>{if(active)setPDF({url:'',status:'error'})})
  return()=>{active=false;if(blobURL)URL.revokeObjectURL(blobURL)}
 },[recipe.id])
 const ingredients=asLines(recipe.ingredients),steps=asLines(recipe.steps)
 const timing=/^(About \d+ min\b|Serves \d+\b)/.test(steps[0]||'')?steps.shift():''
 const note=/^Serves \d+\b/.test(steps[0]||'')?steps.shift():''
 return <div className="recipe-print-preview">
  <div className="recipe-print-toolbar">
   <span>Private saved recipe</span>
   {pdf.status==='ready'?<a className="recipe-print-action" href={pdf.url} target="_blank" rel="noopener noreferrer">Open PDF in New Tab <ExternalLink size={15} aria-hidden="true"/></a>:<small role="status">{pdf.status==='loading'?'Loading archived PDF…':pdf.status==='missing'?'No PDF archived yet. The saved recipe is below.':'PDF unavailable. You can still read the saved recipe below.'}</small>}
  </div>
  <article className="recipe-print-paper" aria-label={recipe.title+' printer-friendly view'}>
   <header><h4>{recipe.title}</h4><p>{recipe.cuisine}{timing?' · '+timing:''}</p></header>
   <div className="recipe-print-columns">
    <section><h5>Ingredients</h5>{ingredients.length?<ul>{ingredients.map((item,i)=><li key={i}>{item}</li>)}</ul>:<p>No ingredients saved.</p>}</section>
    <section><h5>Method</h5>{note&&<p className="recipe-print-note">{note}</p>}{steps.length?<ol>{steps.map((item,i)=><li key={i}>{item}</li>)}</ol>:<p>No cooking instructions saved.</p>}</section>
   </div>
  </article>
 </div>
}
