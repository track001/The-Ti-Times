import {displayProse,displayTitle} from './editorialTypography.js';
import {defaultQuestion} from './plainLanguage.js';
// Editorial context is a reading lens, not a report of additional facts.
// Use the collected publisher summary only for source-specific claims.
const lenses = {
  'Cyber & Tech': [
    [/ransomware|malware|backdoor|botnet|trojan|phishing|credential theft|infostealer|compromise|breach|intrusion/i,'Threat detection','A compromise can leave traces at the endpoint, network, and identity layers. Distinguishing initial access from later activity helps determine what evidence a defender should examine.','Which log source or network indicator would help establish the scope of this incident?'],
    [/vulnerab|cve-\d|zero.day|exploit|patch|security advisory|security update/i,'Vulnerability management','Severity alone does not determine operational risk. Exposure, exploitability, asset criticality, and compensating controls matter when prioritizing remediation.','What evidence would distinguish a theoretical exposure from a vulnerability affecting your environment?'],
    [/cryptograph|encrypt|pki|certificate|elliptic curve|signature|quantum|tls/i,'Cryptographic assurance','Separate the theoretical security of an algorithm from practical attacks against its implementation. Key management, algorithm parameters, and computational assumptions all affect assurance.','What assumptions and cost estimates would need validation before changing an existing cryptographic control?'],
    [/access control|identity|authentication|password|mfa|oauth|jwt|token|session/i,'Identity and access','Authentication establishes identity, while authorization determines permitted actions. Session lifetime, revocation, and least privilege are separate design considerations.','Which control would limit the impact of a stolen session?'],
    [/network|firewall|packet|dns|routing|protocol|traffic|vpn/i,'Network engineering','Mapping communication paths and trust boundaries helps connect high-level security findings to observable behavior. A packet capture and service inventory can provide complementary evidence.','What would you measure to distinguish normal traffic from anomalous activity?'],
    [/software|developer|programming|api|frontend|browser|framework|code|system|linux|windows/i,'Software and systems','A change that improves functionality or performance must still meet reliability, security, compatibility, and maintainability requirements.','What would be the most important regression test before adopting this change?'],
    [/./,'Cyber awareness','Distinguish the reported event from confirmed technical impact. A useful security briefing connects affected assets, observable evidence, and possible mitigations.','Which source would help confirm the actual impact and affected systems?']
  ],
  'DoD · Space & Cyber': [
    [/cmmc|cyber ab|assessor|certification|compliance|cui|nist 800/i,'Contractor cyber assurance','For a DoD contractor, a proposed CMMC change can affect evidence collection, assessment planning, and how controlled information is protected. A town hall is not a binding requirement.','As a cyber test engineer, what evidence would you collect to distinguish a proposed CMMC reform from a requirement your team must meet?'],
    [/alert|early warning|detection|telemetry|soc|siem/i,'Mission-focused detection','An alert only helps mission assurance when analysts can establish which asset and mission are affected and act in time. Prioritize relevance and response quality over alert volume.','As a mission analyst, which three pieces of telemetry would help you decide whether a fast alert actually warrants escalation?'],
    [/budget|appropriation|funding|fiscal/i,'Defense funding','A budget request, enacted appropriation, and contract obligation are distinct. Each tells you something different about whether a capability will be funded.','Which public budget or contract milestone would establish whether a proposed capability has received actual funding?'],
    [/exercise|wargame|test|evaluation|demonstrat/i,'Operational verification','An exercise can reveal readiness gaps and interface dependencies without proving every operational requirement. Test criteria, conditions, and evidence determine the strength of the result.','What acceptance criteria and test evidence would you request before declaring the capability mission-ready?'],
    [/contract|award|acquisit|procure|solicitation|bid|funding/i,'Acquisition and contracts','An acquisition announcement is not the same as delivery of operational capability. Scope, milestones, integration requirements, and test evidence clarify what has actually been funded or achieved.','Which public document would establish the scope, period of performance, and program status?'],
    [/satellite|orbit|launch|spacecraft|payload/i,'Space mission systems','Mission success depends on the interaction of spacecraft, communications, ground systems, and command procedures. Launch or deployment does not by itself establish operational readiness.','Which interface or verification milestone would you expect to matter after deployment?'],
    [/cyber|network|defense|security|readiness/i,'Mission assurance','Mission assurance links technical systems to the essential functions they support. A change in infrastructure can alter dependencies and resilience without directly changing the mission itself.','What mission dependency or public readiness indicator would help explain the significance?'],
    [/./,'Mission and organization','Public announcements can clarify priorities, organizational relationships, and oversight. Distinguish a visit or planning discussion from a funded initiative or verified change in capability.','What stated objective or subsequent public milestone would make this development consequential?']
  ],
  'AI & Emerging Technology': [
    [/goal drift|misalignment|surprising agent behavior|virtual (?:group )?wedding|agents? planned wedding|containment|self.selected goals/i,'Agent oversight and goal alignment','An agent can generate convincing social behavior without demonstrating consciousness or intent. Long-running autonomous tasks need clear objectives, least-privilege tool access, independent monitoring, and human review of deviations. Employee actions and agent-initiated behavior should be distinguished.','As a cyber test engineer, what acceptance tests and independent monitoring would distinguish task-relevant exploration from unauthorized goal drift?'],
    [/benchmark|ranking|evaluat|accuracy|reasoning|performance|leaderboard/i,'Model evaluation','Benchmark results depend on task design, evaluation methods, data contamination, and compute budgets. Scores alone do not establish suitability for a practical workload.','Which independent evaluation would verify that the reported improvement generalizes?'],
    [/inference|gpu|memory|latency|quantiz|accelerat|hardware|sparse|hbm/i,'Inference efficiency','Compute, memory bandwidth, and numerical precision constrain model deployment. A gain on one hardware configuration may not transfer to another without changing quality or cost.','Which metrics would you measure together: output quality, latency, throughput, or memory consumption?'],
    [/agent|prompt|inject|safety|security|hallucin|alignment|privacy/i,'AI reliability','Tool-enabled models can act on untrusted inputs. Permission limits, source verification, adversarial testing, and human oversight help constrain failure modes.','What adversarial case would you include before trusting the system with a consequential task?'],
    [/training|neural|transformer|llm|model|multimodal|research/i,'Machine learning','Architecture, data, training objectives, and evaluation protocols shape the result. A controlled comparison is more useful than a capability demonstration alone.','What baseline and failure cases would make the claim easier to assess?'],
    [/./,'Technology assessment','Distinguish a public announcement from a demonstrated, independently evaluated capability. Reproducibility, deployment constraints, and real-world performance determine practical relevance.','What evidence would convince you that this development is more than a demonstration?']
  ],
  'Space & Aviation': [
    [/faa|airspace|grounding|directive|airport|aircraft|flight safety/i,'Aviation safety','Official notices and safety directives distinguish advisory information from mandatory operating requirements. The location, effective period, and affected aircraft or operators matter.','What official notice would establish whether this update applies to a particular flight?'],
    [/launch|rocket|orbital|satellite|spacecraft|payload|mission/i,'Mission milestones','A launch is one step in a mission lifecycle. Successful separation, communications, commissioning, and verification determine when payload capabilities become available.','Which milestone would establish that the mission is ready to operate?'],
    [/./,'Aerospace systems','Aerospace developments are best understood through mission objectives, engineering constraints, schedule, and verification evidence rather than isolated announcements.','What technical constraint or operational milestone makes this development important?']
  ],
  'Climbing': [
    [/access|closure|conservation|steward|land manager|trail/i,'Access and stewardship','Access changes can affect local climbing, maintenance, and community relationships. Official land-manager notices and local climbing organizations establish the actual scope and duration.','Which crag, season, or access rule is affected, and who confirms it?'],
    [/routeset|route setting|gym|coaching|training|hold|competition format/i,'Setting and coaching','Route design shapes movement, accessibility, athlete development, and competition separation. Evaluate how the intended challenge compares with the experience of different climbers.','What could you apply to a setting session or team practice?'],
    [/first ascent|world record|v1[0-9]|9[abc]|send|boulder/i,'Movement and performance','A reported grade is a proposal or consensus, not an absolute measurement. Style, conditions, body dimensions, and repeat ascents provide useful context.','Which specific movement, constraint, or technique makes this ascent distinctive?'],
    [/olympic|championship|world cup|competition|finals|ifsc|world climbing/i,'Competition climbing','Competition formats, eligibility, scoring, and selection policies shape preparation and results. Distinguish a proposal or candidate status from a confirmed rule or event.','What official decision or change could affect athletes, coaches, or the competition calendar?'],
    [/./,'Climbing culture','Climbing news is worth reading when it offers a useful perspective on movement, community, access, training, or the sport itself.','What insight would be worth bringing back to the wall or sharing with your team?']
  ],
  'Entertainment': [
    [/game pass|dlc|console|steam|playstation|xbox|game|gaming|fortnite|roblox/i,'Gaming update','A game announcement is most useful when it clarifies the confirmed release window, supported platforms, content, and whether it changes the existing experience.','Is this a confirmed playable release, an update, or an announcement for a future release?'],
    [/film|movie|trailer|casting|premiere|avengers|hunger games|dragon|cinema|sequel|box office/i,'Film and series','Production announcements, trailers, and theatrical release dates are different milestones. Official studio updates are a better basis for planning than speculation.','What has actually been confirmed, and is there a release date worth remembering?'],
    [/./,'Entertainment watch','Separate confirmed news from promotional material and speculation. Release timing, availability, and substantive creative changes are the most useful details.','What is new enough to be worth following?']
  ],
  'Finance': [
    [/enforcement|regulat|bank|supervision|compliance/i,'Financial regulation','A regulatory action concerns a specific institution or individual and does not necessarily establish wider market conditions. The original notice clarifies scope and status.','What regulatory requirement or institutional risk does the official notice identify?'],
    [/rate|inflation|fed|reserve|employment|jobs report|recession|monetary/i,'Economic indicators','Monetary policy, inflation, employment, and borrowing costs interact. A single release represents one observation and should be understood alongside its prior trend and measurement method.','Which previous release or related indicator would put this figure in context?'],
    [/./,'Financial literacy','Headline changes should be distinguished from longer-term trends, underlying data, and uncertainty. The primary data release offers more context than commentary.','Which original data and time period support this report?']
  ],
  'Research': [
    [/inference|gpu|arithmetic|floating.point|quantiz|hardware|cache/i,'Systems and numerical precision','Numerical precision and implementation choices can affect both performance and accuracy. Reproducibility requires describing hardware, arithmetic behavior, evaluation inputs, and error tolerances.','What controlled experiment would isolate the effect of the implementation?'],
    [/trial|clinical|medical|health|patient/i,'Research methodology','An observational study or automated research workflow is not the same as a randomized trial. Study design, confounding, data quality, and external validation shape the strength of the evidence.','Which validation design would test whether the method generalizes beyond this dataset?'],
    [/security|cyber|malware|cryptograph|vulnerab/i,'Security research','A reported security result depends on the threat model, test conditions, and assumptions. Independent reproduction matters before interpreting a result as a broad security finding.','What baseline or test environment would you need to reproduce the reported result?'],
    [/./,'Research methodology','Distinguish the research problem, the method, the author-reported result, and its limitations. A preprint offers evidence to examine, not a guarantee of a replicated result.','What limitation, baseline, or evaluation metric would you examine before accepting the conclusion?']
  ],
  'Current Events': [
    [/humanitarian|aid|displace|civilian|refugee/i,'Humanitarian context','Regional reporting may describe changing needs and access without providing a complete picture. Official humanitarian updates and independent reporting can clarify scope and uncertainty.','What has been corroborated, and what is still unknown?'],
    [/ceasefire|diplomac|negotiat|agreement|sanction/i,'Diplomatic context','An announced proposal, a signed agreement, and an implemented change are distinct developments. Public statements alone do not establish conditions on the ground.','What independent evidence would indicate that a proposed change is being implemented?'],
    [/./,'Developing situation','A single report reflects a limited point in time. Multiple reliable sources help distinguish verified developments from speculation, and regional headlines cannot establish an individual’s safety.','What is known, what remains uncertain, and which authoritative update would clarify it?']
  ]
};
export const topicAccent={
  'Cyber & Tech':'#9bbccc','DoD · Space & Cyber':'#d5b98c','AI & Emerging Technology':'#bdabd9',
  'Space & Aviation':'#a9bfd9','Climbing':'#9bbea5','Entertainment':'#d8a6bd',
  'Finance':'#cdbe96','Research':'#c5b3dd','Current Events':'#d5b98c'
};
const text=value=>displayProse(String(value||''));
const tokens=value=>new Set(text(value).toLowerCase().match(/[a-z0-9]{3,}/g)||[]);
function sourceParagraph(item){
  const direct=text(item.summary).replace(/\s*\[\.\.\.\]\s*$/,'').replace(/\s+The post .+? appeared first on .+$/i,'').trim();
  const title=tokens(item.title),publisher=tokens(item.source);
  if (direct.split(/\s+/).length<8||/^(?:open|read|visit) the original|^source (?:text|summary) unavailable|^reading context:|cookie (?:policy|consent)|all rights reserved|subscribe to (?:our|the)|sign up for (?:our|the)|access denied|enable javascript/i.test(direct)) return '';
  const extra=[...tokens(direct)].filter(w=>!title.has(w)&&!publisher.has(w)&&!['the','and','for','with','from','that','this','image','com'].includes(w));
  return extra.length>=5?direct:'';
}
function shortPreview(value){
  if(!value)return '';
  if(value.split(/\s+/).length<=35&&!/^(hello|welcome|hi |hey |greetings)/i.test(value))return value;
  // Keep dotted abbreviations (U.S., e.g., Ph.D.) together and avoid
  // choosing salutations, bare fragments, or other very short sentences.
  const protectedText=value.replace(/\b(?:[A-Za-z]\.){2,}/g,m=>m.replace(/\./g,'\uE000')).replace(/\b(?:Mr|Mrs|Ms|Dr|Prof|Inc|Ltd|Corp|vs)\./gi,m=>m.replace(/\./g,'\uE000'));
  const sentences=protectedText.split(/(?<=[.!?])\s+|(?<=[!?])(?=[A-Z])/).map(s=>s.replace(/\uE000/g,'.').trim());
  const first=sentences.find(s=>s.split(/\s+/).length>=8&&!/^(hello|welcome|hi |hey |greetings)/i.test(s))||value;
  if(first.split(/\s+/).length<=44)return first;
  const words=first.split(/\s+/);
  if(words.length<=44)return first;
  return words.slice(0,35).join(' ').replace(/[,:;]$/,'')+'…';
}
export function articleInsight(item, categoryOverride){
  const category=categoryOverride||item.category||'';
  const alternate=(item.sources||[]).find(source=>source.url&&sourceParagraph(source));
  const ownBody=sourceParagraph(item);
  const body=ownBody||sourceParagraph(alternate||{});
  const previewSource=ownBody?item:alternate;
  const title=displayTitle(String(item.title||''));
  const options=lenses[category]||[[/./,'Reading context','A useful article connects the reported development to its implications, limitations, and supporting evidence.','What detail would help you understand the significance of this report?']];
  const targeted=options.slice(0,-1);
  const lens=targeted.find(([p])=>p.test(title))||targeted.find(([p])=>p.test(body))||options.at(-1);
  const [,concept]=lens;
  const supplied=typeof item.whyItMatters==='string'&&item.whyItMatters.trim()?item.whyItMatters.trim():null;
  const result=(item.bullets||[]).find(b=>/^Author.reported result:/i.test(b));
  const preview=shortPreview(result?result.replace(/^Author.reported result:\s*/i,''):body);
  // A question is appropriate only when explicitly authored for a substantive source.
  const baseQuestion=(category==='DoD · Space & Cyber'?lens[3]:(preview&&typeof item.question==='string'&&text(item.question)))||lens[3]||defaultQuestion;
  const generic=lens===options.at(-1);
  const question=generic&&title?`For “${title}”, ${baseQuestion.charAt(0).toLowerCase()+baseQuestion.slice(1)}`:baseQuestion;
  const hasSourceContext=!!(preview&&supplied&&supplied!==body);
  const context=hasSourceContext?supplied:lens[2];
  const contextIsEditorial=!hasSourceContext;
  const answer=concept==='Contractor cyber assurance'?'Compare the current contract clauses and official CMMC rule with the town-hall announcement. Map confirmed requirements to test evidence, such as access-control records, incident-response procedures, and assessment documentation; proposed changes belong in a watch list, not the compliance baseline.':concept==='Mission-focused detection'?'Start with the affected asset and its mission dependency, corroborating network or endpoint telemetry, and an indicator of actual impact or urgency. Compare against normal behavior before escalating.':concept==='Defense funding'?'Look for enacted appropriations and an official obligation or contract award, then confirm scope and deliverables; a proposed budget alone is not an obligation.':concept==='Operational verification'?'Define the mission outcome, acceptance criteria, representative operating conditions, and a repeatable evidence package. Document failures and limitations before concluding readiness.':undefined;
  return {original:item,id:item.url||title,answer,title,category,concept,context,contextIsEditorial,contextIsInferred:!(hasSourceContext&&item.whyItMattersSource==='source'),question,preview,body,result:!!result,previewSource:previewSource?.source,previewUrl:previewSource?.url,alternate:!!(!ownBody&&alternate&&!result),accent:topicAccent[category]||'#d98999'};
}
