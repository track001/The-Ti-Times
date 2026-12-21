import React,{useMemo,useRef,useState} from 'react';
import {geoOrthographic,geoEqualEarth,geoPath,geoGraticule10} from 'd3-geo';
import {feature} from 'topojson-client';
import world from 'world-atlas/land-110m.json';
const land=feature(world,world.objects.land),sphere={type:'Sphere'};
export default function WeatherGlobe({places,selected,onPick}){
 const [view,setView]=useState('globe'),[rotation,setRotation]=useState([105,-38]),[center,setCenter]=useState(0),[expanded,setExpanded]=useState(null);
 const drag=useRef(null);
 const projection=useMemo(()=>view==='globe'?geoOrthographic().rotate(rotation).translate([300,164]).scale(151).clipAngle(90):geoEqualEarth().rotate([center,0,0]).fitExtent([[10,10],[590,318]],sphere),[view,rotation,center]);
 const path=geoPath(projection),groups=[];
 for(const p of places){const pos=[p.lon,p.lat];if(!path({type:'Point',coordinates:pos}))continue;const [x,y]=projection(pos);const group=groups.find(g=>Math.hypot(g.x-x,g.y-y)<25);if(group)group.places.push(p);else groups.push({x,y,places:[p]})}
 function rotate(dx,dy){setExpanded(null);setRotation(([x,y])=>[(x+dx)%360,Math.max(-89,Math.min(89,y+dy))])}
 function choose(p){onPick(p);setExpanded(null);if(view==='globe')setRotation([-p.lon,-p.lat])}
 function open(g){if(g.places.length===1)choose(g.places[0]);else setExpanded(g.places)}
 return <section className="wx-globe"><div className="wx-globe-tools"><div className="wx-controls" role="group" aria-label="Projection"><button aria-pressed={view==='globe'} onClick={()=>{setView('globe');setExpanded(null)}}>Globe</button><button aria-pressed={view==='world'} onClick={()=>{setView('world');setExpanded(null)}}>Equal-area map</button><button onClick={()=>{setExpanded(null);setRotation([-selected.lon,-selected.lat]);setCenter(-selected.lon)}}>Center selected city</button></div></div>
 <svg viewBox="0 0 600 328" className={'wx-map '+(view==='globe'?'wx-drag':'')} aria-label="Interactive weather cities on a border-free world map" onPointerDown={e=>{if(view==='globe'&&!e.target.closest('[data-marker]')){drag.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)}}} onPointerMove={e=>{if(!drag.current)return;const [x,y]=drag.current;drag.current=[e.clientX,e.clientY];rotate((e.clientX-x)*.7,-(e.clientY-y)*.6)}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null} onLostPointerCapture={()=>drag.current=null}>
 <defs><radialGradient id="wx-ocean" cx="34%" cy="25%"><stop stopColor="#29465d"/><stop offset="1" stopColor="#102435"/></radialGradient></defs>
 <path d={path(sphere)||''} fill="url(#wx-ocean)" stroke="#94b8c9" strokeWidth="1"/>
 <path d={path(geoGraticule10())||''} stroke="#9ab7c1" strokeOpacity=".23" strokeWidth=".5" fill="none"/>
 <path d={path(land)||''} fill="#708d80" stroke="#a5bdb0" strokeWidth=".55" />
 {groups.map(g=>{const names=g.places.map(p=>p.name),active=g.places.some(p=>p.id===selected.id);return <g data-marker="true" key={g.places[0].id} transform={'translate('+g.x+','+g.y+')'} role="button" tabIndex={0} aria-label={names.join(', ')} onPointerDown={e=>e.stopPropagation()} onClick={()=>open(g)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(g)}}}><title>{names.join(', ')}</title><circle r="15" fill="transparent"/><circle r={g.places.length>1?10:6} fill={active?'#ffe1a5':'#d9eef4'} stroke="#0e283b" strokeWidth="2"/>{g.places.length>1?<text textAnchor="middle" y="3.5" fontSize="10" fontWeight="700" fill="#102435">{g.places.length}</text>:null}<text x="12" y="-9" fill="#fff" stroke="#102435" strokeWidth="3" paintOrder="stroke" fontSize="11">{g.places.length>1?(g.places.every(p=>p.region===g.places[0].region)?g.places[0].region:'Cities'):names[0]}</text></g>})}
 </svg>
 <div className="wx-map-navigate"><button onClick={()=>view==='globe'?rotate(-60,0):setCenter(c=>c-60)} aria-label="Rotate west">West</button><span className="wx-muted">{view==='globe'?'Drag to rotate the globe':'Equal-area projection; land areas stay proportional'}</span><button onClick={()=>view==='globe'?rotate(60,0):setCenter(c=>c+60)} aria-label="Rotate east">East</button></div>
 {expanded&&<div className="wx-map-choices" role="group" aria-label="Choose a city in this region">{expanded.map(p=><button key={p.id} onClick={()=>choose(p)} aria-pressed={selected.id===p.id}>{p.name}</button>)}</div>}
 <div className="wx-map-choices" aria-label="All weather cities">{places.map(p=><button key={p.id} aria-pressed={p.id===selected.id} onClick={()=>choose(p)}>{p.name}</button>)}</div><small className="wx-muted">Land outlines only, without national boundaries. Select a marker or city; numbered markers contain nearby cities.</small>
 </section>
}