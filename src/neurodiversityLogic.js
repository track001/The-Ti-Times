export const SCREENERS={
 aq:{name:'AQ-10 (Adult Autism)',url:'https://www.autismresearchcentre.com/content/uploads/2024/11/AQ10.pdf',source:'Autism Research Centre · AQ-10',count:10,threshold:6,options:['Definitely agree','Slightly agree','Slightly disagree','Definitely disagree'],guidance:'NICE recommends considering a comprehensive autism assessment at 6 or above, or when there is clinical concern regardless of the score.'},
 asrs:{name:'ASRS v1.1 (Adult ADHD)',url:'https://www.hcp.med.harvard.edu/ncs/ftpdir/adhd/6Q_ASRS_English.pdf',source:'WHO / Harvard National Comorbidity Survey · six-item screener',count:6,threshold:4,options:['Never','Rarely','Sometimes','Often','Very often'],guidance:'Four or more responses in the shaded ranges suggest that a fuller ADHD evaluation may be worthwhile.'}
};
export function screeningScore(id,answers){
 const form=SCREENERS[id];
 if(!form||answers.length!==form.count||answers.some(x=>!form.options.includes(x)))return null;
 return answers.reduce((sum,a,i)=>sum+Number(id==='aq'?([0,6,7,9].includes(i)?form.options.indexOf(a)<2:form.options.indexOf(a)>=2):form.options.indexOf(a)>=(i<3?2:3)),0);
}
