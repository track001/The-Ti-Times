import React from 'react';
export function isNewJob(job,now=new Date()){
 if(job?.manual||!/^\d{4}-\d{2}-\d{2}$/.test(job?.newSince||''))return false;
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(now);
 const age=(Date.parse(today+'T00:00:00Z')-Date.parse(job.newSince+'T00:00:00Z'))/86400000;
 return age>=0&&age<7;
}
export default function NewJobBadge({job}){
 if(!isNewJob(job))return null;
 return <span title={'New to this newspaper on '+job.newSince+'; not a source refresh date'} aria-label="Newly discovered job" style={{display:'inline-block',fontSize:10,fontWeight:800,letterSpacing:'.045em',lineHeight:'1.4',padding:'2px 5px',borderRadius:4,border:'1px solid #ef777a88',color:'#ff9398',background:'#58252d',verticalAlign:'middle',marginLeft:7}}>NEW</span>;
}
