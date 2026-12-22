// A fixed path for the pinned standalone browser build keeps an open editor
// usable across feed releases whose JavaScript chunk names change.
let loading;
export function loadWordReader(){
 if(loading)return loading;
 const url=new URL(import.meta.env.BASE_URL+'toolbelt-ocr/mammoth-1.13.1.js',document.baseURI);
 loading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const fail=()=>{loading=null;script.remove();reject(Error('Word reader unavailable. Check your connection and try again. Your file is still on this device.'))};
  script.src=url.href;
  script.onload=()=>{if(typeof window.mammoth?.extractRawText==='function')resolve(window.mammoth);else fail()};
  script.onerror=fail;
  document.head.appendChild(script);
 });
 return loading;
}
