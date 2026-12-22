// Public employer requests contain no saved search terms or account details.
export async function loadBoards(primary,reserves,fetchBoard){
 const jobs=[],direct=[],backup=[],missing=[],tried=new Set()
 async function attempt([id,company],target){
  if(tried.has(id))return
  tried.add(id)
  try{
   const data=await fetchBoard('https://boards-api.greenhouse.io/v1/boards/'+id+'/jobs')
   if(!Array.isArray(data?.jobs))throw Error('Invalid board response')
   const items=data.jobs.filter(j=>j?.title&&j.absolute_url).map(j=>({title:j.title,company,location:j.location?.name||'',url:j.absolute_url,source:'Employer live board',updated:j.updated_at}))
   jobs.push(...items)
   target.push(company)
  }catch{missing.push(company)}
 }
 await Promise.all(primary.map(row=>attempt(row,direct)))
 let index=0
 while(index<reserves.length&&direct.length+backup.length<primary.length){
  const batch=reserves.slice(index,index+primary.length-direct.length-backup.length)
  index+=batch.length
  await Promise.all(batch.map(row=>attempt(row,backup)))
 }
 return {jobs,direct,backup,missing}
}
