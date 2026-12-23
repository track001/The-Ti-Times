const RAW_HOST='raw.githubusercontent.com';
export const MARKDOWN_LIMIT=100000;
export function checkedLink(value){
 const u=new URL(value.trim());
 if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error('Use a public HTTPS link without credentials.');
 return u.href;
}
export function markdownURL(value){
 const u=new URL(checkedLink(value));let path=u.pathname;
 if(u.hostname==='github.com'){
  const parts=path.split('/');
  if(parts[3]!=='blob'||parts.length<6)throw Error('Use a GitHub file link or a raw Markdown URL.');
  path=[...parts.slice(0,3),...parts.slice(4)].join('/');
 }else if(u.hostname!==RAW_HOST)throw Error('URL imports currently support public GitHub Markdown files. Other sites: download a Markdown file and open it here.');
 if(u.search||u.hash||!(/\.(md|markdown|mdown|txt)$/i.test(path)))throw Error('Use a direct Markdown or text file URL, without query parameters.');
 return 'https://'+RAW_HOST+path;
}
export async function importMarkdown(value,signal,fetcher=fetch){
 const url=markdownURL(value);
 const response=await fetcher(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal});
 if(!response.ok)throw Error('The public file could not be opened ('+response.status+').');
 if(!/^(text\/(plain|markdown|x-markdown)|application\/octet-stream)(;|$)/i.test(response.headers.get('content-type')||''))throw Error('The link did not return a plain Markdown file.');
 if(Number(response.headers.get('content-length'))>MARKDOWN_LIMIT*4)throw Error('Choose a file under 100,000 characters.');
 const reader=response.body?.getReader();
 if(!reader)throw Error('Your browser cannot stream this file. Download it locally instead.');
 let size=0,text='';const decoder=new TextDecoder();
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MARKDOWN_LIMIT*4)throw Error('Choose a file under 100,000 characters.');text+=decoder.decode(value,{stream:true});if(text.length>MARKDOWN_LIMIT)throw Error('Choose a file under 100,000 characters.');}text+=decoder.decode()}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 if(text.length>MARKDOWN_LIMIT)throw Error('Choose a file under 100,000 characters.');
 return text;
}
export function markdownLink(label,url){
 const href=checkedLink(url).replaceAll('(','%28').replaceAll(')','%29');
 const title=(label.trim()||href).replace(/[\[\]\\]/g,'\\$&').replace(/[\r\n]+/g,' ');
 return '['+title+']('+href+')';
}
