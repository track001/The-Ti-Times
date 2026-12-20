import React from 'react';
const paths={
 Instagram:<><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></>,
 LinkedIn:<><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 10v7M7.5 7h.01M11 17v-7m0 3c0-4 6-4 6 0v4"/></>,
 GitHub:<><path d="M9 19c-4 1-4-2-6-2m12 5v-3.9c0-1 .4-1.7 1-2.1 3.6-.4 6-1.7 6-6.3 0-1.5-.5-2.7-1.4-3.6.3-1 .2-2.3-.2-3.3-1.6 0-2.8.8-3.5 1.3a13 13 0 0 0-7.8 0C8.4 3.6 7.2 2.8 5.6 2.8c-.4 1-.5 2.3-.2 3.3A5 5 0 0 0 4 9.7c0 4.6 2.4 5.9 6 6.3.6.4 1 1.1 1 2.1V22"/></>,
 Queue:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4M10 9l5 3-5 3z"/></>,
 Spotify:<><circle cx="12" cy="12" r="10"/><path d="M6 9c4.1-1.3 8.6-.7 12 1.3M7 12.5c3.5-1 7.1-.4 10 1.2M8.5 16c2.6-.7 5.2-.2 7.3.9"/></>,
 Linktree:<><path d="M12 2v15M5 8l7 6 7-6M5 14l7-6 7 6M12 20v2"/></>,
 Substack:<><path d="M4 3h16M4 7h16M4 11h16v10l-8-4.5L4 21z"/></>,
 Portfolio:<><rect x="3" y="6" width="18" height="14" rx="2"/><path d="M9 6V4h6v2M3 11h18M10 11v3h4v-3"/></>,
 VSCO:<><circle cx="12" cy="12" r="10"/><path d="m12 2 5 9-5 9M3.4 7h10l5 9M3.4 17l5-9h10"/></>,
 'UCCS Canvas':<><path d="m2 9 10-5 10 5-10 5zM6 11v6c4 3 8 3 12 0v-6M22 9v7"/></>,
};
export default function QuickLinkIcon({name}){
 if(name==='Chess.com')return <span aria-hidden="true" style={{fontSize:15,lineHeight:1,marginRight:0}}>♔</span>;
 const path=paths[name];if(!path)return null;
 return <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" style={{display:'inline-block',flexShrink:0,verticalAlign:'-2px',marginRight:0}}>{path}</svg>;
}
