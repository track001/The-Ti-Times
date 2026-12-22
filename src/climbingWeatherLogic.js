export const FIELDS=['temperature_2m','relative_humidity_2m','dew_point_2m','precipitation','precipitation_probability','snowfall','weather_code','wind_gusts_10m','is_day'];
export function climbingURL(crags){
 if(!crags.length||crags.length>12||crags.some(c=>!Number.isFinite(c.lat)||!Number.isFinite(c.lon)||Math.abs(c.lat)>90||Math.abs(c.lon)>180))throw Error('Invalid crags');
 return 'https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({latitude:crags.map(c=>c.lat).join(','),longitude:crags.map(c=>c.lon).join(','),timezone:'auto',timeformat:'unixtime',temperature_unit:'fahrenheit',wind_speed_unit:'mph',precipitation_unit:'mm',past_days:'3',forecast_days:'4',hourly:FIELDS.join(',')});
}
// Isolate provider failures so one slow/invalid location does not blank the whole state.
export async function loadCragWeather(crags,signal,fetcher=fetch){
 if(!crags.length)return {};
 const batches=[];for(let i=0;i<crags.length;i+=4)batches.push(crags.slice(i,i+4));
 async function fetchBatch(batch){
  const res=await fetcher(climbingURL(batch),{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000),credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  if(!res.ok)throw Error('Weather unavailable');
  const raw=await res.json(),rows=Array.isArray(raw)?raw:[raw];
  if(rows.length!==batch.length)throw Error('Incomplete crag forecasts');
  return Object.fromEntries(batch.map((c,i)=>[c.id,rows[i]?.hourly?.time?.length?rows[i]:null]));
 }
 const parts=await Promise.all(batches.map(async batch=>{
  try{return await fetchBatch(batch)}catch(e){if(signal?.aborted)throw e;return Object.fromEntries(batch.map(c=>[c.id,null]));}
 }));
 return Object.assign({},...parts);
}
const wetCodes=[51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,99];
const knownCodes=[0,1,2,3,45,48,...wetCodes];
export function hourStatus(crag,h,i){
 const hold={kind:'hold',reason:'Verify road/access before planning'};
 if(!h?.time||!FIELDS.every(f=>Number.isFinite(h[f]?.[i]))||!knownCodes.includes(h.weather_code[i]))return crag.accessHold?hold:{kind:'unknown',reason:'Incomplete forecast'};
 const t=h.temperature_2m[i],rh=h.relative_humidity_2m[i],spread=t-h.dew_point_2m[i],gust=h.wind_gusts_10m[i],pop=h.precipitation_probability[i];
 const read={t,rh,spread,gust,pop};
 if(crag.accessHold)return {...hold,...read};
 const result=(kind,reason)=>({kind,reason,...read});
 if([95,96,99].includes(h.weather_code[i]))return result('avoid','Thunderstorm forecast');
 if(h.precipitation[i]>0||h.snowfall[i]>0||wetCodes.includes(h.weather_code[i]))return result('avoid','Rain, snow, or freezing precipitation');
 if(t<=32||h.weather_code[i]===48)return result('avoid','Freezing or ice possible');
 if(pop>=30)return result('avoid','Elevated precipitation chance');
 const hours=crag.dryHours||(crag.porous?48:24);
 if(i<72||h.time[i]-h.time[i-72]!==72*3600)return result('unknown','Insufficient drying history');
 for(let j=i-72;j<i;j++){if(!Number.isFinite(h.snowfall?.[j])||!Number.isFinite(h.precipitation?.[j])||!Number.isFinite(h.temperature_2m?.[j])||!knownCodes.includes(h.weather_code?.[j]))return result('unknown','Missing recent weather history');if(h.snowfall[j]>0)return result('avoid','Recent snow; inspect for snowmelt and ice');if(j>=i-hours&&(h.precipitation[j]>0||wetCodes.includes(h.weather_code?.[j])))return result('avoid',crag.porous?'Recent wetting; minimum '+hours+' dry hours not met':'Recent wetting; inspect rock and seepage');if(crag.porous&&j>=i-hours&&h.temperature_2m[j]<=32)return result('caution','Recent freezing; drying uncertain');}
 if(h.is_day[i]!==1)return result('caution','Outside daylight');
 if(t<40||t>75)return result('caution','Outside preferred 40–75°F range');
 if(rh>70||spread<5||h.weather_code[i]===45)return result('caution','Humidity, fog, or condensation risk');
 if(gust>=25)return result('caution','Gusty conditions');
 if(pop>20)return result('caution','Precipitation chance above preference');
 return result('candidate','Promising weather; verify rock and access');
}
export function analyzeCrag(crag,forecast,now=Date.now()/1000){
 const h=forecast?.hourly;if(!h?.time?.length)return {current:{kind:crag.accessHold?'hold':'unknown',reason:crag.accessHold?'Verify road/access before planning':'No forecast'},windows:[]};
 if(now<h.time[0]||now>=h.time.at(-1)+3600)return {current:{kind:crag.accessHold?'hold':'unknown',reason:crag.accessHold?'Verify road/access before planning':'Forecast does not cover current time'},windows:[]};
 let i=h.time.findIndex(t=>t>now)-1;if(i<0&&h.time.at(-1)<=now)i=h.time.length-1;
 const current=hourStatus(crag,h,i),windows=[];let run=null;
 function finish(){if(run&&run.hours>=2)windows.push({...run,score:run.total/run.hours});run=null;}
 for(let j=Math.max(0,i+1);j<h.time.length&&h.time[j]<=now+72*3600;j++){
 const s=hourStatus(crag,h,j);if(s.kind!=='candidate'){finish();continue}
 if(run&&h.time[j]!==run.end)finish();
 const score=Math.max(0,100-Math.abs(s.t-55)*1.6-s.rh*.3-s.gust*.5-s.pop*.4);
 if(!run)run={start:h.time[j],end:h.time[j],hours:0,total:0,min:s.t,max:s.t,rh:s.rh};
 run.hours++;run.end=h.time[j]+3600;run.total+=score;run.min=Math.min(run.min,s.t);run.max=Math.max(run.max,s.t);run.rh=Math.max(run.rh,s.rh);
 }finish();return {current,windows:windows.sort((a,b)=>b.score-a.score||a.start-b.start).slice(0,3)};
}
export function windowLabel(w,tz){
 try{const day=new Intl.DateTimeFormat('en-US',{timeZone:tz,weekday:'short',month:'short',day:'numeric'}),clock=new Intl.DateTimeFormat('en-US',{timeZone:tz,hour:'2-digit',hourCycle:'h23',minute:'2-digit',timeZoneName:'short'});return day.format(w.start*1000)+' · '+clock.format(w.start*1000)+' to '+clock.format(w.end*1000)}catch{return 'Time unavailable'}
}