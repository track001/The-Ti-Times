import React from 'react';
import {accountStorage,getAccountSnapshot,subscribeAccount} from './accountStorage.js';
import {displayProse} from './editorialTypography.js';
import {sampleAnswer} from './articleReflection.js';
const prefix='ti-article-review-';
function keyFor(text){let h=2166136261;for(const ch of text){h=Math.imul(h^ch.charCodeAt(0),16777619)}return prefix+(h>>>0).toString(36)}
export default function ThinkThrough({title='',id='',question,context='',answer,evidence,editorial=false}){
 const account=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot),owner=account.user?.id||'',key=keyFor((id||title)+'|'+question);
 const [rev,setRev]=React.useState(0),[busy,setBusy]=React.useState(false);
 React.useEffect(()=>{const change=()=>setRev(v=>v+1);window.addEventListener('desk-status',change);return()=>window.removeEventListener('desk-status',change)},[]);
 const signed=account.state==='signed-in',reviewed=signed&&accountStorage.getItem(key)==='reviewed',count=signed?accountStorage.keys(prefix).length:0;
 return <details className="article-question"><summary><strong>Think it through:</strong></summary>{evidence}<p>{displayProse(question)}</p>
 <details key={owner+'|'+key} className="article-answer"><summary>Reveal a possible answer</summary><p>{!editorial&&<strong>One way to think about it: </strong>}{displayProse(answer||sampleAnswer(question,context,title))}</p><small>{editorial?'Editorial analysis, not an additional reported finding.':'This is a suggested learning response, not a definitive answer or verified article finding.'}</small>
 <div className="article-review-controls">{signed?<><button disabled={busy||reviewed} onClick={async()=>{setBusy(true);try{await accountStorage.setItem(key,'reviewed');setRev(v=>v+1)}finally{setBusy(false)}}}>{reviewed?'Reviewed':'Mark as reviewed'}</button><small>{count} prompts reviewed on this newspaper</small></>:<small>Sign in to track your reviewed prompts privately.</small>}</div></details></details>
}
