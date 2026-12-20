// Shared authenticated endpoint admission control. Fail closed on quota-service errors.
export async function authorizeBudget(base,key,authorization,endpoint,request=fetch){
 if(!base||!key||!authorization)return 503;
 try{
  const r=await request(base+'/rest/v1/rpc/newspaper_endpoint_budget',{
   method:'POST',headers:{Authorization:authorization,apikey:key,'Content-Type':'application/json'},
   body:JSON.stringify({p_endpoint:endpoint}),redirect:'error',signal:AbortSignal.timeout(5000)
  });
  if(!r.ok)return r.status===401||r.status===403?r.status:503;
  const result=await r.json();
  return [200,400,403,429].includes(result)?result:503;
 }catch{return 503}
}

