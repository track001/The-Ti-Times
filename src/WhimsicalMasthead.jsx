import React from 'react';
import './whimsicalMasthead.css';

const sheepPreference='ti-visual-sheep';
export function initialSheepEnabled(){
 try{return localStorage.getItem(sheepPreference)!=='off'}catch{return true}
}
export function persistSheepEnabled(enabled){
 try{localStorage.setItem(sheepPreference,enabled?'on':'off')}catch{}
}

// An original, Victorian woodland lantern, inspired by the familiar storybook lamppost.
export function StorybookLamp(){
 return <span className="ti-storybook-lamp" aria-hidden="true">
  <span className="ti-lamp-halo"/>
  <span className="ti-lamp-finial"/>
  <span className="ti-lamp-roof"/>
  <span className="ti-lamp-glass"><i/></span>
  <span className="ti-lamp-collar"/>
  <span className="ti-lamp-post"/>
  <span className="ti-lamp-base"/>
 </span>;
}

function Sheep({variant=0}){
 return <span className={'ti-sheep ti-sheep-'+variant}>
  <span className="ti-sheep-shadow"/>
  <span className="ti-sheep-leg ti-sheep-leg-a"/>
  <span className="ti-sheep-leg ti-sheep-leg-b"/>
  <span className="ti-sheep-leg ti-sheep-leg-c"/>
  <span className="ti-sheep-leg ti-sheep-leg-d"/>
  <span className="ti-sheep-wool"><i/></span>
  <span className="ti-sheep-tail"/>
  <span className="ti-sheep-face"><i/></span>
  <span className="ti-sheep-ear"/>
 </span>;
}

export function SheepProcession(){
 return <div className="ti-sheep-track" aria-hidden="true">
  <div className="ti-sheep-flock">{[0,1,2].map(i=><Sheep key={i} variant={i}/>)}</div>
 </div>;
}
