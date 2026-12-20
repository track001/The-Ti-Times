import React,{useEffect,useRef,useState} from 'react';
import {geoOrthographic,geoEqualEarth,geoPath,geoGraticule10,geoInterpolate} from 'd3-geo';
import {feature} from 'topojson-client';
import world from 'world-atlas/land-110m.json';
import {airport,localTime,tripEnd,stateFor} from './flightTrackerLogic.js';
import {tripDates} from './flightAlertLogic.js';
import {MAP_LIMIT,distinctSegments,savedFlightMatches,sortedMapTrips} from './flightShareLogic.js';
const land=feature(world,world.objects.land),sphere={type:'Sphere'};
const toPoint=a=>[a.lon,a.lat];
function centerRoutes(groups){
 const flights=groups.flatMap(g=>g.flights);
 const codes=[...new Set(flights.flatMap(f=>[f.from,f.to]))];
 const points=codes.map(airport).filter(Boolean),rad=Math.PI/180;
 if(!points.length)return [0,0];
 let x=0,y=0,z=0;
 for(const a of points){const lat=a.lat*rad,lon=a.lon*rad;x+=Math.cos(lat)*Math.cos(lon);y+=Math.cos(lat)*Math.sin(lon);z+=Math.sin(lat)}
 if(Math.hypot(x,y,z)<.001){const f=flights[0],mid=geoInterpolate(toPoint(airport(f.from)),toPoint(airport(f.to)))(.5);return [-mid[0],-mid[1]]}
 return [-Math.atan2(y,x)/rad,-Math.atan2(z,Math.hypot(x,y))/rad];
}
function Globe({groups,positions,now}){
 const [rotate,setRotate]=useState([0,0]),[view,setView]=useState('globe'),[worldCenter,setWorldCenter]=useState(0),drag=useRef(null);
 const sig=groups.map(g=>g.id+'|'+g.flights.map(f=>f.id+':'+f.from+'-'+f.to).join(',')).join(';');
 useEffect(()=>{setRotate(centerRoutes(groups))},[sig]);
 const projection=view==='globe'?geoOrthographic().rotate(rotate).translate([190,155]).scale(139).clipAngle(90):geoEqualEarth().rotate([worldCenter,0,0]).fitExtent([[10,10],[370,300]],sphere);
 const path=geoPath(projection),flights=groups.flatMap(g=>g.flights);
 const codes=[...new Set(flights.flatMap(f=>[f.from,f.to]))];
 const markers=[],seen=new Set();
 for(const group of groups){for(const f of group.flights){const p=positions[f.id];if(seen.has(f.id)||!p||now-p.observed>=180000||stateFor(f,now)!=='Scheduled flight window')continue;seen.add(f.id);markers.push({f,p,color:group.color})}}
 function point(pos){return path({type:'Point',coordinates:pos})?projection(pos):null}
 const move=(dx,dy)=>setRotate(([x,y])=>[x+dx,Math.max(-89,Math.min(89,y+dy))]);
 return <div className="ft-globe-wrap ft-multi-globe">
 <div className="ft-map-view ft-actions" aria-label="Map projection"><button type="button" aria-pressed={view==='globe'} onClick={()=>setView('globe')}>Globe</button><button type="button" aria-pressed={view==='world'} onClick={()=>setView('world')}>World map</button><button type="button" onClick={()=>{const center=centerRoutes(groups);if(view==='globe')setRotate(center);else setWorldCenter(center[0])}}>Center routes</button></div>
 <svg viewBox="0 0 380 310" role="img" aria-label={(view==='globe'?'Orthographic globe':'Equal Earth equal-area world map')+' showing scheduled routes and available live aircraft positions'} className={'ft-globe'+(view==='world'?' ft-world-map':'')} onPointerDown={e=>{if(view!=='globe')return;drag.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(view!=='globe'||!drag.current)return;const [x,y]=drag.current;drag.current=[e.clientX,e.clientY];move((e.clientX-x)*.6,-(e.clientY-y)*.5)}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
 <defs><radialGradient id="ft-route-ocean" cx="35%" cy="25%"><stop offset="0%" stopColor="#26445b"/><stop offset="100%" stopColor="#111f30"/></radialGradient></defs>
 <path d={path(sphere)||''} fill="url(#ft-route-ocean)" stroke="#88aabe" strokeOpacity=".65"/>
 <path d={path(geoGraticule10())||''} stroke="#7199a9" strokeWidth=".32" strokeOpacity=".4" fill="none"/>
 <path d={path(land)||''} fill="#607b73" stroke="#9cb7a0" strokeWidth=".45" opacity=".86"/>
 {groups.map((g,i)=><g key={g.id}>{distinctSegments(g.flights).map(f=><path key={f.from+'-'+f.to} d={path({type:'LineString',coordinates:[toPoint(airport(f.from)),toPoint(airport(f.to))]})||''} stroke={g.color} strokeWidth="2.3" strokeDasharray="6 5" strokeDashoffset={i*3.6} fill="none" opacity=".97"/>)}</g>)}
 {codes.map(code=>{const a=airport(code),pt=point(toPoint(a));return pt&&<g key={code}><circle cx={pt[0]} cy={pt[1]} r="2.5" fill="#fff" stroke="#11222f" strokeWidth=".7"/><text x={pt[0]+5} y={pt[1]-5} fontSize="8.5" fill="#fff" stroke="#11222f" strokeWidth="2" paintOrder="stroke">{code}</text></g>})}
 {markers.map(({f,p,color})=>{const pt=point([p.lon,p.lat]);return pt&&<g key={f.id} transform={'translate('+pt.join(' ')+')'}><circle r="7" fill={color} opacity=".25"/><circle r="3.8" fill={color} stroke="#fff" strokeWidth="1"/><text x="8" y="-6" fill="#fff" fontSize="10" stroke="#11222f" strokeWidth="2" paintOrder="stroke">{f.number}</text></g>})}
 </svg>
 {view==='globe'?<div className="ft-rotate"><button type="button" onClick={()=>move(-45,0)} aria-label="Rotate west">‹</button><span>Drag to rotate · Orthographic globe</span><button type="button" onClick={()=>move(45,0)} aria-label="Rotate east">›</button></div>:<><div className="ft-rotate"><button type="button" onClick={()=>setWorldCenter(x=>(x+45)%360)} aria-label="Center farther west">‹</button><span>Equal Earth · Change map center</span><button type="button" onClick={()=>setWorldCenter(x=>(x-45)%360)} aria-label="Center farther east">›</button></div><p className="ft-muted ft-world-label">Equal-area projection. Land areas remain proportional across the world.</p></>}
 </div>
}
export default function TripGlobe({groups,trips,mapMode,setMapMode,tripIds,followingTrip,followTrip,toggleTrip,selectedFlights,selectFlight,autoFlights,positions,live,setLive,activeCount,telemetryMessage,now}){
 const [query,setQuery]=useState(''),[showMore,setShowMore]=useState(false);
 const tripOptions=sortedMapTrips(trips,now),matches=savedFlightMatches(trips,query,now),segmentCount=groups.reduce((n,g)=>n+g.flights.length,0);
 return <div className="ft-card ft-map ft-trip-map">
 <div className="ft-card-heading"><div className="ft-actions ft-map-mode" aria-label="Route selection mode"><button type="button" aria-pressed={mapMode==='trips'} onClick={()=>setMapMode('trips')}>By trip</button><button type="button" aria-pressed={mapMode==='flights'} onClick={()=>setMapMode('flights')}>By flight</button></div><small className="ft-muted">{mapMode==='trips'?tripIds.length+'/'+MAP_LIMIT+' trips · '+segmentCount+' flight legs':selectedFlights.length+'/'+MAP_LIMIT+' individual flights'}</small></div>
 {mapMode==='trips'?<>
  <div className="ft-actions"><button type="button" aria-pressed={followingTrip} onClick={followTrip}>Follow selected itinerary</button><span className="ft-muted">Compare up to three saved trips, including all their flight legs.</span></div>
  <div className="ft-map-trip-list" aria-label="Choose trips to display">{tripOptions.map(t=>{const group=groups.find(g=>g.id===t.id),checked=tripIds.includes(t.id),date=tripDates(t);return <button type="button" key={t.id} className="ft-map-choice" aria-pressed={checked} disabled={!checked&&tripIds.length>=MAP_LIMIT} onClick={()=>toggleTrip(t.id)} style={{'--route-color':group?.color||'var(--ft-accent)'}}><span className="ft-map-choice-dot" aria-hidden="true"/><span><b>{t.name}</b><small>{date?.label||'Dates unavailable'} · {t.flights.length} legs{tripEnd(t)<=now||t.status==='Completed'?' · Past trip':''}</small></span><span aria-hidden="true">{checked?'✓':'+'}</span></button>})}</div>
  {!tripOptions.length&&<p className="ft-muted">Add a trip with flights to plot its route here.</p>}
 </>:<>
  {groups.length>0&&<div className="ft-map-selected-list">{groups.map(g=><div className="ft-map-legend" key={g.id}><span style={{background:g.color}}/><b>{g.name}</b><small>{g.flights[0].from} to {g.flights[0].to}</small><button type="button" aria-label={'Remove '+g.name+' from globe'} onClick={()=>selectFlight(g.flights[0])}>×</button></div>)}</div>}
  <label>Search saved flights<input type="search" value={query} onChange={e=>{setQuery(e.target.value);setShowMore(false)}} placeholder="Flight number, airport, trip or date"/></label>
  <div className="ft-map-trip-list" aria-label="Choose individual flights">{matches.slice(0,showMore?12:4).map(({f,trip})=>{const checked=selectedFlights.includes(f.id);return <button type="button" key={trip.id+'|'+f.id} className="ft-map-choice" aria-pressed={checked} disabled={!checked&&selectedFlights.length>=MAP_LIMIT} onClick={()=>selectFlight(f)} style={{'--route-color':groups.find(g=>g.id===f.id)?.color||'var(--ft-accent)'}}><span className="ft-map-choice-dot" aria-hidden="true"/><span><b>{f.number} · {f.from} to {f.to}</b><small>{localTime(f.departure,f.from)}</small><small className="ft-map-trip-name">{trip.name}</small></span><span aria-hidden="true">{checked?'✓':'+'}</span></button>})}</div>
  {matches.length>4&&<button className="ft-map-more" type="button" onClick={()=>setShowMore(v=>!v)}>{showMore?'Show fewer flights':'Show more flights ('+Math.min(matches.length,12)+')'}</button>}<div className="ft-actions"><button type="button" onClick={autoFlights}>Auto-select upcoming flights</button><span className="ft-muted">{matches.length>12?'Showing 12 of '+matches.length+' results. Refine the search.':matches.length===0?'No saved flight matches. Add a flight in Find or add a flight.':'Select up to three individual flights.'}</span></div>
 </>}
 <Globe groups={groups} positions={positions} now={now}/>
 {!segmentCount&&<p className="ft-muted">Select a trip or flight to view its route.</p>}
 <p className="ft-muted">Dashed lines show scheduled great-circle routes, not actual tracks. Each selected trip has its own color; use World map to see every route at once.</p>
 <div className="ft-actions"><label className="ft-check"><input type="checkbox" checked={live} onChange={e=>setLive(e.target.checked)}/> Enable live positions</label></div>
 <p className="ft-muted">{live?(activeCount?(telemetryMessage||'Checking up to three eligible aircraft…'):'Live lookup runs only during a selected flight’s scheduled window with a verified operating callsign.'): 'Live positions off. Enable when needed.'} Max three live aircraft at once. Data: <a href="https://www.adsb.lol/" target="_blank" rel="noreferrer">ADSB.lol</a> (ODbL).</p>
 </div>;
}
