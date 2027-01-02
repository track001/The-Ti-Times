import React from 'react';
import {displayProse} from './editorialTypography.js';

const notes={
 '/abs/2612.49216':[
  'A small language model still needs a large table to decide which word fragment comes next. Moving that table into memory can slow down a phone or laptop, even when the rest of the model fits.',
  'SLMCoach keeps parts of the table that are likely to come up again in the same conversation. On one dialogue benchmark, the authors reported a 51.5% drop in peak GPU memory use. The study is a preprint, and the result depends on how often the conversation reuses that information.'
 ],
 '/news/14-year-old-leo-cea-kicks-off-the-new-year-with-5-14d-send/':[
  'On New Year’s Day, 14-year-old Leo Cea climbed Omen Nomen in Arco, Italy. Stefano Ghisolfi’s route is graded 9a, the European equivalent of 5.14d.',
  'What stands out is how often Cea has climbed at that level. Gripped counted nine sport routes at 5.14d or harder on his climbing log. He’d already climbed a 5.15a in Spain at 13.'
 ],
 '/stargazing/venus-mars-and-jupiter-put-on-a-show-this-january-heres-when-to-see-them':[
  'Look for Venus before sunrise in January. Mars and Jupiter are getting brighter as they approach opposition, when Earth passes between a planet and the sun.',
  'The moon makes a useful guide on Jan. 23. Around 8:30 p.m., look low in the eastern sky. Jupiter should be about three degrees above the moon, roughly the width of six full moons.'
 ],
 '/games/the-elder-scrolls/its-happening-skyblivion-finally-has-a-release-date/':[
  'Skyblivion is scheduled for March 20, 2027. That’s 21 years to the day after Oblivion came out.',
  'The volunteers have spent years rebuilding Oblivion inside Skyrim’s engine. If the name sounds familiar, Bethesda also released its own remaster in 2025. This is a separate fan project that started in 2012.',
  'The team showed more than half an hour of footage in its final developer diary. It also plans to rebuild the nine add-ons, including Shivering Isles, after the main game launches.'
 ],
 '/2027/01/foxit-confirms-admin-console-breach.html':[
  'Foxit says attackers used a flaw in its Admin Console to access integration settings and credentials belonging to other customers. The issue matters to organizations that connect Foxit to Microsoft Entra for sign-in or directory sync.',
  'Foxit patched the flaw, but the patch couldn’t invalidate secrets an attacker might already have copied. Those credentials could still let an application identify itself to Microsoft.',
  'Foxit asked administrators to revoke affected app secrets, pause directory synchronization, and wait for further guidance before adding new credentials. The company was still investigating the scope of the breach.'
 ]
};
export default function PublisherPage({item,fallback=null}){
 let url;
 try {url=new URL(item.url)} catch {return fallback}
 const note=/^(www\.)?(pcgamer\.com|thehackernews\.com|gripped\.com|space\.com|arxiv\.org)$/.test(url.hostname)&&notes[url.pathname];
 const abstract=/^(www\.)?arxiv\.org$/.test(url.hostname)&&item.abstractText;
 const paragraphs=note|| (abstract?[abstract]:Array.isArray(item.readingParagraphs)&&item.readingParagraphs.length?item.readingParagraphs:null);
 if(!paragraphs)return fallback?<div style={{color:'#d0cdd4',lineHeight:1.58,width:'100%',margin:'8px 0',overflowWrap:'anywhere'}}>{fallback}</div>:null;
 return <div className="inline-story-copy" style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',gap:10,width:'100%',maxWidth:'none',color:'#d0cdd4',lineHeight:1.58,margin:'8px 0',overflowWrap:'anywhere'}}>
  {!note&&<small>{abstract?'Abstract':('Excerpt from '+(item.source||'the publisher'))}</small>}
  {paragraphs.map((line,i)=><div key={i}>{displayProse(line)}</div>)}
 </div>;
}
