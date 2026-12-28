import React from 'react';
import {accountStorage,getAccountSnapshot} from './accountStorage.js';
const KEY='ti-learning-sections-v1',GUEST_KEY='ti-learning-sections-v1:guest';
const Context=React.createContext({show:false,setDefault:()=>{},busy:false,error:''});
function initial(owner){try{return (owner?accountStorage.getItem(KEY):localStorage.getItem(GUEST_KEY))==='on'}catch{return false}}
export function LearningSectionsProvider({children}){
 const auth=getAccountSnapshot(),owner=auth.state==='signed-in'&&!auth.diningOnly?auth.user?.id:null;
 const [show,setShow]=React.useState(()=>initial(owner)),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const pending=React.useRef(false);
 async function setDefault(value){
  if(pending.current||show===value)return;
  pending.current=true;setBusy(true);setError('');
  try{
   if(owner){if(!await accountStorage.setItem(KEY,value?'on':'off'))throw Error('Save failed');if(getAccountSnapshot().user?.id!==owner)return}
   else localStorage.setItem(GUEST_KEY,value?'on':'off');
   setShow(value);
  }catch{setError('Could not save your learning preference. Try again.')}finally{pending.current=false;setBusy(false)}
 }
 return <Context.Provider value={{show,setDefault,busy,error}}>{children}</Context.Provider>
}
export function LearningSectionsPreference(){
 const {show,setDefault,busy,error}=React.useContext(Context);
 return <div className="learning-sections-preference"><label><input type="checkbox" checked={show} disabled={busy} onChange={e=>setDefault(e.target.checked)}/> Show learning sections by default</label><small>Why It Matters, Think It Through, and Plain-Language Terms. Change any article independently.</small>{error&&<small role="alert">{error}</small>}</div>
}
export function LearningSections({children}){
 const {show}=React.useContext(Context),[override,setOverride]=React.useState(null);
 const id=React.useId();
 React.useEffect(()=>setOverride(null),[show]);
 const visible=override??show;
 return <div className="article-learning-sections"><label className="article-learning-toggle" title="Show or hide Why It Matters, Think It Through, and Plain-Language Terms for this article only"><input type="checkbox" checked={visible} aria-controls={id} onChange={e=>setOverride(e.target.checked)}/><span>Learning sections <small>· this article</small></span></label><div id={id} hidden={!visible}>{visible&&children}</div></div>
}
