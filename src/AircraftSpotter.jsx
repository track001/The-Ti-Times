import React,{useEffect,useId,useMemo,useRef,useState} from 'react';
import {geoOrthographic,geoPath,geoGraticule10} from 'd3-geo';
import {feature} from 'topojson-client';
import world from 'world-atlas/land-110m.json';
import {airport,AIRPORTS} from './flightTrackerLogic.js';
import {lookupNearbyAircraft} from './accountStorage.js';
import {coarseArea,sortPasses,miles,addObservedTrail} from './aircraftSpotterLogic.js';
const land=feature(world,world.objects.land);
const xy=a=>[a.lon,a.lat];
function SpotterRoute({aircraft,expanded=false}){
 const stops=aircraft?.route?.airports;
 if(!Array.isArray(stops)||stops.length<2)return <p className="ft-spot-route-unknown">Route unavailable</p>;
 const multi=stops.length>2;
 return <div className="ft-spot-route"><small>{multi?'Listed multi-stop route · current leg unknown':'Likely route · callsign match'}</small><strong>{stops.map(a=>a.code).join(' to ')}</strong>{expanded?<div className="ft-spot-route-stops">{stops.map((a,i)=><span key={a.code+'-'+i}>{a.code} · {a.name}{a.city&&a.city!==a.name?' ('+a.city+')':''}</span>)}</div>:<span>{stops.map(a=>a.city||a.name||a.code).join(' to ')}</span>}</div>;
}
const MAJOR_CITIES=[["Colorado Springs",38.8339,-104.8214],["Denver",39.7392,-104.9903],["Pueblo",38.2544,-104.6091],["Boulder",40.015,-105.2705],["Castle Rock",39.3722,-104.8561],["Monument",39.0917,-104.8728],["Fort Collins",40.5853,-105.0844],["Seattle",47.6062,-122.3321],["Tacoma",47.2529,-122.4443],["Bellevue",47.6101,-122.2015],["Chicago",41.8781,-87.6298],["Atlanta",33.749,-84.388],["Nashville",36.1627,-86.7816],["Rome",41.9028,12.4964],["Catania",37.5079,15.083],["Palermo",38.1157,13.3615],["Singapore",1.3521,103.8198],["Tokyo",35.6762,139.6503],["Paris",48.8566,2.3522],["London",51.5072,-0.1276],["New York",40.7128,-74.006],["Los Angeles",34.0522,-118.2437],["San Francisco",37.7749,-122.4194],["Dallas",32.7767,-96.797],["Houston",29.7604,-95.3698],["Miami",25.7617,-80.1918],["Boston",42.3601,-71.0589],["Phoenix",33.4484,-112.074],["Portland",45.5152,-122.6784],["Salt Lake City",40.7608,-111.891],["Las Vegas",36.1699,-115.1398],["Minneapolis",44.9778,-93.265],["Detroit",42.3314,-83.0458],["Washington DC",38.9072,-77.0369],["Toronto",43.6532,-79.3832],["Vancouver",49.2827,-123.1207],["Frankfurt",50.1109,8.6821],["Amsterdam",52.3676,4.9041],["Seoul",37.5665,126.978],["Honolulu",21.3099,-157.8581],["Sydney",-33.8688,151.2093]].map(([name,lat,lon])=>({name,lat,lon}));
function cityMarkers(point,globalView){const occupied=[];return MAJOR_CITIES.flatMap(city=>{const p=point(city);if(!p||Math.hypot(p[0]-190,p[1]-155)>121)return [];const w=city.name.length*4.1;const box=[p[0]+5,p[1]-10,p[0]+5+w,p[1]+2];if(box[2]>318||box[0]<56||occupied.some(b=>box[0]<b[2]+3&&box[2]+3>b[0]&&box[1]<b[3]+3&&box[3]+3>b[1]))return [];occupied.push(box);return [{...city,p}] }).slice(0,globalView?9:12)}
function SpotterMap({center,aircraft,selected,trails,globalView}){
 const clip=useId().replace(/:/g,''),active=aircraft.find(a=>a.callsign===selected);
 const focus=globalView&&active?active:center;
 const projection=geoOrthographic().rotate([-focus.lon,-focus.lat]).translate([190,155]).scale(globalView?139:139*53).clipAngle(globalView?90:2.2);
 const path=geoPath(projection);
 const point=a=>path({type:'Point',coordinates:xy(a)})?projection(xy(a)):null;
 const observer=point(center);const cities=cityMarkers(point,globalView);
 return <div className="ft-spot-map"><svg className="ft-globe" viewBox="0 0 380 310" role="img" aria-label={globalView?'Globe with selected aircraft’s observed path':'Local aircraft radar showing recent reported positions'}>
 <defs><radialGradient id={clip+'-ocean'}><stop offset="0%" stopColor="#304c62"/><stop offset="100%" stopColor="#102332"/></radialGradient><clipPath id={clip+'-cut'}><circle cx="190" cy="155" r="139"/></clipPath></defs>
 <circle cx="190" cy="155" r="139" fill={'url(#'+clip+'-ocean)'} stroke="#91afbf" strokeOpacity=".7"/>
 <g clipPath={'url(#'+clip+'-cut)'}><path d={path(land)||''} fill="#526e69" opacity=".58"/>
 {globalView?<path d={path(geoGraticule10())||''} stroke="#a6c0c8" strokeWidth=".45" strokeOpacity=".4" fill="none"/>:[46,92,138].map((r,i)=><g key={r}><circle cx="190" cy="155" r={r} stroke="#a6c0c8" strokeDasharray="3 5" strokeOpacity=".34" fill="none"/><text x={194+r*.66} y={151-r*.66} fontSize="8" fill="#c8d6d8">{(i+1)*22} nm</text></g>)}
 {cities.map(({name,p})=><g key={name} transform={'translate('+p.join(' ')+')'} pointerEvents="none" opacity=".62"><circle r="2.4" fill="#b6cfda"/><text x="5" y="-4" fill="#d6e5e9" stroke="#102332" strokeWidth="1.7" paintOrder="stroke" fontSize="8.5">{name}</text></g>)}
 {globalView&&active?.route?.airports?.length>1&&<g><path d={path({type:'LineString',coordinates:active.route.airports.map(xy)})||''} stroke="#99c9df" strokeWidth="1.7" strokeDasharray="2 5" fill="none"/>{active.route.airports.map((a,i)=>{const p=point(a);return p?<g key={a.code+'-'+i} transform={'translate('+p.join(' ')+')'}><circle r="3" fill="#99c9df" stroke="#13212a" strokeWidth="1"/><text x="5" y="-5" fill="#e4f3fa" stroke="#13212a" paintOrder="stroke" strokeWidth="2" fontSize="9">{a.code}</text></g>:null})}</g>}
 {aircraft.filter(a=>a.callsign===selected).map(a=><g key={a.callsign}>{trails[a.callsign]?.length>1&&<path d={path({type:'LineString',coordinates:trails[a.callsign].map(xy)})||''} stroke="var(--ft-accent)" strokeWidth="2.5" fill="none"/>}{a.projected&&<path d={path({type:'LineString',coordinates:[xy(a),xy(a.projected)]})||''} stroke="var(--ft-accent)" strokeWidth="1.8" strokeDasharray="4 4" fill="none"/>}</g>)}
 {observer&&<g transform={'translate('+observer.join(' ')+')'}><circle r="6" fill="#8fe8dc" opacity=".22"/><circle r="3" fill="#a9fcf0" stroke="#fff" strokeWidth="1"/>{!globalView&&<text x="7" y="12" fontSize="9" fill="#c8f9ef">Observer</text>}</g>}
 {aircraft.slice(0,15).map(a=>{const p=point(a);if(!p)return null;const focused=a.callsign===selected,rotation=Number.isFinite(a.track)?a.track:0;return <g key={a.callsign} transform={'translate('+p.join(' ')+')'}><circle r={focused?10:6} fill={focused?'var(--ft-accent)':'#c7e2e5'} opacity={focused ? .2 : .1}/><path d="M0 -7 L2 -1 L8 3 L8 5 L2 3 L2 7 L0 5 L-2 7 L-2 3 L-8 5 L-8 3 L-2 -1 Z" transform={'rotate('+rotation+')'} fill={focused?'var(--ft-accent)':'#dbe9ed'} opacity={focused?1:.78}/>{focused&&<text x="11" y="-8" fill="#fff" stroke="#11222f" strokeWidth="2" paintOrder="stroke" fontSize="10">{a.callsign}</text>}</g>})}
 </g>{[['N',190,12],['E',337,158],['S',190,307],['W',43,158]].map(([direction,x,y])=><text key={direction} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontWeight="700" fontSize="11" fill="#cce0e8">{direction}</text>)}</svg><small className="ft-muted">North up · faint labels mark selected cities{globalView?' on the visible globe':' relative to your chosen observer location'}.</small></div>
}
const descriptions={'Nearly overhead':'Within about five horizontal miles of the observer','Passing nearby soon':'Estimated closest approach on current heading','May have just passed':'Estimated recent close approach','Nearby':'Within the nearby feed coverage area'};
export default function AircraftSpotter({standalone=false}){
 const [open,setOpen]=useState(standalone),[airportCode,setAirportCode]=useState('COS'),[location,setLocation]=useState(null),[aircraft,setAircraft]=useState([]),[trails,setTrails]=useState({}),[selected,setSelected]=useState(''),[globalView,setGlobalView]=useState(false),[status,setStatus]=useState(''),[active,setActive]=useState(false),[busy,setBusy]=useState(false),[locating,setLocating]=useState(false),[tick,setTick]=useState(Date.now()),[refreshKey,setRefreshKey]=useState(0);
 const lastRequest=useRef(0),generation=useRef(0);
 const center=location||airport(airportCode);
 const sorted=useMemo(()=>sortPasses(aircraft,center,tick),[aircraft,center,tick]);
 const observed=sorted.find(a=>a.callsign===selected);
 const stop=()=>{generation.current++;setActive(false);setAircraft([]);setTrails({});setSelected('');setStatus('Spotter paused. No location is being queried.');setBusy(false)};
 function switchArea(code){generation.current++;setLocation(null);setAirportCode(code);setAircraft([]);setTrails({});setSelected('');setBusy(false);setStatus('Area changed. Choose Start spotter to look again.');setActive(false)}
 function useLocation(){
  if(!navigator.geolocation){setStatus('Location permission is unavailable. Select an airport instead.');return}
  stop();setLocating(true);setStatus('Requesting your browser’s location permission…');
  const request=++generation.current;
  navigator.geolocation.getCurrentPosition(p=>{if(request!==generation.current)return;setLocating(false);setLocation({lat:p.coords.latitude,lon:p.coords.longitude});setAircraft([]);setTrails({});setSelected('');setActive(false);setStatus('Location ready. Choose Start spotter to query the approximate area.')},()=>{if(request!==generation.current)return;setLocating(false);setStatus('Location was not shared. You can still choose an airport.')},{enableHighAccuracy:false,timeout:12000,maximumAge:120000});
 }
 useEffect(()=>{if(!open)return;let i=setInterval(()=>setTick(Date.now()),10000);return()=>clearInterval(i)},[open]);
 useEffect(()=>{
  if(!open||!active)return;let cancelled=false,timer;
  const run=async()=>{
   if(cancelled)return;
   if(document.visibilityState!=='visible'){timer=setTimeout(run,65000);return}
   const wait=61000-(Date.now()-lastRequest.current);
   if(wait>0){timer=setTimeout(run,wait);return}
   lastRequest.current=Date.now();setBusy(true);setStatus('Reading public passenger-aircraft telemetry…');
   try{
    const result=await lookupNearbyAircraft(coarseArea(center));
    if(cancelled)return;
    const list=Array.isArray(result.aircraft)?result.aircraft:[];
    setAircraft(list);setTrails(t=>addObservedTrail(t,list));setTick(Date.now());setStatus(list.length?'Updated '+new Date(result.checkedAt||Date.now()).toLocaleTimeString([], {hour:'2-digit',hourCycle:'h23',minute:'2-digit'})+' · '+list.length+' recent commercial aircraft':'No recent commercial aircraft reported in this area. Coverage may be limited.');
   }catch{if(!cancelled){setStatus('Live aircraft feed unavailable or rate-limited. The spotter will retry while open.');setAircraft([])}}
   finally{if(!cancelled){setBusy(false);timer=setTimeout(run,65000)}}
  };
  run();return()=>{cancelled=true;clearTimeout(timer)};
 },[open,active,center.lat,center.lon,refreshKey]);
 useEffect(()=>()=>{generation.current++},[]);
 const changeOpen=e=>{const v=e.currentTarget.open;setOpen(v);if(!v){stop();setLocation(null);setLocating(false)}};
 const focus=a=>{setSelected(a.callsign);setGlobalView(false)};
 const elapsed=a=>Math.max(0,Math.round((tick-a.observed)/1000));
 const Wrapper=standalone?"section":"details",Heading=standalone?"div":"summary";return <Wrapper className="ft-card ft-spotter" {...(standalone?{}:{open,onToggle:changeOpen})}><Heading className="ft-spot-heading"><span className="ft-spot-heading-icon" aria-hidden="true">✈</span><div className="ft-spot-heading-copy"><h2>What’s flying overhead?</h2><p>Live aircraft near your chosen airport or location</p></div></Heading>
 {open&&<div className="ft-spotter-content">
 <p className="ft-muted">Watch recent public passenger-aircraft positions, and estimate what may pass near you in the next 15 minutes. Choose an airport, or optionally use your location. Only the approximate area is sent to the feed; your exact location stays in this tab.</p>
 <div className="ft-spot-actions"><label><span>Observe near</span><select value={airportCode} onChange={e=>{setLocating(false);switchArea(e.target.value)}} disabled={busy}>{Object.values(AIRPORTS).map(a=><option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}</select></label><div className="ft-spot-buttons"><button type="button" disabled={locating||busy} onClick={useLocation}>{locating?'Requesting location…':location?'Update my location':'Use my location'}</button>{location&&<button type="button" onClick={()=>switchArea(airportCode)}>Use airport instead</button>}<button type="button" className="ft-spot-primary" disabled={locating} onClick={()=>{if(active)stop();else{setStatus('Starting spotter…');setActive(true)}}}>{active?'Pause spotter':'Start spotter'}</button></div></div>
 <div className="ft-spot-meta"><span>{location?'Near my location':airportCode+' area'} · 60 nautical mile feed · refreshes about every minute while open</span><button type="button" disabled={!active||busy||tick-lastRequest.current<61000} onClick={()=>setRefreshKey(k=>k+1)}>Refresh</button></div>
 {status&&<p role="status" className="ft-muted">{status}</p>}
 <div className="ft-spot-layout"><div className="ft-spot-visual"><div className="ft-card-heading"><h3>{globalView?'Globe view':'Local sky radar'}</h3><div className="ft-actions"><button type="button" aria-pressed={!globalView} onClick={()=>setGlobalView(false)}>Radar</button><button type="button" aria-pressed={globalView} onClick={()=>setGlobalView(true)}>Globe</button></div></div><SpotterMap center={center} aircraft={sorted} selected={selected} trails={trails} globalView={globalView}/>{observed?<div className="ft-spot-follow"><strong>Following {observed.callsign}</strong><SpotterRoute aircraft={observed} expanded/><span>{trails[selected]?.length||0} observed position{trails[selected]?.length===1?'':'s'} this session · gold/accent dashes: estimated next five minutes; blue dashes: matched route</span><a href={'https://www.flightradar24.com/data/callsigns/'+encodeURIComponent(observed.callsign.toLowerCase())} target="_blank" rel="noreferrer">Public flight history</a></div>:<p className="ft-muted">{selected?'Selected aircraft has left recent coverage. Choose another aircraft.':'Select a reported aircraft to follow its observed trail.'}</p>}</div>
 <div className="ft-spot-list"><div className="ft-card-heading"><h3>Current nearby aircraft</h3><span className="ft-muted">{sorted.length}</span></div>{!sorted.length&&<p className="ft-muted">{active?'Waiting for recent aircraft reports…':'Start the spotter to see recent positions.'}</p>}{sorted.slice(0,12).map(a=><article className={'ft-spot-aircraft'+(selected===a.callsign?' ft-spot-selected':'')} key={a.callsign}><div className="ft-spot-row"><strong>{a.callsign}</strong><span className={'ft-spot-pass '+(a.status==='Nearly overhead'?'overhead':a.status==='Passing nearby soon'?'soon':'')}>{a.status}</span></div><SpotterRoute aircraft={a}/><p>{miles(a.distanceNm)} mi {a.direction} · {Math.round(a.altitude).toLocaleString()} ft · {Math.round(a.speed)} kt{a.type?' · '+a.type:''}</p><small>{a.status==='Passing nearby soon'?('Estimated '+Math.ceil(a.minutes)+' min to closest approach, about '+miles(a.closestNm)+' mi away'):a.status==='May have just passed'?('Estimated '+Math.max(1,Math.round(-a.minutes))+' min ago'):descriptions[a.status]} · position {elapsed(a)}s old</small><button type="button" aria-pressed={selected===a.callsign} onClick={()=>focus(a)}>{selected===a.callsign?'Following':'Follow aircraft'}</button></article>)}</div></div>
 <p className="ft-muted">Source: <a href="https://www.adsb.lol/" target="_blank" rel="noreferrer">ADSB.lol</a>. Coverage varies. Route matches use the reported callsign and a position plausibility check, not airline-confirmed schedules. Unknown routes stay blank rather than being guessed. Pass predictions assume the current heading and speed continue; they are not navigation data. Live trails build only while this panel is open. No private or military aircraft are displayed.</p>
 </div>}
 </Wrapper>
}