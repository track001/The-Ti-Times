import React from 'react';
import {DINING_CHECKED,DINING_REGIONS,DINING_LABELS,weeklyDiningPicks,currentDiningOffers} from './diningPicks.js';
import './diningPicks.css';
import {useDiningCalendar,DiningCalendarControls,DiningReservation,BookingPreview} from './DiningReservations.jsx';

function CuisineIcon({type}) {
  return <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {type==='american'?<><path d="M3 12h18M3 15h18M5 11a7 7 0 0 1 14 0M4 16v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1M9 7h.1M14 7h.1M12 9h.1"/></>:type==='french'?<><path d="M5 17c-2-2-2-6 1-8l3-2 1 3 4-1 1-3 3 3c3 3 2 6 0 8l-3-3-3 1-3-1-4 3Z"/><path d="m9 7 1 3 1 4m4-8-1 3-1 5"/></>:<><path d="M3 13h18a9 8 0 0 1-18 0ZM8 21h8M8 11l10-8m-5 8 9-5M7 9l3-4"/><path d="M6 15h1"/></>}
  </svg>;
}
function DiningCard({pick,saved,toggle,result,checked}) {
  const offers=currentDiningOffers(pick);
  const key='restaurant:'+(pick.savedName||pick.name);
  const maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(pick.name+' '+pick.address);
  const isSaved=!!saved[key];
  return <details className={'dining-card dining-'+pick.type}>
    <summary className="dining-summary">
      <div className="dining-summary-top">
        <span className="dining-cuisine-icon"><CuisineIcon type={pick.type}/></span>
        <span className="dining-cuisine">{DINING_LABELS[pick.type]}</span>
        <svg className="dining-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </div>
      <h3>{pick.name}</h3>
      <div className="dining-meta">{pick.cuisine} · {pick.area}</div>
      <p className="dining-vibe">{pick.why}</p>
      <div className="dining-preview"><span>{pick.price}</span>{offers.length>0&&<span>{offers[0].title}</span>}<BookingPreview result={result}/></div>
    </summary>
    <div className="dining-expanded">
      <div className="dining-menu-title"><h4>On the menu</h4><span>Three to try</span></div>
      <div className="dining-menu">
        {pick.dishes.map(([name,desc,price])=><div className="dining-dish" key={name}><div><strong>{name}</strong><p>{desc}</p></div>{price&&<span className="dining-dish-price">{price}</span>}</div>)}
      </div>
      {offers.length?offers.map(offer=><div className="dining-special" key={offer.title}><strong>{offer.title}</strong><div className="dining-special-timing">{offer.timing}</div><p>{offer.detail}</p><a href={offer.url} target="_blank" rel="noreferrer">Offer details ↗</a></div>):<div className="dining-special dining-no-special"><strong>Specials</strong><p>No current offer confirmed. Check the official menu or ask the restaurant.</p></div>}
      <DiningReservation pick={pick} result={result} checked={checked}/>
      <div className="dining-address">{pick.address}</div>
      <div className="dining-actions">
        <a href={pick.menu} target="_blank" rel="noreferrer">Menu ↗</a>
        <a href={maps} target="_blank" rel="noreferrer">Map & reviews ↗</a>
        <button aria-pressed={isSaved} onClick={()=>toggle(key,{kind:'restaurant',title:pick.name,name:pick.name,region:pick.region,address:pick.address,price:pick.price,menu:pick.menu,url:maps})}>{isSaved?'★ Saved':'☆ Save'}</button>
      </div>
    </div>
  </details>;
}
export default function DiningPicks({saved,toggle,children}) {
  const weekly=weeklyDiningPicks();
  const calendar=useDiningCalendar(weekly);
  return <section className="dining-page">
    <h2>Restaurants of the Week</h2>
    <p className="dining-intro muted">Six date-night picks, refreshed every Monday.</p>
    {children}
    <DiningCalendarControls calendar={calendar}/>
    {DINING_REGIONS.map(region=><section className="dining-region" key={region}>
      <h3 className="dining-region-heading">{region}</h3>
      <div className="dining-grid">{weekly.filter(p=>p.region===region).map(p=><DiningCard key={p.name} pick={p} saved={saved} toggle={toggle} result={calendar.results[p.name]} checked={calendar.checked}/>)}</div>
    </section>)}
    <p className="dining-source-note muted">Menus and offers checked {DINING_CHECKED}. Prices, seasonal dishes, hours, and promotions may change, especially on holidays. Confirm with the restaurant before visiting.</p>
  </section>;
}
