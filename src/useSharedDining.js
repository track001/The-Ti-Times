import {useState,useEffect,useCallback,useRef,useSyncExternalStore} from 'react';
import {subscribeAccount,getAccountSnapshot,requireAccount,loadDiningAccess,loadSharedRestaurants,writeSharedRestaurant} from './accountStorage.js';
import {sharedDiningRecords,validDiningKey} from './sharedDiningLogic.js';

const initial={owner:null,status:'idle',saved:{},message:''};
// One server-side list, not a copy in each newspaper's local or private desk state.
export function useSharedDining(enabled,privateSaved,privateToggle) {
  const auth=useSyncExternalStore(subscribeAccount,getAccountSnapshot);
  const owner=auth.user?.id||null;
  const [view,setView]=useState(initial),[pending,setPending]=useState(null);
  const revision=useRef(0),mutating=useRef(false),mounted=useRef(false);
  const currentOwner=useRef(owner);currentOwner.current=owner;
  const isEnabled=useRef(enabled);isEnabled.current=enabled;
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;revision.current++}},[]);
  const refresh=useCallback(async({force=false}={})=>{
    if(!owner||!isEnabled.current||(!force&&mutating.current))return false;
    const ticket=++revision.current;
    const current=()=>mounted.current&&isEnabled.current&&currentOwner.current===owner&&ticket===revision.current;
    try {
      const member=await loadDiningAccess();
      const rows=member?await loadSharedRestaurants():[];
      if(!current())return false;
      setView({owner,status:member?'member':'private',saved:sharedDiningRecords(rows),message:''});
      return true;
    }catch{
      if(current())setView(old=>({owner,status:'error',saved:old.owner===owner?old.saved:{},message:'Unable to check the shared list. Refresh to reconnect.'}));
      return false;
    }
  },[owner]);
  useEffect(()=>{setPending(null)},[owner]);
  useEffect(()=>{
    if(!owner){setView(initial);return;}
    if(!enabled)return;
    refresh();
    const onVisible=()=>{if(document.visibilityState==='visible')refresh()};
    const timer=setInterval(onVisible,20000);
    document.addEventListener('visibilitychange',onVisible);
    window.addEventListener('focus',onVisible);
    return()=>{revision.current++;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);window.removeEventListener('focus',onVisible)};
  },[owner,enabled,refresh]);
  const status=!owner?'guest':view.owner===owner?view.status:'loading';
  const shared=status==='member';
  const saved=shared?view.saved:status==='private'||status==='guest'?privateSaved:{};
  const toggle=async(key,record)=>{
    if(status==='guest'){requireAccount();return;}
    if(status==='private'){privateToggle(key,record);return;}
    if(!shared||mutating.current||!validDiningKey(key))return;
    mutating.current=true;revision.current++;
    setPending(key);setView(old=>({...old,message:''}));
    try {
      // An explicit desired state makes concurrent saves idempotent.
      await writeSharedRestaurant(key,!view.saved[key]);
      if(!mounted.current||currentOwner.current!==owner||!isEnabled.current)return;
      const ok=await refresh({force:true});
      if(!ok&&mounted.current&&currentOwner.current===owner)setView(old=>({...old,message:'Change submitted. Refresh to confirm the shared list.'}));
    }catch{
      if(mounted.current&&currentOwner.current===owner)setView(old=>({...old,message:'Could not confirm the change. Refresh and try again.'}));
    }finally{mutating.current=false;if(mounted.current&&currentOwner.current===owner)setPending(null)}
  };
  return {status,shared,saved:saved||{},pending,toggle,refresh,message:view.owner===owner?view.message:'',blocked:!['member','private','guest'].includes(status)||!!pending};
}
