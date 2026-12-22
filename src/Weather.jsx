import PrivateTraffic from './PrivateTraffic.jsx';
import {getAccountSnapshot,subscribeAccount,canReadAuditLog} from './accountStorage.js';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Sun,Moon,CloudSun,CloudRain,CloudSnow,CloudLightning,CloudFog,Cloud,Clock,MapPin,Search,RefreshCw,Wind,Droplets} from 'lucide-react';
import {HOME_ZONE,weatherPresets,formatClock,relativeTime,weatherKind,weatherLabel,loadForecasts,searchPlaces,dayLabel,numberLabel} from './weatherLogic.js';
import WeatherGlobe from './WeatherGlobe.jsx';
import CitySkyline from './CitySkyline.jsx';
import SavedClimbWeather from './SavedClimbWeather.jsx';
import ClimbingWeather from './ClimbingWeather.jsx';
import './weather.css';
const temp=(v,units)=>Number.isFinite(v)?Math.round(units==='C'?(v-32)*5/9:v)+'°':'Unavailable';
const opposite=u=>u==='F'?'C':'F';
const dual=(v,u)=>Number.isFinite(v)?temp(v,opposite(u))+opposite(u):'';
const cityName=p=>p.region&&p.region!==p.name?p.name+', '+p.region:p.name;
const icons={clear:Sun,cloud:CloudSun,rain:CloudRain,snow:CloudSnow,storm:CloudLightning,fog:CloudFog};
function Condition({code,day=true,size=26}){const Icon=weatherKind(code)==='clear'&&!day?Moon:code===3?Cloud:icons[weatherKind(code)];return <Icon className={'wx-condition-'+weatherKind(code)} size={size} strokeWidth={1.65} aria-hidden="true"/>}
function ClockText({place,now,deviceZone}){return <><span className="wx-clock">{formatClock(place.tz,now)}</span><span className="wx-muted">{relativeTime(place.tz,HOME_ZONE,now)} · Colorado</span>{deviceZone!==HOME_ZONE&&<span className="wx-muted">{relativeTime(place.tz,deviceZone,now)} · Device</span>}</>}
function Detail({place,forecast,now,deviceZone,units,busy}){
 const c=forecast?.current,d=forecast?.daily;
 const tz=forecast?.timezone||place.tz,actual={...place,tz};
 return <section className="wx-detail" aria-label={'Forecast for '+place.name}>
  <div className="wx-detail-heading"><div><h3>{cityName(place)}</h3><ClockText place={actual} now={now} deviceZone={deviceZone}/><small className="wx-muted">{tz}</small></div>
   <CitySkyline place={place}/><div className="wx-hero-condition"><Condition code={c?.weather_code} day={c?.is_day!==0} size={52}/><strong>{temp(c?.temperature_2m,units)}{Number.isFinite(c?.temperature_2m)?units:''}</strong><small className="wx-secondary-temp">{dual(c?.temperature_2m,units)}</small><span>{weatherLabel(c?.weather_code)}</span></div></div>
  {c?<><div>{Number.isFinite(d?.snowfall_sum?.[0])&&(d.snowfall_sum[0]>0||weatherKind(c.weather_code)==='snow')&&<strong>Today’s forecast snowfall · {d.snowfall_sum[0].toFixed(1)} in</strong>}<details><summary>What does the precipitation percentage mean?</summary><small>The chance of measurable precipitation at your location during the forecast period. A 40% chance does not mean 40% area coverage. Daily values here show the highest hourly chance. Snow totals are forecast accumulation for the day.</small></details><WeatherLesson/></div><div className="wx-metrics">
    <div><span>Feels like</span><strong>{temp(c.apparent_temperature,units)}{Number.isFinite(c.apparent_temperature)?units:''}</strong></div>
    <div><span><Wind size={15}/> Wind</span><strong>{numberLabel(c.wind_speed_10m,' mph')}</strong><small className="wx-muted">Gusts {numberLabel(c.wind_gusts_10m,' mph')}</small></div>
    <div><span><Droplets size={15}/> Humidity</span><strong>{numberLabel(c.relative_humidity_2m,'%')}</strong></div>
    <div><span>Sunrise / sunset</span><strong className="wx-small">{d?.sunrise?.[0]?.slice(11,16)||'Unavailable'} / {d?.sunset?.[0]?.slice(11,16)||'Unavailable'}</strong><small className="wx-muted">Local time</small></div>
  </div><details className="wx-fold wx-week"><summary>7-day forecast</summary><div className="wx-days">{d.time.slice(0,7).map((date,i)=><div className="wx-day" key={date}><strong>{i===0?'Today':dayLabel(date)}</strong><Condition code={d.weather_code?.[i]} size={24}/><span>{weatherLabel(d.weather_code?.[i])}</span><div className="wx-range"><strong>{temp(d.temperature_2m_max?.[i],units)}</strong><span>{temp(d.temperature_2m_min?.[i],units)}</span></div><small>Precip. {numberLabel(d.precipitation_probability_max?.[i],'%')}</small><small>Gusts {numberLabel(d.wind_gusts_10m_max?.[i],' mph')}</small></div>)}</div></details>
  <p className="wx-muted wx-observed">Conditions at {c.time.replace('T',' ')} (local time). Temperatures in °{units}; wind in mph.</p></>:<p role="status" className="wx-muted">{busy?'Loading forecast…':'Forecast unavailable. Try Refresh.'}</p>}
 </section>;
}
function CityWeather({edition='ti'}){
 const presets=useMemo(()=>weatherPresets(edition),[edition]);
 const [selected,setSelected]=useState(presets[0]),[now,setNow]=useState(()=>new Date()),[units,setUnits]=useState('F');
 const [forecasts,setForecasts]=useState({}),[batchBusy,setBatchBusy]=useState(true),[customBusy,setCustomBusy]=useState(false),[batchError,setBatchError]=useState(''),[customError,setCustomError]=useState(''),[updated,setUpdated]=useState(null);
 const [refresh,setRefresh]=useState(0),[customRefresh,setCustomRefresh]=useState(0);
 const [query,setQuery]=useState(''),[matches,setMatches]=useState([]),[searchBusy,setSearchBusy]=useState(false),[searchError,setSearchError]=useState('');
 const searchController=useRef(null),searchSerial=useRef(0);
 const deviceZone=Intl.DateTimeFormat().resolvedOptions().timeZone||HOME_ZONE;
 const isPreset=presets.some(p=>p.id===selected.id);
 useEffect(()=>{const clock=setInterval(()=>setNow(new Date()),15000),poll=setInterval(()=>{setRefresh(v=>v+1);setCustomRefresh(v=>v+1)},15*60000);return()=>{clearInterval(clock);clearInterval(poll);searchController.current?.abort();searchSerial.current++}},[]);
 useEffect(()=>{const controller=new AbortController();let active=true;setBatchBusy(true);setBatchError('');
  loadForecasts(presets,controller.signal).then(rows=>{if(active){setForecasts(prev=>({...prev,...rows}));setUpdated(new Date());if(Object.values(rows).some(x=>!x))setBatchError('Some forecasts are unavailable.')}}).catch(()=>{if(active)setBatchError('Weather service temporarily unavailable. Previous data, if shown, may be stale.')}).finally(()=>{if(active)setBatchBusy(false)});
  return()=>{active=false;controller.abort()};
 },[presets,refresh]);
 useEffect(()=>{if(isPreset){setCustomBusy(false);setCustomError('');return}const controller=new AbortController();let active=true;setCustomBusy(true);setCustomError('');
  loadForecasts([selected],controller.signal).then(rows=>{if(active){setForecasts(prev=>({...prev,[selected.id]:rows[selected.id]}));if(!rows[selected.id])setCustomError('Forecast unavailable.')}}).catch(()=>{if(active)setCustomError('Selected forecast unavailable. Try Refresh.')}).finally(()=>{if(active)setCustomBusy(false)});
  return()=>{active=false;controller.abort()};
 },[selected,isPreset,customRefresh]);
 async function search(e){e.preventDefault();const text=query.trim();if(text.length<2)return;searchController.current?.abort();const controller=new AbortController();searchController.current=controller;const id=++searchSerial.current;setSearchBusy(true);setSearchError('');setMatches([]);
  try{const result=await searchPlaces(text,edition,controller.signal);if(id!==searchSerial.current)return;setMatches(result);if(!result.length)setSearchError('No matching locations. Try a city and region, ZIP/postal code, or a listed airport code.')}
  catch{if(id===searchSerial.current)setSearchError('Location search unavailable. Try again, or select a preset.')}
  finally{if(id===searchSerial.current)setSearchBusy(false)}
 }
 const pick=p=>{setSelected(p);setMatches([]);setSearchError('');setQuery('')};
 const groups=['CONTIGUOUS U.S.','International'];const groupFor=p=>['Colorado','Washington','Georgia','Tennessee'].includes(p.region)?groups[0]:groups[1];
 return <section className="panel wx-panel" aria-label="Weather and world clocks">
  <header className="wx-header"><div><h2>Weather & world clocks</h2><span className="wx-muted"><Clock size={15}/> Colorado: {formatClock(HOME_ZONE,now)}</span>{deviceZone!==HOME_ZONE&&<span className="wx-muted">Device: {formatClock(deviceZone,now)}</span>}</div>
   <div className="wx-controls"><div role="group" aria-label="Temperature unit"><button type="button" aria-pressed={units==='F'} onClick={()=>setUnits('F')}>°F</button><button type="button" aria-pressed={units==='C'} onClick={()=>setUnits('C')}>°C</button></div><button type="button" onClick={()=>{setRefresh(v=>v+1);setCustomRefresh(v=>v+1)}} disabled={batchBusy||customBusy}><RefreshCw size={15}/> Refresh</button></div></header>
  <details className="wx-convert"><summary>°F and °C · Quick estimate: subtract 30, then halve</summary><p>Exact: °C = (°F − 32) × 5/9. °F = °C × 9/5 + 32. To estimate Fahrenheit, double Celsius and add 30. 32°F = 0°C; 68°F = 20°C; 86°F = 30°C.</p></details><form className="wx-search" onSubmit={search}><label htmlFor="wx-location"><MapPin size={16}/> Search any city, ZIP/postal code, or airport</label><div><input id="wx-location" type="search" maxLength={100} placeholder="e.g. 80903, Copenhagen, FCO" value={query} onChange={e=>{searchController.current?.abort();searchSerial.current++;setSearchBusy(false);setMatches([]);setSearchError('');setQuery(e.target.value)}}/><button type="submit" disabled={searchBusy||query.trim().length<2}><Search size={16}/> {searchBusy?'Searching…':'Search'}</button></div><small className="wx-muted">Airport codes use the newspaper's flight airport catalog. Other places use GeoNames search.</small></form>
  {searchError&&<p role="status" className="wx-feedback">{searchError}</p>}
  {!!matches.length&&<div className="wx-results" aria-label="Matching locations">{matches.map(p=><button type="button" key={p.id} onClick={()=>pick(p)}><strong>{p.name}</strong><small>{p.region} · {p.tz}</small></button>)}</div>}
  <details className="wx-fold"><summary>Explore the world map</summary><WeatherGlobe places={isPreset?presets:[...presets,selected]} selected={selected} onPick={pick}/></details>
  <Detail place={selected} forecast={forecasts[selected.id]} now={now} deviceZone={deviceZone} units={units} busy={isPreset?batchBusy:customBusy}/>
  {customError&&<p role="status" className="wx-feedback">{customError}</p>}
  {batchError&&<p role="status" className="wx-feedback">{batchError}</p>}
  {groups.map(group=><details key={group} className="wx-group" open={group===groups[0]}><summary>{group}</summary><div className="wx-locations">{presets.filter(p=>groupFor(p)===group).map(p=>{const c=forecasts[p.id]?.current;return <button type="button" key={p.id} className="wx-location" aria-pressed={selected.id===p.id} onClick={()=>pick(p)}><span className="wx-location-top"><span><strong>{cityName(p)}</strong></span><Condition code={c?.weather_code} day={c?.is_day!==0}/></span><span className="wx-location-temp">{temp(c?.temperature_2m,units)}{Number.isFinite(c?.temperature_2m)?units:''} <small className="wx-secondary-temp">{dual(c?.temperature_2m,units)}</small></span><small>{weatherLabel(c?.weather_code)}</small><ClockText place={p} now={now} deviceZone={deviceZone}/></button>})}</div></details>)}
  <footer className="wx-footer"><span>{batchBusy?'Updating locations…':updated?'Preset forecasts retrieved '+formatClock(HOME_ZONE,updated):'No weather data retrieved'}.</span><span>Forecasts, not official warnings. <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo.com</a> · <a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noreferrer">License</a> · <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a></span></footer>
 </section>;
}

export default function Weather({edition='ti'}){const [tab,setTab]=useState('cities');const account=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot);const [admin,setAdmin]=useState(null);React.useEffect(()=>{let active=true;setAdmin(null);if(account.state==='signed-in'&&!account.diningOnly)canReadAuditLog().then(ok=>{if(active&&ok===true)setAdmin(account.user.id)}).catch(()=>{});return()=>{active=false}},[account.state,account.user?.id,account.diningOnly]);const signed=edition==='ti'&&!!account.user?.id&&admin===account.user.id;return <div className="wx-outer"><nav className="wx-subtabs" aria-label="Weather sections"><button aria-pressed={tab==='cities'} onClick={()=>setTab('cities')}>City weather & clocks</button><button aria-pressed={tab==='climbing'} onClick={()=>setTab('climbing')}>Climbing</button>{signed&&<button aria-pressed={tab==='traffic'} onClick={()=>setTab('traffic')}>Traffic cameras</button>}</nav>{tab==='traffic'&&signed?<PrivateTraffic/>:tab==='cities'||tab==='traffic'?<CityWeather edition={edition}/>:<div className="panel wx-panel"><SavedClimbWeather/><ClimbingWeather/></div>}</div>}

const weatherLessons=[
 ['Dew point','The temperature at which moisture starts to condense as air cools. Higher dew points feel muggier.'],
 ['Relative humidity','How close the air is to saturation at its current temperature. Cool the same air and the percentage rises.'],
 ['Wind direction','The direction wind comes from. A north wind blows toward the south.'],
 ['Gusts','Brief bursts of faster wind. Compare gusts with steady wind before heading out on a bike.'],
 ['Snowfall and depth','Snowfall counts new snow during a period. Depth measures what remains on the ground after settling or melting.'],
 ['Visibility','How far you can see. Fog, smoke, or blowing snow can shorten that distance even when no new snow is falling.'],
 ['Wind chill','How cold air feels on exposed skin in the wind. Wind speeds up heat loss.'],
 ['Precipitation chance','A 40% forecast means a 4 in 10 chance of measurable precipitation at your spot during that period.']
];
function WeatherLesson(){
 const [i,next]=React.useState(()=>Math.floor(Date.now()/86400000)%weatherLessons.length);
 return <div style={{fontSize:14,lineHeight:1.45,marginBlock:8,maxWidth:'60ch'}}><span aria-live="polite"><b style={{color:'var(--accent,inherit)'}}>{weatherLessons[i][0]}</b> · {weatherLessons[i][1]}</span>{' '}<button type="button" style={{padding:'4px 9px',fontSize:13}} onClick={()=>next(n=>(n+1)%weatherLessons.length)}>Next term</button></div>
}
