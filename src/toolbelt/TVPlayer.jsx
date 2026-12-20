import React,{useEffect,useRef,useState} from 'react';
import {Field,Status,Actions} from './Common.jsx';
import {TV_CHANNELS} from './logic.js';

const messages={
 loading:'Connecting to the broadcaster…',
 ready:'Stream ready. Tap Play with sound to watch.',
 buffering:'Buffering the live stream…',
 playing:'Playing live',
 paused:'Playback paused.',
 error:'The stream did not start. Try reconnecting or choose an alternate feed.'
};

function StreamPlayer({channel,source,sourceIndex,sourceCount,onRetry,onAlternate,onClose}){
 const video=useRef(null),control=useRef(null);
 const [phase,setPhase]=useState('loading'),[muted,setMuted]=useState(true),[detail,setDetail]=useState('');
 useEffect(()=>{
  const el=video.current;if(!el)return;
  let disposed=false,engine=null,timer=null,started=false,transport='',transitioning=false,triedHls=false,failed=false;
  const update=(state,description='')=>{if(!disposed){setPhase(state);setDetail(description)}};
  const stopTimer=()=>{if(timer){clearTimeout(timer);timer=null}};
  const fail=(description)=>{
   if(disposed||failed)return;failed=true;stopTimer();
   try{engine?.stopLoad();el.pause()}catch{}
   update('error',description);
  };
  const watchdog=()=>{if(timer)return;timer=setTimeout(()=>{timer=null;const reason='The broadcaster did not deliver playable video within 20 seconds.';if(transitioning&&transport==='hls')fail(reason);else recover(reason)},20000)};
  const start=()=>{
   if(disposed||failed)return;
   // Autoplay begins muted so mobile browsers can start loading without waiting for a second tap.
   // An explicit Play with sound tap later runs directly in the user's gesture.
   const attempt=el.play();
   attempt?.catch(err=>{
    if(disposed||failed||transitioning||err?.name==='AbortError')return;
    if(err?.name==='NotAllowedError'){stopTimer();update('ready','Playback requires a tap.')}
    else if(err?.name==='NotSupportedError')recover('This playback method could not open the stream.');
    else update('ready','Tap Play with sound to start playback.');
   });
  };
  async function attachHls(){
   if(disposed||triedHls)return;triedHls=true;transitioning=true;transport='hls';
   try{el.pause();el.removeAttribute('src');el.load();const {default:Hls}=await import('hls.js');
    if(disposed)return;
    if(!Hls.isSupported()){transitioning=false;fail('This browser could not play the broadcaster’s HLS video.');return}
    engine=new Hls({enableWorker:true,startLevel:0,capLevelToPlayerSize:true,backBufferLength:30});
    engine.on(Hls.Events.MEDIA_ATTACHED,()=>{if(!disposed&&!failed)engine.loadSource(source)});
    engine.on(Hls.Events.MANIFEST_PARSED,()=>{if(!disposed&&!failed){transitioning=false;start()}});
    engine.on(Hls.Events.ERROR,(_,event)=>{
     if(disposed||failed||!event.fatal)return;
     const code=event.response?.code;
     fail(code===403||code===451?'The broadcaster denied access to this stream. It may be region-restricted.':'The broadcaster connection or video format failed. Try reconnecting or an alternate feed.');
    });
    watchdog();engine.attachMedia(el);
   }catch{transitioning=false;fail('The browser could not initialize the streaming player.')}
  }
  function recover(description){
   if(disposed||failed||transitioning)return;
   if(transport==='native'&&!triedHls){stopTimer();update('loading','Trying a second playback method…');attachHls()}
   else fail(description);
  }
  const onCanPlay=()=>{if(!disposed&&!failed&&!started&&el.paused){stopTimer();update('ready')}};
  const onPlaying=()=>{if(disposed||failed)return;started=true;stopTimer();update('playing')};
  const onTime=()=>{if(!disposed&&!failed&&!started&&!el.paused&&el.readyState>=2&&el.videoWidth>0){started=true;stopTimer();update('playing')}};
  const onWaiting=()=>{if(disposed||failed||transitioning||el.paused)return;update(started?'buffering':'loading');watchdog()};
  const onPause=()=>{if(disposed||failed||transitioning)return;if(started){stopTimer();update('paused')}};
  const onVolume=()=>{if(!disposed)setMuted(el.muted)};
  const onError=()=>{if(!disposed&&!transitioning&&!failed)recover('The stream could not be decoded or reached.')};
  const listeners={canplay:onCanPlay,playing:onPlaying,timeupdate:onTime,waiting:onWaiting,stalled:onWaiting,pause:onPause,volumechange:onVolume,error:onError};
  for(const [event,handler] of Object.entries(listeners))el.addEventListener(event,handler);
  el.muted=true;el.defaultMuted=true;el.playsInline=true;
  control.current={play(){
   if(failed||disposed)return;
   el.muted=false;setMuted(false);if(!el.paused&&el.readyState>=2){stopTimer();update('playing');return}update('loading');watchdog();start();
  }};
  watchdog();
  if(el.canPlayType('application/vnd.apple.mpegurl')){
   transport='native';el.src=source;el.load();start();
  }else attachHls();
  return()=>{disposed=true;control.current=null;stopTimer();for(const [event,handler] of Object.entries(listeners))el.removeEventListener(event,handler);engine?.destroy();el.pause();el.removeAttribute('src');el.load()};
 },[source]);
 return <section className="tb-tv-player" aria-label={channel.name+' playback'}>
  <div className="tb-tv-heading"><strong>{channel.name}</strong><small>{sourceCount>1?(sourceIndex===0?'Primary feed':'Alternate feed '+sourceIndex):'Broadcaster feed'}</small></div>
  <video ref={video} className="tb-video" aria-label={channel.name+' television player'} controls playsInline muted={muted} autoPlay preload="auto"/>
  <Status error={phase==='error'}>{messages[phase]}{detail?' '+detail:''}{phase==='playing'&&muted?' · Muted':''}</Status>
  <Actions>
   {phase!=='error'&&(phase!=='playing'||muted)&&<button type="button" onClick={()=>control.current?.play()}>{phase==='playing'?'Turn on sound':'Play with sound'}</button>}
   <button type="button" onClick={onRetry}>Reconnect</button>
   {sourceCount>1&&<button type="button" onClick={onAlternate}>{sourceIndex===0?'Try alternate feed':'Try next feed'}</button>}
   <button type="button" onClick={onClose}>Close player</button>
   <a href={channel.source} target="_blank" rel="noreferrer">Broadcaster website</a>
  </Actions>
 </section>
}

export default function TVPlayer(){
 const [channel,setChannel]=useState(null),[query,setQuery]=useState(''),[attempt,setAttempt]=useState(0),[sourceIndex,setSourceIndex]=useState(0);
 const sources=channel?[channel.url,...(channel.alternates||[])]:[];
 const visible=TV_CHANNELS.filter(c=>[c.name,c.country,c.language].join(' ').toLowerCase().includes(query.toLowerCase()));
 function select(c){setChannel(c);setSourceIndex(0);setAttempt(n=>n+1)}
 return <>
  <p className="tb-muted">Watch free public broadcaster streams in the newspaper. Select a channel to start muted, then turn on sound. Availability depends on the broadcaster and your connection.</p>
  {channel&&<StreamPlayer key={channel.name+':'+sourceIndex+':'+attempt} channel={channel} source={sources[sourceIndex]} sourceIndex={sourceIndex} sourceCount={sources.length} onRetry={()=>setAttempt(n=>n+1)} onAlternate={()=>{setSourceIndex(n=>(n+1)%sources.length);setAttempt(n=>n+1)}} onClose={()=>setChannel(null)}/>}
  <Field label="Find a channel"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name, country, or language"/></Field>
  <div className="tb-channel-grid">{visible.map(c=><button type="button" key={c.name} aria-pressed={channel?.name===c.name} onClick={()=>select(c)}><strong>{c.name}</strong><small>{c.country} · {c.language}</small></button>)}</div>
  {!visible.length&&<p className="tb-muted">No channels match your search.</p>}
 </>
}
