const spotify=/^[A-Za-z0-9]{22}$/;
const youtube=/^[A-Za-z0-9_-]{11}$/;
export function entryFromKey(key,label='',artist='',note=''){
 if(typeof key!=='string')return null;
 const [provider,id,...rest]=key.split(':');if(rest.length)return null;
 if(provider==='spotify'&&spotify.test(id))return {key,label,artist,note,provider:'Spotify',href:'https://open.spotify.com/track/'+id,embed:'https://open.spotify.com/embed/track/'+id+'?utm_source=generator&theme=0'};
 if(provider==='youtube'&&youtube.test(id))return {key,label,artist,note,provider:'YouTube',href:'https://www.youtube.com/watch?v='+id,embed:'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1'};
 return null;
}
export function parseLink(value){
 const input=value.trim();
 if(/^spotify:track:/.test(input))return entryFromKey('spotify:'+input.slice(14));
 let u;try{u=new URL(input)}catch{return null}
 if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 const parts=u.pathname.split('/').filter(Boolean);
 if(u.hostname==='open.spotify.com'){
   if(/^intl-[a-z]{2}$/i.test(parts[0]))parts.shift();
   if(parts[0]==='embed')parts.shift();
   if(parts.length===2&&parts[0]==='track')return entryFromKey('spotify:'+parts[1]);
 }
 if(['www.youtube.com','youtube.com','m.youtube.com','music.youtube.com','www.youtube-nocookie.com'].includes(u.hostname)){
   if(u.pathname==='/watch')return entryFromKey('youtube:'+u.searchParams.get('v'));
   if(parts.length===2&&['shorts','embed','live'].includes(parts[0]))return entryFromKey('youtube:'+parts[1]);
 }
 if(u.hostname==='youtu.be'&&parts.length===1)return entryFromKey('youtube:'+parts[0]);
 return null;
}
export function parseDrafts(drafts){
 if(!Array.isArray(drafts)||drafts.length>3)throw Error('Choose up to three songs.');
 const keys=[],labels=[],artists=[],notes=[];
 for(const d of drafts){
   const link=d.link.trim(),label=d.label.trim(),artist=(d.artist||'').trim(),note=(d.note||'').trim();
   if(!link&&!label&&!artist&&!note)continue;
   const entry=parseLink(link);
   if(!entry)throw Error('Enter a valid Spotify track or YouTube video link.');
   if(keys.includes(entry.key))throw Error('Each song needs a different link.');
   if(label.length>100||artist.length>120||note.length>240)throw Error('Use up to 100 characters for each title, 120 for the artist, and 240 for the note.');
   keys.push(entry.key);labels.push(label);artists.push(artist);notes.push(note);
 }
 return {keys,labels,artists,notes};
}
export function publicEntries(row){
 return (row?.track_keys||[]).slice(0,3).map((key,i)=>entryFromKey(key,row?.track_labels?.[i]||'',row?.track_artists?.[i]||'',row?.track_notes?.[i]||'')).filter(Boolean);
}
