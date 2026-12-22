// Recognize a deployment-time dynamic module fetch failure, not arbitrary application errors.
export function isReleaseAssetError(error){
 const message=String(error?.message||error||'');
 return /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|loading chunk [\w-]+ failed|unable to preload css/i.test(message);
}
export function freshEditionUrl(location,now=Date.now()){
 const url=new URL(location.href);
 // A clean navigation must not replay OAuth credentials, hashes, or action parameters.
 url.search=''; url.hash=''; url.searchParams.set('editionRefresh',String(now));
 return url.pathname+url.search;
}
