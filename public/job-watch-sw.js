// Intentionally does not intercept fetches or cache private newspaper pages.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let payload={};try{payload=event.data?.json()||{}}catch{}
 const title=String(payload.title||'Newspaper Job Watch').slice(0,100);
 const body=String(payload.body||'Open Job Watch to review your latest matches.').slice(0,200);
 event.waitUntil(self.registration.showNotification(title,{body,tag:payload.test?'jobwatch-test':'jobwatch-new',icon:new URL('job-watch-icon-192.png',self.registration.scope).href,data:{url:new URL('?jobwatch=1',self.registration.scope).href}}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const target=new URL('?jobwatch=1',self.registration.scope).href;
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const client=windows.find(c=>c.url.startsWith(self.registration.scope));
  if(client){try{await client.navigate(target);await client.focus();return}catch{}}
  await self.clients.openWindow(target);
 })());
});
