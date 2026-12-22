// Read text only. Never render uploaded markup or run TeX commands.
export async function readResume(file){
 if(!file||file.size>8*1024*1024)throw Error('size')
 const ext=file.name.split('.').at(-1).toLowerCase()
 if(ext==='tex'||ext==='txt')return file.text()
 if(ext==='docx'){
  const m=await import('mammoth')
  return (await (m.default||m).extractRawText({arrayBuffer:await file.arrayBuffer()})).value
 }
 if(ext!=='pdf')throw Error('format')
 const [pdf,worker]=await Promise.all([import('pdfjs-dist'),import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
 pdf.GlobalWorkerOptions.workerSrc=worker.default
 const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true,disableAutoFetch:true})
 try{
  const doc=await task.promise
  if(doc.numPages>30)throw Error('pages')
  const pages=[]
  for(let i=1;i<=doc.numPages;i++){
   const page=await doc.getPage(i),text=await page.getTextContent()
   pages.push(text.items.map(t=>t.str||'').join(' '))
   page.cleanup()
  }
  return pages.join('\n')
 }finally{await task.destroy()}
}
