import React from 'react';
import {isReleaseAssetError,freshEditionUrl} from './releaseRecovery.js';
export function ReleaseRecovery(){
 return <section className="panel" role="status" style={{padding:20,margin:'12px 0'}}>
  <h2>This section needs a fresh edition</h2>
  <p>A newspaper update or a temporary network interruption prevented its files from loading. Your saved account data is unchanged. Refreshing may discard unfinished, unsaved work in this tab.</p>
  <a href={freshEditionUrl(window.location)} className="button">Load fresh edition</a>
 </section>;
}
export function releaseLazy(loader){
 return React.lazy(()=>loader().catch(error=>{
  if(!isReleaseAssetError(error))throw error;
  return {default:ReleaseRecovery};
 }));
}
