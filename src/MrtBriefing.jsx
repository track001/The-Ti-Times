import React from 'react';
import {Shield,BookOpen,ExternalLink,ChevronDown} from 'lucide-react';
import './mrtBriefing.css';

const strategy='https://media.defense.gov/2026/Dec/23/2004050193/-1/-1/1/2026-CYBER-STRATEGY.PDF';
const cuba='https://www.reuters.com/world/us/trump-says-us-struck-military-targets-cuba-destroyed-weapons-2026-12-28/';
const priorities=[
 ['I. Integrate Cyber Across All Domains','pp. 3–4','Cyber is a Joint Force capability, not an isolated IT function. The strategy prioritizes early integration into planning and training, resilient systems and infrastructure, protection of AI models, and industry partnerships.','For mission assurance, understand what a system enables and how loss of its availability, integrity, or confidentiality could affect the supported mission.'],
 ['II. Contest Threats in Cyberspace','pp. 5–6','The strategy emphasizes strategic effects rather than activity counts, coordination with partners, and prioritization within applicable authorities.','Distinguish the observed event from its assessed consequences. Document evidence, uncertainty, and the relationship between technical findings and mission outcomes.'],
 ['III. Organize to Dominate','pp. 6–7','CYBERCOM 2.0 emphasizes specialized, adaptable personnel, improved training, and clearer command relationships, with success measured by Joint Force outcomes.','Develop domain understanding, technical depth, and clear communication. A useful assessment explains mission impact, not just the number of findings.']
];
const initiatives=[
 'Implement the revised cyber force generation model (CYBERCOM 2.0).',
 'Integrate cyber for American advantage in the Western Hemisphere.',
 'Establish a framework for contesting adversaries in cyberspace.',
 'Optimize cyber force structure and employment.',
 'Unify cyber and intelligence efforts relating to China.',
 'Accelerate super intelligence (SI) and machine learning adoption.',
 'Integrate cyber into Department plans.',
 'Develop outcomes-oriented private-sector partnerships.',
 'Advance ally and partner burden-sharing and security cooperation.',
 'Strengthen defensive cyber posture and critical infrastructure resilience.'
];
function Fold({title,meta,children}){return <details className="mrt-fold"><summary><span>{title}{meta&&<small>{meta}</small>}</span><ChevronDown size={19} aria-hidden="true"/></summary><div className="mrt-fold-body">{children}</div></details>}
export default function MrtBriefing(){return <section className="mrt-page" aria-labelledby="mrt-title">
 <header className="mrt-heading"><span className="mrt-kicker"><Shield size={17}/> Professional development · Public sources only</span><h2 id="mrt-title">MRT-C</h2><p>Mission assurance, cyber strategy, and training reference.</p></header>
 <article className="mrt-card"><div className="mrt-kicker">Strategy briefing · December 2026</div><h3>2026 Cyber Strategy</h3><p>Unclassified summary of the Department of War (DoW) strategy, released December 23. The central shift is from treating cyber as a separate function to measuring its contribution to Joint Force outcomes.</p><a className="mrt-source" href={strategy} target="_blank" rel="noopener noreferrer"><BookOpen size={17}/> Read the official strategy (PDF)<ExternalLink size={15}/></a>
 <h4>Three strategic priorities</h4>{priorities.map(([title,meta,summary,meaning])=><Fold key={title} title={title} meta={meta}><p>{summary}</p><p><strong>Analyst perspective:</strong> {meaning}</p></Fold>)}
 <Fold title="Ten strategic initiatives" meta="Action plan · p. 8"><ol>{initiatives.map(item=><li key={item}>{item}</li>)}</ol></Fold>
 </article>
 <article className="mrt-card"><div className="mrt-kicker">Public developments · December 28, 2026</div><h3>Cuba: initial publicly reported development</h3>
 <div className="mrt-caution"><strong>Phase I is not confirmed.</strong> The public strategy is not a Cuba operational order. Its numbered priorities and initiatives are not operation phases.</div>
 <dl className="mrt-evidence"><div><dt>What is reported</dt><dd>Reuters reported the President's announcement of U.S. military strikes on Cuba. The stated rationale was protection of U.S. security. The announcement alone does not independently establish the outcomes.</dd></div><div><dt>Connection to the strategy</dt><dd>Priority I and Action Plan Initiative 2 explicitly connect integrated cyber capabilities to homeland defense and the Western Hemisphere. Initiatives 7 and 10 address planning integration and defensive resilience. These are policy-level connections, not evidence of cyber participation in Cuba.</dd></div><div><dt>What is unknown</dt><dd>No Cuba-specific Phase I, cyber mission assignment, operational sequence, intended end state, or MRT-C involvement is established by the public strategy or this report.</dd></div><div><dt>What to follow</dt><dd>Further public government statements, independently verified reporting, diplomatic responses, and confirmed implications for civilian infrastructure and regional security.</dd></div></dl>
 <a className="mrt-source" href={cuba} target="_blank" rel="noopener noreferrer">Reuters · December 28 reporting <ExternalLink size={15}/></a></article>
 <article className="mrt-card"><h3>Analyst study notes</h3><p>General learning points for mission assurance, not tasking or an intelligence assessment.</p><div className="mrt-study"><Fold title="Mission impact vs. technical severity"><p>A serious technical issue does not automatically mean mission failure. Establish the supported function, dependencies, evidence, and confidence before describing impact.</p></Fold><Fold title="Evidence and confidence"><p>Separate a source's stated claim, independently corroborated facts, analytic judgments, and information gaps. A policy document is not proof that a specific operation used a capability.</p></Fold><Fold title="Terminology"><dl><dt>DCI</dt><dd>Defense Critical Infrastructure.</dd><dt>CEaaS</dt><dd>Cyber Effects as a Service: Department-directed industry services and outcomes, as discussed on page 4.</dd><dt>SI / ML</dt><dd>Super intelligence (the strategy's term) and machine learning.</dd><dt>CYBERCOM 2.0</dt><dd>Revised cyber force generation model, covering expertise, agility, and organization.</dd></dl></Fold></div></article>
 <article className="mrt-card"><h3>Model training & slide library</h3><p>Reserved for approved public training references and future study modules.</p><small>Do not upload internal, controlled unclassified, or classified material to this public-hosted newspaper. Non-public training requires an approved storage and access environment.</small></article>
 </section>}
