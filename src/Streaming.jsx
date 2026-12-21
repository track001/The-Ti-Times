import React from 'react';
import TVPlayer from './toolbelt/TVPlayer.jsx';
import './toolbelt/toolbelt.css';
import './streaming.css';

const services=[
 {name:'Netflix',logo:'netflix.svg',url:'https://www.netflix.com/browse'},
 {name:'Hulu',logo:'hulu.svg',url:'https://www.hulu.com/'},
 {name:'Prime Video',logo:'primevideo.svg',url:'https://www.primevideo.com/'},
 {name:'YouTube',logo:'youtube.svg',url:'https://www.youtube.com/'}
];

export default function Streaming(){
 return <section className="streaming-section" aria-label="Streaming">
  <div className="topic-heading streaming-heading"><h2>Streaming</h2><p className="muted">Our usual spots for movies, shows, and nights in.</p></div>
  <div className="streaming-services" aria-label="Streaming services">
   {services.map(service=><a className="streaming-service" key={service.name} href={service.url} target="_blank" rel="noopener noreferrer" aria-label={'Open '+service.name}>
    <span className="streaming-mark"><img src={import.meta.env.BASE_URL+'streaming/'+service.logo} alt="" width="48" height="48"/></span>
    <strong>{service.name}</strong>
   </a>)}
  </div>
  <p className="streaming-note muted">Services open separately and may require your usual subscription.</p>
  <section className="panel tb-shell streaming-live" aria-label="Live television">
   <h3>Live television</h3>
   <TVPlayer/>
  </section>
 </section>
}
