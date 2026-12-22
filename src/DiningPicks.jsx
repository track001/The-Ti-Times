import {DeskPlaces} from './PlacesToTry.jsx'
import MichelinSpotlight from './MichelinSpotlight.jsx';
import {MealPlan} from './MealPlan.jsx'
import {MealAccess,SharedMeals} from './MealPlan.jsx'
import SharedRecipeShelf from './SharedRecipeShelf.jsx';
import LocalFavorites from './LocalFavorites.jsx';
import OmakaseJournal from './OmakaseJournal.jsx';
import React from 'react';
import {DINING_CHECKED,DINING_REGIONS,DINING_LABELS,weeklyDiningPicks,currentDiningOffers} from './diningPicks.js';
import './diningPicks.css';
import {diningKey,diningRecord,sharedDiningPicks} from './sharedDiningLogic.js';
import {useDiningCalendar,DiningCalendarControls,DiningReservation,BookingPreview} from './DiningReservations.jsx';

function CuisineIcon({type}) {
  return <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {type==='american'?<><path d="M3 12h18M3 15h18M5 11a7 7 0 0 1 14 0M4 16v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1M9 7h.1M14 7h.1M12 9h.1"/></>:type==='french'?<><path d="M5 17c-2-2-2-6 1-8l3-2 1 3 4-1 1-3 3 3c3 3 2 6 0 8l-3-3-3 1-3-1-4 3Z"/><path d="m9 7 1 3 1 4m4-8-1 3-1 5"/></>:<><path d="M3 13h18a9 8 0 0 1-18 0ZM8 21h8M8 11l10-8m-5 8 9-5M7 9l3-4"/><path d="M6 15h1"/></>}
  </svg>;
}
function DiningCard({pick,saved,toggle,result,checked,shared=false,blocked=false,pending=null}) {
  const offers=currentDiningOffers(pick);
  const key=diningKey(pick);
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
      <div className="dining-preview"><span>{pick.price}</span>{offers.length>0&&<span>{offers[0].title}</span>}<BookingPreview result={result}/>{isSaved&&<span className="dining-saved-chip">{shared?'★ Saved together':'★ Saved'}</span>}</div>
    </summary>
    <div className="dining-expanded">
      <div className="dining-menu-title"><h4>On the menu</h4><span>Three to try</span></div>
      <div className="dining-menu">
        {pick.dishes.map(([name,desc,price])=><div className="dining-dish" key={name}><div><strong>{name}</strong><p>{desc}</p></div>{price&&<span className="dining-dish-price">{price}</span>}</div>)}
      </div>
      {offers.length?offers.map(offer=><div className="dining-special" key={offer.title}><strong>{offer.title}</strong><div className="dining-special-timing">{offer.timing}</div><p>{offer.detail}</p><a href={offer.url} target="_blank" rel="noreferrer">Offer details</a></div>):<div className="dining-special dining-no-special"><strong>Specials</strong><p>No current offer confirmed. Check the official menu or ask the restaurant.</p></div>}
      <MealPlan place={pick}/>
      <DiningReservation pick={pick} result={result} checked={checked}/>
      <div className="dining-address">{pick.address}</div>
      <div className="dining-actions">
        <a href={pick.menu} target="_blank" rel="noreferrer">Menu</a>
        <a href={maps} target="_blank" rel="noreferrer">Map & reviews</a>
        <button type="button" aria-pressed={isSaved} disabled={blocked} onClick={()=>toggle(key,diningRecord(pick))}>{pending===key?'Saving…':isSaved?(shared?'★ Remove from both':'★ Remove saved'):(shared?'☆ Save together':'☆ Save')}</button>
      </div>
    </div>
  </details>;
}
export default function DiningPicks({wishlist,children}) {
  const [view,setView]=React.useState('picks');
  const weekly=weeklyDiningPicks();
  const calendar=useDiningCalendar(weekly);
  return <MealAccess><section className="dining-page">
    <h2>Cooking &amp; Dining</h2>
    <p className="dining-intro muted">Weekly picks, saved favorites, and recipes.</p>
    
    {view==='picks'&&<MichelinSpotlight/>}
    <WishlistStatus wishlist={wishlist}/>
    {<nav className="dining-subnav" aria-label="Cooking and dining sections"><button type="button" aria-pressed={view==='picks'} onClick={()=>setView('picks')}>Weekly picks</button><button type="button" aria-pressed={view==='where'} onClick={()=>setView('where')}>Where should we eat?</button>{wishlist.shared&&<><button type="button" aria-pressed={view==='omakase'} onClick={()=>setView('omakase')}>Omakase list</button><button type="button" aria-pressed={view==='recipes'} onClick={()=>setView('recipes')}>Recipes together</button></>}</nav>}{view==='where'?<LocalFavorites wishlist={wishlist}/>:wishlist.shared&&view==='recipes'?<SharedRecipeShelf/>:wishlist.shared&&view==='omakase'?<OmakaseJournal/>:<>
    {children}<DiningCalendarControls calendar={calendar}/>
    {DINING_REGIONS.map(region=><section className="dining-region" key={region}>
      <h3 className="dining-region-heading">{region}</h3>
      <div className="dining-grid">{weekly.filter(p=>p.region===region).map(p=><DiningCard key={p.name} pick={p} saved={wishlist.saved} toggle={wishlist.toggle} shared={wishlist.shared} blocked={wishlist.blocked} pending={wishlist.pending} result={calendar.results[p.name]} checked={calendar.checked}/>)}</div>
    </section>)}
    <p className="dining-source-note muted">Menus and offers checked {DINING_CHECKED}. Prices, seasonal dishes, hours, and promotions may change, especially on holidays. Confirm with the restaurant before visiting.</p>
    </>}
  </section></MealAccess>;
}

function WishlistStatus({wishlist,showTitle=true}) {
  const message=wishlist.status==='member'?'Save together to add a restaurant to both My Desks.':wishlist.status==='guest'?'Sign in to save restaurants for later.':wishlist.status==='private'?'Restaurants you save are private to your account.':wishlist.status==='error'?'Shared wishlist unavailable.':'Checking shared wishlist…';
  return <div className="dining-wishlist-status">
    <div>{showTitle&&<strong>{wishlist.shared?'Our restaurants to try':'Restaurants to try'}</strong>}<p>{message}</p>{wishlist.message&&<p role="status" className="dining-helper">{wishlist.message}</p>}</div>
    {wishlist.shared&&<span className="dining-wishlist-count">{Object.keys(wishlist.saved).length} saved</span>}
    {['member','error'].includes(wishlist.status)&&<button type="button" disabled={!!wishlist.pending} onClick={()=>wishlist.refresh()}>Refresh</button>}
  </div>;
}

export function SavedDining({wishlist,openDining}) {
  const picks=sharedDiningPicks(wishlist.saved);
  const calendar=useDiningCalendar(picks);
  const legacy=Object.entries(wishlist.saved).filter(([key])=>!picks.some(p=>diningKey(p)===key));
  return <MealAccess><section className="dining-wishlist-desk">
    <div className="dining-wishlist-heading"><h2>{wishlist.shared?'Our restaurants to try':'Restaurants to try'}</h2><button onClick={openDining}>Explore picks</button></div>
    <WishlistStatus wishlist={wishlist} showTitle={false}/>
    <DeskPlaces/>
    <SharedMeals/>
    {picks.length>0&&<><DiningCalendarControls calendar={calendar}/><div className="dining-grid">{picks.map(p=><DiningCard key={diningKey(p)} pick={p} saved={wishlist.saved} toggle={wishlist.toggle} shared={wishlist.shared} blocked={wishlist.blocked} pending={wishlist.pending} result={calendar.results[p.name]} checked={calendar.checked}/>)}</div></>}
    {legacy.map(([id,r])=><article className="panel" key={id}><h3><a href={r.url} target="_blank" rel="noreferrer">{r.title}</a></h3><p>{r.address}</p><MealPlan place={r}/><button onClick={()=>wishlist.toggle(id,r)}>Remove saved</button></article>)}
    {!picks.length&&!legacy.length&&['member','private'].includes(wishlist.status)&&<p className="muted">Nothing saved yet. Add a place you’d like to try whenever the timing is right.</p>}
  </section></MealAccess>;
}
