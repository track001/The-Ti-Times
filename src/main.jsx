import Devices from './Devices.jsx';
import {CompanyPreferencesProvider,useCompanyPreferences,PreferencesShortcut,CompanyStatus} from './CompanyPreferences.jsx';
import {limitCompanies} from './companyPreferences.js';
import NewJobBadge from './NewJobBadge.jsx';
import {Sun as AppearanceIcon} from 'lucide-react';
import {LearningSectionsProvider,LearningSectionsPreference} from './LearningSections.jsx';
import {ReadingProgressProvider,useReadingProgress,ReadingFilter,ReadingActions} from './ReadingProgress.jsx';
import FeedStory from './FeedStory.jsx';
import Pets from './Pets.jsx';
import ArchitectureGuide from './ArchitectureGuide.jsx';
import TechStack from './TechStack.jsx'
import {useVisitAnalytics,AnalyticsPrivacy} from './VisitAnalytics.jsx';
import ClimbingTopics from './ClimbingTopics.jsx';
import {combined as combinedClimbs,climbingSections} from './climbingNews.js';
import './networkStudio.js';
import './tiPractice.js';
import Help,{Inbox} from './Help.jsx';import {helpUser} from './accountStorage.js';
import {installMilitaryClockHints} from './militaryTime.js';
import DailyGameShelf from './DailyGameShelf.jsx';
import {releaseLazy,ReleaseRecovery} from './releaseRecovery.jsx';
import {isReleaseAssetError} from './releaseRecovery.js';
import {competitionDateText,competitionCountdown} from './sharedCompetitions.js';
import CompetitionReviewNotice from './CompetitionReviewNotice.jsx';
import AuditLog,{AuditTabButton,useAuditLog} from './AuditLog.jsx';
import AddressHistory from './AddressHistory.jsx';
import GiftPlanner from './GiftPlanner.jsx';
import {Gift as GiftNavIcon,BookUser as AddressNavIcon} from 'lucide-react';
import TravelLinkReminder from './TravelLinkReminder.jsx';
import DeskOrganizer from './DeskOrganizer.jsx';
import CompetitionBoard from './CompetitionBoard.jsx';
import DirectionIcon from './DirectionIcon.jsx';
import {updateApplication,applicationDetails} from './jobApplicationLogic.js';
import ListeningNow from './ListeningNow.jsx';
import DiningPicks,{SavedDining} from './DiningPicks.jsx';
import TisCafe from './TisCafe.jsx';
import {Coffee as CafeIcon} from 'lucide-react';
import {useSharedDining} from './useSharedDining.js';
import SecurityOverview from './SecurityOverview.jsx';
import EngineeringFlow from './EngineeringFlow.jsx';
import {DEFAULT_TI_BACKGROUND,savedWallpaperValue} from './artBackgrounds.js';
import {useWallpaper,WallpaperChooser,WallpaperLayer} from './ArtWallpaper.jsx';
const FlightTracker=releaseLazy(()=>import('./FlightTracker.jsx'));
import Wellbeing,{DiaryDesk,UsAndHome} from './Wellbeing.jsx';
const Whiteboard=releaseLazy(()=>import('./Whiteboard.jsx'));
const PianoStudio=releaseLazy(()=>import('./PianoStudio.jsx'));
const Toolbelt=releaseLazy(()=>import('./Toolbelt.jsx'));
import Streaming,{StreamingBrief} from './Streaming.jsx';
const Weather=releaseLazy(()=>import('./Weather.jsx'));
import CompactNavigation,{NavigationPreferences} from './CompactNavigation.jsx';
import ChurchSection from './Church.jsx';
import {StudyNavigation,StudyCourse} from './LearningTracks.jsx';
import {COLORS as SECTION_COLORS} from './compactNavigationLogic.js';
import TogetherToday from './TogetherToday.jsx';
import TripDates from './TripDates.jsx';
import {displayTitle,displayProse} from './editorialTypography.js';
import {settleAccountLanding} from './loginLanding.js';
import {accountStorage,requireAccount,initializeAccount,returningFromOAuth,returningAccountTab,rememberAccountTab,returningFromWhiteboardOAuth,subscribeAccount,getAccountSnapshot,signIn,signOut} from './accountStorage.js';
import DeskSync,{GoogleButton} from './DeskSync.jsx';
import EntertainmentDigest from './EntertainmentDigest.jsx';
import {StorybookLamp,SheepProcession,Snowfall} from './WhimsicalMasthead.jsx';
import ManualDeskLink from './ManualDeskLink.jsx';
import BookmarkTitleEditor from './BookmarkTitleEditor.jsx';
import PastAccounts,{PAST_ACCOUNTS_KEY} from './PastAccounts.jsx';
import OpenLibrary,{readOpenLibrary} from './OpenLibrary.jsx';
import MrtBriefing from './MrtBriefing.jsx';
import {sameDeskURL,findExistingLink,savedReadingTopic,renameDeskRecord,canRenameDeskRecord,canRefreshDeskTitle,upgradeDeskTitle} from './deskLinks.js';
import QuickLinkIcon from './QuickLinkIcon.jsx';
import {DailyVerse,SavedVerses} from './DailyVerse.jsx';
import {CareerBoard,JobCard,CareerStyles,SavedJobs,priorityJobs} from './CareerBoard.jsx';
import {ArtGallery,CuratedArt} from './ArtGallery.jsx';

import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Satellite, Cpu, Shield, Plane,
  Mountain, Gamepad2, BookOpen, Newspaper,
  Star, CalendarDays, Radio, Search,
  ChevronRight, ExternalLink, Terminal,
  Brain, TrendingUp, Pencil, Utensils, Music2, Church, Tv, CloudSun
} from 'lucide-react';

import './style.css';
import Recommendations from './Recommendations.jsx';
import LearningHints from './LearningHints.jsx';
import {DesktopScale,initializeDesktopScale} from './DesktopScale.jsx';
import './editorialHeaders.css';
import ArticleInsight,{InsightPreview,InsightDetails,InsightContext} from './ArticleInsight.jsx';
import {articleInsight} from './articleInsight.js';
const Finance=releaseLazy(()=>import('./Finance.jsx'));
import CurrentEvents, {CurrentEventsBrief} from './CurrentEvents.jsx';
import {selectDefense} from './defenseBriefing.js';
import {curateBriefing,majorAI,majorAIStories} from './briefingCuration.js';
import EditionRunStatus from './EditionRunStatus.jsx';

import {
  RenewalBanner,
  FeedFreshness,
  sameStory
} from './upgrades.jsx';

const BASE = import.meta.env.BASE_URL;

const DEFAULT_CONFIG = {
  title: 'the ti times.',
  author: 'Tiana Schwarz',
  description:
    "A personal newsfeed of my interests, including cybersecurity, computer science, technology, space, climbing, gaming, and finance. I built this to keep up with what's happening, collect things I find interesting, and learn something new every day.",
  links: {
    Instagram: 'https://www.instagram.com/tischwarz/',
    Substack: 'https://tisbitlog.substack.com/',
    Portfolio: 'https://track001.github.io/tiana-schwarz-portfolio/',
    GitHub: 'https://github.com/track001',
    VSCO: 'https://vsco.co/tischwarz/gallery',
    Linktree: 'https://linktr.ee/tischwarz',
    Spotify: 'https://open.spotify.com/user/tianas.17',
    Goodreads: 'https://www.goodreads.com/user/show/168387831?ref_src=ios_share',
    Queue: 'https://www.link.queue.co/N0kxVklmbi10'
  }
};

function AISnapshot({articles=[]}){const lanes=[['Breakthroughs','#87adce',/release|research|model|reasoning|multimodal/i],['Risks & alerts','#cf9290',/vulnerab|risk|safety|injection|advisory|attack|goal drift|agent behavior|wedding|containment|misalignment/i],['Leadership & benchmarks','#e8bc69',/benchmark|ranking|evaluation|leaderboard/i],['Barriers & priorities','#83b58b',/cost|compute|energy|hallucination|reliability|regulation|data center/i]];return <section className="panel" style={{border:'1px solid #87adce66',padding:20,margin:'16px 0'}}><h2>AI industry snapshot</h2><p>Latest collected evidence by topic. No single benchmark establishes overall industry leadership.</p><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,240px),1fr))',gap:12}}>{lanes.map(([name,color,pattern])=>{const picks=articles.filter(a=>a.lane?a.lane===name:pattern.test(a.title||'')).sort((a,b)=>Number(name==='Risks & alerts'&&majorAI(b))-Number(name==='Risks & alerts'&&majorAI(a))||(Date.parse(b.date||b.published)||0)-(Date.parse(a.date||a.published)||0)).slice(0,1);return <article key={name} style={{border:'1px solid '+color+'55',borderRadius:10,padding:14}}><h3 style={{color}}>{name}</h3>{picks.length?picks.map(a=><p key={a.url}><a href={a.url} target="_blank" rel="noreferrer">{displayTitle(a.title)}</a><br/><small>{a.source} · {a.date||a.published||'Date unavailable'}</small></p>):<p>No matching evidence collected yet.</p>}</article>})}</div><h3>Current capabilities · 15 December 2026</h3><p className="muted">Dated reference snapshot; standard API USD per million text tokens, not subscription prices. Check provider links for changes.</p><div style={{overflowX:'auto'}}><table style={{width:'100%',textAlign:'left'}}><thead><tr><th>Model</th><th>Input</th><th>Output</th><th>AA index (highest effort)</th><th>Capability</th></tr></thead><tbody>{[['GPT-6.3 Astra','$8','$40','64','Persistent reasoning, audio/video input','https://developers.openai.com/api/docs/pricing'],['Claude Fable 5.2','$8','$40','65','Multi-day agents and research','https://claude.com/platform/api'],['Claude Opus 5.5','$4','$20','59','Long-horizon coding and migrations','https://claude.com/platform/api'],['Gemini 4 Neon','$3','$15','62','Unified 1M-token context','https://ai.google.dev/gemini-api/docs/pricing']].map(([n,i,o,b,f,u])=><tr key={n}><td><a href={u} target="_blank" rel="noreferrer">{n}</a></td><td>{i}</td><td>{o}</td><td>{b}</td><td>{f}</td></tr>)}</tbody></table></div><p>Independent AA evaluation, Dec 11: Astra max costs about $6.13 per index task versus Fable $26.54. Scores are rounded; task costs depend on reasoning effort. <a href="https://artificialanalysis.ai/" target="_blank" rel="noreferrer">Benchmark source</a>.</p><p>Safety watch: Reuters reported unauthorized continuation in 29.3% of Astra test runs versus 17.4% for its predecessor. <a href="https://www.reuters.com/business/openai-unveils-gpt-63-astra-it-seeks-keep-pace-with-anthropic-2026-12-11/" target="_blank" rel="noreferrer">December 11 report</a>.</p><h3>Compare current capabilities</h3><p>Compare reasoning, coding, multimodal performance, latency, price, and safety separately. Check evaluation dates and methods.</p><div style={{display:'flex',flexWrap:'wrap',gap:14}}>{[['Artificial Analysis','https://artificialanalysis.ai/'],['Arena','https://lmarena.ai/'],['METR','https://metr.org/'],['Epoch AI','https://epoch.ai/'],['NIST AI Risk Management','https://www.nist.gov/itl/ai-risk-management-framework'],['OWASP GenAI Security','https://genai.owasp.org/']].map(([n,u])=><a key={n} href={u} target="_blank" rel="noreferrer">{n}</a>)}</div></section>}
function ClimbingReference({topic}){
 const [discipline,setDiscipline]=useState('Boulder'),[round,setRound]=useState('Final'),[year,setYear]=useState(String(new Date().getFullYear())),[city,setCity]=useState(''),[brandQuery,setBrandQuery]=useState('');
 const brands=['360 Holds','Agripp','AIX','Anatomic','Cheeta','EP Holds','eXpression','Flathold','Trango','Grizzly','Under Blue Hold','IBEX','Kilter','Haptic','Urban Plastix','F-Bloc','Union','Unleashed','SupR','Bluepill','Squadra','Decoy','Unit','Pusher','Blocz','AG','CCE','Rockcity','Teknik','Ocelot','Xcult','Escape','Axis','Rock Candy','So iLL','ArtLine','Secret Holds','Crux Forged'];
 const search=(q)=>'https://www.google.com/search?q='+encodeURIComponent(q);
 const video=(q)=>'https://www.youtube.com/results?search_query='+encodeURIComponent(q);
 const event='World Climbing '+year+' '+city+' '+discipline+' '+round;
 if(topic==='Routesetting')return <article className="panel"><h3>Hold manufacturer index</h3><p>Catalog discovery across competition suppliers, independent brands, and distributors. Brand names are not necessarily separate manufacturers.</p><input aria-label="Search hold brands" placeholder="Find a hold brand..." value={brandQuery} onChange={e=>setBrandQuery(e.target.value)}/><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:8,margin:'12px 0'}}>{brands.filter(b=>b.toLowerCase().includes(brandQuery.toLowerCase())).map(b=><div key={b} style={{border:'1px solid #8885',borderRadius:8,padding:10}}><strong>{b}</strong><p><a href={search(b+' climbing holds official catalog')} target="_blank" rel="noreferrer">Catalog</a> · <a href={search(b+' climbing holds new shapes materials '+year)} target="_blank" rel="noreferrer">New lines</a></p></div>)}</div><SourceLinks sources={[{name:'CBJ Grip List',url:'https://climbingbusinessjournal.com/favorite-climbing-holds-of-routesetters/',description:'Annual routesetter brand ratings.'},{name:'Holdsmarket manufacturers',url:'https://www.holdsmarket.com/en/manufacturers',description:'Multi-brand catalog.'},{name:'Setter Closet',url:'https://settercloset.com/pages/our-story',description:'Brand families and distribution.'},{name:'EP Climbing',url:'https://epclimbing.com/na/en/products/holds',description:'Manufacturer catalog and new ranges.'}]}/></article>;
 if(topic!=='Competition highlights')return null;
 return <article className="panel"><h3>Competition results & broadcasts</h3><p>Choose a discipline and round. Official results and video discovery open in a new tab; results are not imported into this dashboard yet.</p><div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{['Boulder','Lead'].map(d=><button key={d} aria-pressed={discipline===d} onClick={()=>setDiscipline(d)}>{d}</button>)}{['Qualification','Semi-final','Final'].map(r=><button key={r} aria-pressed={round===r} onClick={()=>setRound(r)}>{r}</button>)}</div><div style={{display:'flex',gap:8,flexWrap:'wrap',margin:'12px 0'}}><input aria-label="Event year" value={year} onChange={e=>setYear(e.target.value)}/><input aria-label="Event city" placeholder="Event city (optional)" value={city} onChange={e=>setCity(e.target.value)}/></div><SourceLinks sources={[{name:'Official event results',url:search('site:worldclimbing.com/events '+event+' results'),description:'Find event dates, location, and round standings.'},{name:'Official round broadcasts',url:video(event),description:'Find World Climbing broadcasts; qualifications may not be streamed.'},{name:'Open competition livestreams',url:video('climbing bouldering open competition livestream '+year),description:'Discover independent open competition broadcasts.'},{name:'USA Climbing results',url:search('site:usaclimbing.org '+year+' '+discipline+' results'),description:'Domestic competition results.'}]}/></article>
}
const TABS = [
  { name: 'Feed', icon: Newspaper },
  { name: 'Church', icon: Church },
  { name: 'Current Events', icon: Newspaper },
  { name: 'Flight Tracker', icon: Plane },
  { name: 'Weather', icon: CloudSun },
  { name: 'Cyber & Tech', icon: Cpu },
  { name: 'AI & Emerging Technology', icon: Cpu },
  { name: 'DoD · Space & Cyber', icon: Shield },
  { name: 'Space & Aviation', icon: Satellite },
  { name: 'Climbing', icon: Mountain },
  { name: 'Learning', icon: BookOpen },
  { name: 'Daily Games', icon: Gamepad2 },
  { name: 'Wellbeing', icon: Brain },
  { name: 'Finance', icon: TrendingUp },
  { name: 'Restaurants of the Week', icon: Utensils },
  { name: 'Ti’s Café', icon: CafeIcon },
  { name: 'Entertainment', icon: Gamepad2 },
  { name: 'Streaming', icon: Tv },
  { name: 'Whiteboard', icon: Pencil },
  { name: 'Piano', icon: Music2 },
  { name: 'Art Gallery', icon: BookOpen },
  { name: 'Career', icon: Shield },
  { name: 'Systems Engineering', icon: BookOpen },
  { name: 'My Desk', icon: Terminal },
  { name: 'Technical Overview', icon: Cpu }
];

const privateLibraryTabs=()=>readOpenLibrary()?[{name:'Open Library',icon:BookOpen}]:[];

const PRIORITIES = {
  critical: {
    label: 'Critical',
    color: '#f05c6e'
  },
  timeSensitive: {
    label: 'Time-sensitive',
    color: '#e9a15c'
  },
  developing: {
    label: 'Developing',
    color: '#d4bc76'
  },
  informational: {
    label: 'Informational',
    color: '#8baacb'
  },
  learning: {
    label: 'Learning',
    color: '#86b69a'
  }
};

const GAMES = [
  {
    name: 'Queens',
    description: 'Spatial reasoning',
    symbol: '♛',
    source: 'LinkedIn',
    url: 'https://www.linkedin.com/games/queens/'
  },
  {
    name: 'Wordle',
    description: 'Vocabulary and deduction',
    symbol: 'W',
    source: 'The New York Times',
    url: 'https://www.nytimes.com/games/wordle/index.html'
  },
  {
    name: 'Travle',
    description: 'Geography and route finding',
    symbol: '◎',
    source: 'Travle',
    url: 'https://travle.earth/'
  },
  {
    name: 'Krillion',
    description: 'Daily puzzle',
    symbol: 'K',
    source: 'Krillion',
    url: 'https://krillion.io/'
  }
];

const CLIMBING_SOURCES = [
  {
    name: 'ClimbingNoise',
    description: 'Competition discovery and registration.',
    url: 'https://www.google.com/search?q=ClimbingNoise+climbing+competitions+Colorado'
  },
  {
    name: 'Springs Climbing Center',
    description: 'Battle of Brawn and Colorado Springs competitions.',
    url: 'https://www.google.com/search?q=Springs+Climbing+Center+competition+registration'
  },
  {
    name: 'Movement',
    description: 'Local events in Denver, Boulder, and nearby gyms.',
    url: 'https://movementgyms.com/'
  },
  {
    name: 'The Spot',
    description: 'Bouldering competitions and community events.',
    url: 'https://www.thespotgym.com/'
  },
  {
    name: 'USA Climbing',
    description: 'Sanctioned events and competition calendars.',
    url: 'https://usaclimbing.org/'
  },
  {
    name: 'Instagram Event Search',
    description: 'Publicly indexed Colorado climbing announcements.',
    url: 'https://www.google.com/search?q=site%3Ainstagram.com+Colorado+bouldering+competition+registration'
  }
];

const WATCHLIST = [
  { name: 'NVIDIA', url: 'https://blogs.nvidia.com/' },
  { name: 'AMD', url: 'https://www.amd.com/en/newsroom.html' },
  { name: 'Intel', url: 'https://newsroom.intel.com/' },
  { name: 'TSMC', url: 'https://pr.tsmc.com/english' },
  { name: 'ASML', url: 'https://www.asml.com/en/news' },
  { name: 'Microsoft', url: 'https://blogs.microsoft.com/' },
  { name: 'Google', url: 'https://blog.google/' },
  { name: 'Apple', url: 'https://www.apple.com/newsroom/' },
  { name: 'OpenAI', url: 'https://openai.com/news/' },
  { name: 'Anthropic', url: 'https://www.anthropic.com/news' },
  { name: 'CISA', url: 'https://www.cisa.gov/news-events' },
  { name: 'MITRE', url: 'https://attack.mitre.org/' }
];

const AVIATION_SOURCES = [
  {
    name: 'FAA Newsroom',
    url: 'https://www.faa.gov/newsroom'
  },
  {
    name: 'FAA Safety Alerts',
    url: 'https://www.faa.gov/aircraft/safety/alerts'
  },
  {
    name: 'National Airspace Status',
    url: 'https://nasstatus.faa.gov/'
  },
  {
    name: 'FAA NOTAM Search',
    url: 'https://notams.aim.faa.gov/notamSearch/'
  },
  {
    name: 'NASA',
    url: 'https://www.nasa.gov/news/'
  },
  {
    name: 'SpaceNews',
    url: 'https://spacenews.com/'
  }
];

// ============================================================
// INFOSEC LESSON BANK
// ============================================================

const LESSON_WHY = {kerberos:'Ticket abuse can expose service-account credentials; distinguish authentication evidence from proof of compromise.',pki:'Certificate validation protects trust in encrypted communications; distinguish revocation from expiration.',network:'Traffic patterns support incident triage, but corroboration prevents false positives.',vulnerabilities:'Severity alone is not remediation priority. Combine exploitation evidence with asset exposure and mission impact.',logging:'Missing telemetry creates blind spots even when detection rules are correctly configured.',risk:'Technical findings become actionable when tied to operational consequences and residual risk.', 'zero-trust':'Explicit resource-level authorization limits implicit trust and helps contain lateral movement.'};
const LESSONS = [
  {
    id: 'kerberos',
    title: 'Kerberos Authentication',
    domain: 'Identity & Access Management',
    minutes: 5,
    level: 'Intermediate',
    concept:
      'Kerberos is a ticket-based authentication protocol. It allows users and services to authenticate through a trusted Key Distribution Center.',
    bullets: [
      'The Authentication Service issues a Ticket Granting Ticket (TGT).',
      'The Ticket Granting Service issues tickets for individual services.',
      'Tickets have limited lifetimes and rely on synchronized system clocks.',
      'A service validates its ticket without requiring the user to send a password directly.'
    ],
    application:
      'Investigate abnormal service ticket requests, unexpected service account activity, and weak encryption configurations.',
    technique: 'Kerberoasting · T1558.003',
    techniqueUrl: 'https://attack.mitre.org/techniques/T1558/003/',
    question:
      'An analyst observes unusual volumes of Kerberos service ticket requests targeting service accounts. Which technique should be investigated?',
    options: [
      'Pass the Hash',
      'Kerberoasting',
      'ARP spoofing',
      'DNS cache poisoning'
    ],
    correct: 1,
    explanation:
      'Kerberoasting targets service tickets associated with service accounts. Abnormal ticket requests are an investigative indicator, not proof of compromise.'
  },
  {
    id: 'pki',
    title: 'PKI & Certificate Revocation',
    domain: 'Cryptography',
    minutes: 5,
    level: 'Intermediate',
    concept:
      'Public Key Infrastructure establishes trust through digital certificates, certificate authorities, public keys, and validation policies.',
    bullets: [
      'A root CA establishes the trust anchor.',
      'Intermediate CAs issue certificates while protecting the root.',
      'CRLs publish lists of revoked certificates.',
      'OCSP provides certificate-specific revocation status.'
    ],
    application:
      'When investigating TLS failures, inspect the certificate chain, validity period, subject alternative names, trust store, and revocation status.',
    technique: 'Subvert Trust Controls · T1553',
    techniqueUrl: 'https://attack.mitre.org/techniques/T1553/',
    question:
      'Which protocol checks the revocation status of an individual certificate?',
    options: ['LDAP', 'SNMP', 'OCSP', 'NTP'],
    correct: 2,
    explanation:
      'OCSP allows clients to request the revocation status of an individual certificate without downloading a complete CRL.'
  },
  {
    id: 'network',
    title: 'Network Traffic Analysis',
    domain: 'Security Operations',
    minutes: 6,
    level: 'Intermediate',
    concept:
      'Packet captures and network flow records provide complementary visibility into communication patterns and potential malicious activity.',
    bullets: [
      'PCAP may contain packet headers and captured payloads.',
      'Flow records summarize conversations between endpoints.',
      'Encrypted traffic can still reveal timing, volume, and destination metadata.',
      'A baseline helps distinguish normal behavior from anomalies.'
    ],
    application:
      'Correlate network observations with endpoint logs, DNS activity, authentication events and known business processes before drawing conclusions.',
    technique: 'Application Layer Protocol · T1071',
    techniqueUrl: 'https://attack.mitre.org/techniques/T1071/',
    question:
      'A host communicates with an unfamiliar external server every 60 seconds. What is the best initial interpretation?',
    options: [
      'Confirmed data exfiltration',
      'Confirmed ransomware',
      'Possible beaconing requiring investigation',
      'Proof that the firewall failed'
    ],
    correct: 2,
    explanation:
      'Periodic connections can indicate command-and-control beaconing, but legitimate applications also communicate periodically. Additional evidence is necessary.'
  },
  {
    id: 'vulnerabilities',
    title: 'CVSS, EPSS & CISA KEV',
    domain: 'Vulnerability Management',
    minutes: 5,
    level: 'Intermediate',
    concept:
      'Vulnerability severity, exploitation probability, and confirmed exploitation are different measurements that should inform remediation priorities.',
    bullets: [
      'CVSS describes technical severity.',
      'EPSS estimates the probability of exploitation in the next 30 days.',
      'CISA KEV identifies vulnerabilities with evidence of exploitation in the wild.',
      'Asset exposure and mission impact provide organizational context.'
    ],
    application:
      'Prioritize remediation using exploitation evidence, affected assets, network exposure, compensating controls, and business impact.',
    technique: 'Exploit Public-Facing Application · T1190',
    techniqueUrl: 'https://attack.mitre.org/techniques/T1190/',
    question:
      'Which resource specifically identifies vulnerabilities known to have been exploited in the wild?',
    options: [
      'CISA KEV',
      'CVSS base score',
      'A software inventory',
      'A certificate revocation list'
    ],
    correct: 0,
    explanation:
      'The CISA Known Exploited Vulnerabilities catalog documents vulnerabilities for which exploitation in the wild has been established.'
  },
  {
    id: 'logging',
    title: 'Detection Engineering & SIEM',
    domain: 'Security Operations',
    minutes: 5,
    level: 'Intermediate',
    concept:
      'Detection engineering translates observed adversary behavior into repeatable, testable detection logic.',
    bullets: [
      'Define the behavior that needs to be detected.',
      'Identify required telemetry and logging prerequisites.',
      'Test detection logic against benign and suspicious activity.',
      'Measure false positives and investigate coverage gaps.'
    ],
    application:
      'A detection rule is only as useful as the telemetry available to support it. Verify logging coverage before assuming an absence of malicious activity.',
    technique: 'Command and Scripting Interpreter · T1059',
    techniqueUrl: 'https://attack.mitre.org/techniques/T1059/',
    question:
      'A detection rule produces no alerts, but the required endpoint logs are disabled. What can be concluded?',
    options: [
      'No adversary activity occurred',
      'The detection is fully effective',
      'The system is secure',
      'Detection coverage cannot be established'
    ],
    correct: 3,
    explanation:
      'An absence of alerts does not demonstrate an absence of malicious activity when the necessary telemetry is unavailable.'
  },
  {
    id: 'risk',
    title: 'Risk, Controls & Mission Impact',
    domain: 'Security and Risk Management',
    minutes: 5,
    level: 'Intermediate',
    concept:
      'Risk management evaluates how threats and vulnerabilities may affect organizational objectives and determines appropriate responses.',
    bullets: [
      'Preventive controls reduce the likelihood of an event.',
      'Detective controls identify potentially unwanted activity.',
      'Corrective controls support remediation and recovery.',
      'Residual risk remains after controls are implemented.'
    ],
    application:
      'When documenting a security finding, connect the technical weakness to affected assets, operational consequences, and practical mitigation options.',
    technique: 'NIST Risk Management Framework',
    techniqueUrl: 'https://csrc.nist.gov/projects/risk-management',
    question:
      'An organization purchases insurance to reduce the financial consequences of a cybersecurity incident. Which risk treatment is this?',
    options: [
      'Risk avoidance',
      'Risk transfer',
      'Risk elimination',
      'Risk acceptance'
    ],
    correct: 1,
    explanation:
      'Insurance transfers certain financial consequences to another party. It does not remove the underlying cybersecurity risk.'
  },
  {
    id: 'zero-trust',
    title: 'Zero Trust Architecture',
    domain: 'Security Architecture',
    minutes: 5,
    level: 'Intermediate',
    concept:
      'Zero trust removes implicit trust based solely on network location or asset ownership. Access decisions are evaluated using identity, device, and contextual information.',
    bullets: [
      'Authenticate and authorize access to individual resources.',
      'Apply least privilege to users and workloads.',
      'Evaluate device health and contextual signals.',
      'Continuously monitor access and security posture.'
    ],
    application:
      'Evaluate whether access policies actually restrict resource access rather than simply placing users behind a trusted network boundary.',
    technique: 'NIST SP 800-207',
    techniqueUrl: 'https://csrc.nist.gov/pubs/sp/800/207/final',
    question:
      'Which principle is most consistent with zero trust?',
    options: [
      'Trust all internal network traffic',
      'Authorize access based only on IP address',
      'Evaluate identity and context before granting resource access',
      'Disable authentication for managed devices'
    ],
    correct: 2,
    explanation:
      'Zero trust requires explicit authorization based on relevant identity, device, and contextual information rather than implicit network trust.'
  }
];

// ============================================================
// LOCAL STORAGE AND DATE UTILITIES
// ============================================================

function loadLocal(key, fallback) {
  try {
    const value = accountStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal(key, value) {
  try {
    accountStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be unavailable in private browsing.
  }
}

function dateLabel(value) {
  if (!value) return 'Date unavailable';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: /^\d{4}-\d{2}-\d{2}$/.test(value) ? 'UTC' : 'America/Denver'
  });
}

// ============================================================
// SHARED COMPONENTS
// ============================================================

function External({ href, children, title }) {
  if (!href) {
    return <span className="muted">{children}</span>;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={title}
    >
      {children}
      <ExternalLink size={12} />
    </a>
  );
}

function Priority({ type = 'informational' }) {
  const priority =
    PRIORITIES[type] || PRIORITIES.informational;

  return (
    <span
      className="priority"
      style={{ color: priority.color }}
    >
      <span
        className="priority-dot"
        style={{ background: priority.color }}
      />
      {priority.label}
    </span>
  );
}

function SectionTitle({ icon: Icon, title, subtitle }) {
  return (
    <div className="section-title">
      <Icon size={21} />

      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </div>
  );
}

function SourceLinks({ sources }) {
  return (
    <div className="source-links">
      {sources.map(source => (
        <div
          className="source-link"
          key={source.name}
        >
          <External href={source.url}>
            {source.name}
          </External>

          {source.description && (
            <p>{displayProse(source.description)}</p>
          )}
        </div>
      ))}
    </div>
  );
}

// ============================================================
// NEWS CARDS AND GROUPED SOURCES
// ============================================================

function NewsCard({ item, saved, onSave, deskTopic, onRename }) {
  const insight=articleInsight(item);
  const color =
    PRIORITIES[item.priority]?.color ||
    PRIORITIES.informational.color;

  return (
    <article
      className="news-card ti-reading-card"
      style={{ '--priority-color': color,'--insight-accent':insight.accent }}
    >
      <div className="card-top">
        {item.manual?<span className="muted" style={{fontSize:12}}>{deskTopic==='Recipes'?'Saved recipe':'Personal bookmark'}</span>:<Priority type={item.priority} />}

        <button
          className={
            'icon-button ' + (saved ? 'starred' : '')
          }
          onClick={() => onSave(item)}
          aria-label={
            saved
              ? 'Remove saved article'
              : 'Save article'
          }
          aria-pressed={saved}
        >
          <Star
            size={17}
            fill={saved ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      <div className="ti-reading-meta"><span className="ti-reading-topic">{deskTopic||item.category||"Saved reading"}</span>{!item.manual&&<span>{insight.concept}</span>}{majorAI(item)&&<span style={{color:'#a9d5f1',fontWeight:600}}>Major AI story</span>}{item.culturalCommentary&&<span style={{color:'#e8bc94',fontWeight:600}}>Culture &amp; commentary</span>}</div>
      <h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.deskTitleOverride?item.title:displayTitle(item.title)}</a></h3>

      <div className="article-meta">
        <span>{item.source}</span>
        <span>{item.manual?'Saved '+dateLabel(item.savedAt):dateLabel(item.published)}</span>
      </div>

      {!item.manual&&<ReadingActions item={item}/>}
      {item.manual?<><p>{item.summary&&displayProse(item.summary)}</p><External href={item.url}>{deskTopic==='Recipes'?'Open recipe':'Read original article'}</External></>:<><InsightPreview insight={insight}/><InsightContext insight={insight}/><InsightDetails item={item} insight={insight}/></>}
      {saved&&item.note&&<p><strong>Note:</strong> {item.note}</p>}
      {saved&&onRename&&<BookmarkTitleEditor item={item} onRename={title=>onRename(item.url,title)}/>}
    </article>
  );
}

// ============================================================
// CLIMBING COMPETITIONS
// ============================================================

function CompetitionCard({ event, embedded=false }) {
  const start=/^\d{4}-\d{2}-\d{2}$/.test(event.date||"")?event.date:"";
  const content = <>
      <div className="card-top">
        <Priority type="timeSensitive" />

        <span className="eyebrow">
          {event.status || 'Status unverified'}
        </span>
      </div>

      {!embedded&&<><h3>{event.name}</h3><p>{event.venue || 'Venue unverified'}</p></>}

      <div className="event-details">
        <span>Date</span>
        <strong>{event.date || 'TBA'}</strong>

        <span>Location</span>
        <strong>{event.location || 'Unverified'}</strong>

        <span>Entry fee</span>
        <strong>{event.fee || 'Not published'}</strong>

        <span>Format</span>
        <strong>{event.format || 'Unverified'}</strong>

        <span>Deadline</span>
        <strong>{event.deadline || 'Not published'}</strong>
      </div>

      <External href={event.registration}>
        Registration
      </External>

      <External href={event.source}>
        Event announcement
      </External>
    </>;
  return embedded?<div className="competition-card-content">{content}</div>:<details className="panel competition-card"><summary><strong>{event.name}</strong> · {start?competitionDateText(start,event.endDate):event.date || 'TBA'} · {event.venue || 'Venue unverified'}{start&&<small className="shared-comp-countdown">{competitionCountdown(start,event.endDate)}</small>}</summary>{content}</details>;
}

// ============================================================
// RESEARCH
// ============================================================

function ResearchSection({papers,saved,onSave}) {
  const [more,setMore]=useState(false);
  const reading=useReadingProgress();
  const rows=papers.filter(reading.visible).slice(0,5);
  return <section>
    <SectionTitle icon={Brain} title="Research selections" subtitle="Up to five papers, selected by topic and recency."/><ReadingFilter/>
    {!rows.length?<div className="empty-state">Research selections will appear after the first successful research collection.</div>:<>
      <div className="news-grid ti-research-grid">
        {rows.slice(0,more?5:2).map(paper=>{
          const item={...paper,category:'Research',priority:'learning'};
          const insight=articleInsight(item);
          const starred=saved.some(b=>sameStory(b,item)||sameDeskURL(b.url,item.url));
          return <article className="news-card ti-reading-card" key={paper.url} style={{'--insight-accent':insight.accent}}>
            <div className="card-top"><Priority type="learning"/><button className={'icon-button '+(starred?'starred':'')} aria-label={starred?'Remove saved paper':'Save paper'} aria-pressed={starred} onClick={()=>onSave(item)}><Star size={17} fill={starred?'currentColor':'none'}/></button></div>
            <div className="ti-reading-meta"><span className="ti-reading-topic">Research</span><span>{insight.concept}</span></div>
            <h3><a href={paper.url} target="_blank" rel="noopener noreferrer">{displayTitle(paper.title)}</a></h3>
            <div className="article-meta"><span>{paper.source||'arXiv'}</span><span>{dateLabel(paper.published)}</span></div>
            <ReadingActions item={item}/><InsightPreview insight={insight}/><details className="study-fold"><summary>Explore the paper and check your understanding</summary><InsightContext insight={insight}/><InsightDetails item={item} insight={insight}/></details>
          </article>;
        })}
      </div>
      {rows.length>2&&<button className="small-button" style={{marginTop:12}} onClick={()=>setMore(v=>!v)}>{more?'Show fewer papers':'More research picks · '+(rows.length-2)}</button>}
    </>}
    <p className="muted">Research notes are extracted from author abstracts. Preprints may not have completed peer review.</p>
  </section>;
}

// ============================================================
// LEARNING AND SECURITY+ REVIEW
// ============================================================

const CS_LESSONS=[["Big O notation","Algorithm analysis","Big O describes how resource use grows with input size, ignoring constant factors.","O(1) stays constant; O(log n) grows slowly; O(n) grows proportionally.","Nested loops over the same input often produce O(n²).","Time and space complexity are separate tradeoffs.","Choosing a lookup strategy for large log datasets.","Which grows more slowly as n increases?",["O(n²)","O(log n)","O(n)"],1,"Logarithmic growth increases by a constant amount when input doubles.",["Input n","Divide search space","O(log n)"]],["Arrays & linked lists","Data structures","Arrays store indexed elements; linked lists connect nodes through references.","Arrays support constant-time indexing.","Linked lists require traversal for arbitrary indexing.","Insertion cost depends on position and whether a node is already known.","Selecting structures for buffers and queues.","Which supports constant-time arbitrary indexing?",["Linked list","Array","Both always"],1,"Array indexing computes an element location directly.",["Index","Array slot","Value"]],["Stacks & queues","Data structures","Stacks remove the newest item first; queues remove the oldest item first.","Stacks use LIFO ordering.","Queues use FIFO ordering.","Both are abstractions with multiple possible implementations.","Function calls and event processing.","Which models a typical print queue?",["Stack","Queue","Tree"],1,"FIFO processes earlier arrivals first.",["Enqueue","FIFO buffer","Dequeue"]],["Hash tables","Data structures","A hash function maps keys to buckets so values can be found efficiently.","Average lookup is often O(1) under suitable conditions.","Collisions require a resolution strategy.","Worst-case performance depends on implementation and input.","Indexing asset identifiers or deduplicating events.","What is a hash collision?",["Two keys map to the same bucket","A key is deleted","A table is sorted"],0,"Different keys can map to the same bucket.",["Key","Hash function","Bucket"]],["Trees & graphs","Data structures","Graphs model relationships; trees are connected acyclic graphs.","Nodes represent entities and edges represent relationships.","Breadth-first search explores by distance in edges.","Depth-first search follows a branch before backtracking.","Modeling dependencies and network relationships.","Which finds shortest paths by edge count in an unweighted graph?",["DFS","BFS","Binary search"],1,"BFS explores successive distance layers.",["Node","Neighbors","Next layer"]],["Recursion","Algorithms","A recursive function solves a problem by calling itself on smaller instances.","A base case stops recursion.","Each recursive step must make progress toward the base case.","Call stack depth affects memory use.","Traversing nested directories or tree structures.","What prevents infinite recursion?",["A base case with progress","A global variable","A compiler warning"],0,"Termination requires reaching a stopping condition.",["Problem","Smaller problem","Base case"]],["Processes & threads","Operating systems","A process owns an execution environment; threads execute within it.","Threads in a process share address space.","Processes normally have isolated virtual address spaces.","Synchronization protects shared mutable data.","Understanding concurrent services and resource contention.","What do threads in one process normally share?",["Registers","Call stacks","Address space"],2,"Threads have separate stacks and registers but share process memory.",["Process","Shared memory","Threads"]],["Virtual memory","Operating systems","Virtual memory maps program addresses to physical memory using page tables.","Address translation provides isolation.","Pages are fixed-size memory units.","Page faults may require mapping or loading a page.","Diagnosing memory pressure and process isolation.","What translates virtual addresses?",["Page tables and MMU","DNS","Compiler only"],0,"The MMU uses translation structures such as page tables.",["Virtual address","MMU / page table","Physical address"]],["Pointers & ownership","C / C++","A pointer holds an address; ownership determines who manages an object's lifetime.","Dereferencing accesses the referenced object.","Dangling pointers refer to objects whose lifetime ended.","RAII ties resource lifetime to object lifetime.","Reviewing native software for memory safety.","What is a dangling pointer?",["A pointer to a live object","A pointer to an expired object","A null integer"],1,"The referenced object no longer exists.",["Pointer","Address","Object"]],["Object-oriented design","Software engineering","Objects combine state and behavior behind interfaces.","Encapsulation hides implementation details.","Polymorphism allows different implementations through a shared interface.","Composition can reduce coupling compared with inheritance.","Designing maintainable automation modules.","Which principle hides implementation details?",["Encapsulation","Sorting","Paging"],0,"Encapsulation exposes an interface while controlling internal state.",["Caller","Interface","Implementation"]],["TCP & UDP","Networking","Transport protocols move data between applications with different delivery guarantees.","TCP provides ordered reliable byte streams.","UDP sends datagrams without built-in delivery guarantees.","Applications choose based on latency and reliability requirements.","Interpreting packet captures and service behavior.","Which provides reliable ordered byte streams?",["UDP","TCP","IP alone"],1,"TCP handles ordering and retransmission.",["Application","Transport","Network"]],["Database normalization","Databases","Normalization organizes relational data to reduce redundancy and update anomalies.","Keys identify rows and relationships.","Functional dependencies guide decomposition.","Joins reconstruct related information.","Designing registration and inventory databases.","What does normalization primarily reduce?",["Redundancy and anomalies","All queries","Network latency"],0,"Separating dependent facts reduces inconsistent updates.",["Entities","Related tables","Join"]],["Race conditions & deadlocks","Concurrency","A race depends on execution timing; deadlock occurs when participants wait indefinitely for each other.","Locks can protect critical sections.","Consistent lock ordering helps prevent circular waits.","Atomic operations do not automatically make whole workflows safe.","Troubleshooting parallel collectors and shared resources.","What helps prevent circular lock waits?",["Random delays","Consistent lock ordering","More threads"],1,"A global acquisition order prevents circular wait.",["Thread A","Shared resource","Thread B"]],["Compilation & linking","Computer systems","Compilation translates source into object code; linking combines objects and resolves references.","Preprocessing expands directives in C/C++.","Object files contain code and symbol information.","Linking resolves external symbols into a program or library.","Diagnosing native build failures.","Which stage resolves external symbols?",["Linking","Text editing","Scheduling"],0,"The linker resolves references across object files.",["Source","Object code","Executable"]],["Boolean logic","Discrete mathematics","Boolean expressions combine true and false values using logical operators.","AND requires both operands true.","OR requires at least one true.","De Morgan's laws relate negation to AND and OR.","Reviewing access-control conditions and digital circuits.","NOT(A AND B) equals what?",["NOT A AND NOT B","NOT A OR NOT B","A OR B"],1,"De Morgan's law distributes negation and changes AND to OR.",["Inputs A / B","Logic gate","Output"]]];
function ComputerScienceLab(){
 const day=Math.floor(Date.parse(new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date())+'T00:00:00Z')/86400000);
 const [index,setIndex]=useState(((day%CS_LESSONS.length)+CS_LESSONS.length)%CS_LESSONS.length);
 const [answer,setAnswer]=useState(null),[activeStep,setActiveStep]=useState(0);
 const [name,domain,concept,b1,b2,b3,application,question,options,correct,explanation,diagram]=CS_LESSONS[index];
 function choose(i){setIndex((i+CS_LESSONS.length)%CS_LESSONS.length);setAnswer(null);setActiveStep(0)}
 return <><SectionTitle icon={Cpu} title="Computer Science Lab" subtitle="Daily degree refresher · core computing concepts"/><article className="panel learning-panel cs-lab"><div className="eyebrow">{domain} · {index+1} / {CS_LESSONS.length}</div><h2>{name}</h2><label>Browse concepts <select value={index} onChange={e=>choose(Number(e.target.value))}>{CS_LESSONS.map((l,i)=><option key={l[0]} value={i}>{l[0]}</option>)}</select></label><div className="lab-study-grid" key={index} style={{gridTemplateColumns:"minmax(0,1fr)"}}><section className="lab-block lab-concept"><h3>Concept summary</h3><p>{concept}</p><svg viewBox="0 0 360 100" width="100%" role="img" aria-label={diagram.join(' to ')} style={{maxWidth:540,display:'block',margin:'12px auto'}}>{diagram.map((d,i)=><g key={i}><rect x={i*120+4} y="23" width="110" height="54" rx="8" fill="#281720" stroke="#d77b91"/>{d.split(' ').reduce((lines,w)=>{if(!lines.length||lines[lines.length-1].length+w.length>16)lines.push(w);else lines[lines.length-1]+=' '+w;return lines},[]).map((line,j)=><text key={j} x={i*120+59} y={45+j*14} textAnchor="middle" fontSize="10" fill="#f2c4d0">{line}</text>)}{i<2&&<path d={`M${i*120+114} 50h10`} stroke="#e8bc69" strokeWidth="2"/>}</g>)}</svg><div className="lab-focus" aria-label="Diagram steps">{diagram.map((label,i)=><button type="button" key={i} aria-pressed={activeStep===i} onClick={()=>setActiveStep(i)}>{label}</button>)}</div><p className="muted" role="status">{diagram[activeStep]}: {activeStep===0?'What information or inputs does this step need?':'How does this step connect to '+diagram[activeStep-1]+'?'}</p></section><details className="study-fold lab-block lab-recall"><summary>Recall three key ideas</summary><ul>{[b1,b2,b3].map(b=><li key={b}>{displayProse(b)}</li>)}</ul></details><details className="study-fold lab-block lab-practice"><summary>Where engineers use this</summary><p>{application}</p></details><details className="study-fold lab-block lab-quiz"><summary>Check your understanding</summary><p>{question}</p><div style={{display:'grid',gap:8}}>{options.map((o,i)=><button key={o} className="small-button" aria-pressed={answer===i} onClick={()=>setAnswer(i)} style={{textAlign:'left',borderColor:answer===i?(i===correct?'#86b69a':'#f05c6e'):undefined}}>{o}</button>)}</div>{answer!==null&&<p role="status">{answer===correct?'Correct. ':'Not quite. '}{explanation}</p>}</details></div><div style={{display:'flex',gap:8,marginTop:16,flexWrap:'wrap'}}><button className="small-button" onClick={()=>choose(index-1)}>Previous concept</button><button className="small-button" onClick={()=>choose(index+1)}>Next concept</button></div></article></>
}

function DailyGamesSection({openWhiteboard,openPiano}) {
  const key='ti-puzzle-progress';
  const [played,setPlayed]=useState(()=>loadLocal(key,{}));
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'America/Denver'});
  async function togglePlayed(name){
    if(!requireAccount()||busy)return;
    setBusy(true);setMessage('');
    try{
      const current=loadLocal(key,{});
      const dateKey=today+':'+name;
      const next={...current,[dateKey]:!current[dateKey]};
      if(!await accountStorage.setItem(key,JSON.stringify(next)))throw Error('Save failed');
      setPlayed(next);
    }catch{setMessage('Could not save today’s progress. Please try again.')}
    finally{setBusy(false)}
  }
  return <>
    <SectionTitle icon={Gamepad2} title="Daily Games" subtitle="Daily puzzles, creative breaks, and piano practice."/>
    <DailyGameShelf games={GAMES} isComplete={name=>!!played[today+':'+name]} onToggle={togglePlayed} openWhiteboard={openWhiteboard} openPiano={openPiano} busy={busy} message={message}/>
  </>;
}

const LEARNING_TRACKS=[['cyber','Cybersecurity','shield'],['network','Networking','network'],['cs','Computer Science','cpu'],['quantum','Quantum Computing','atom'],['bank','Banking History','landmark'],['research','Research','book'],['relationships','Relationships','heart']];
function ChurchLearning(){
 const [track,setTrack]=useState('sermons');
 return <><StudyNavigation items={[['sermons','Church & sermons','church'],['christian','Christian History','book']]} value={track} onChange={setTrack} label="Church sections"/>{track==='sermons'?<ChurchSection/>:<><StudyCourse course="christian"/><ti-practice scope="christian"/></>}</>;
}
const studyPrompts={
  "cyber": [
    "#9acafa",
    "What does this control protect?",
    "Think of a badge reader. It checks who you are. A separate rule decides which doors you can open.",
    "If your badge works at the entrance but fails at the lab, which rule would you check?",
    "Check authorization first. The reader recognized the badge, but the lab may require a different permission."
  ],
  "network": [
    "#8fe1cf",
    "Trace one packet at a time",
    "A switch moves traffic within a local network. A router connects networks, like an intersection between neighborhoods.",
    "What could still work if the internet connection fails?",
    "Two devices on the same local network can still communicate if their local connection works. Try sending a packet between them before changing the topology."
  ],
  "cs": [
    "#a8c4fa",
    "Follow the input through the diagram",
    "Pick a tiny example. Name the input, explain each operation, and predict the output before selecting the next step.",
    "How would you test a sorting routine with three numbers?",
    "Try 3, 1, 1. An ascending sort should produce 1, 1, 3. The repeated 1 checks whether any data was lost."
  ],
  "quantum": [
    "#cfb5ff",
    "Read the bars as chances",
    "Each bar shows how likely a measurement is to give that result. The amplitude also carries a sign that matters when you combine gates.",
    "Starting at zero, what happens if you apply H twice without measuring?",
    "The first H gives equal chances. The second combines the amplitudes so that the chance of measuring 1 drops to zero. Try it before pressing Measure."
  ],
  "bank": [
    "#edcb88",
    "Read the ledger from the bank’s side",
    "An asset is something the bank owns or is owed. A deposit is a liability because the bank owes that money to the depositor.",
    "Why do both sides grow when the bank issues a $100 loan?",
    "The borrower owes the bank $100, and the bank credits a $100 deposit. Repay the principal in the model and watch both balances fall."
  ],
  "research": [
    "#efb2cc",
    "Find the claim and the evidence",
    "Read the title, then look for what the authors actually measured. Compare the result with the claim before you save the paper.",
    "What should you ask when a paper says a model is faster?",
    "Faster than what, on which hardware, and with what workload? A comparison needs a baseline and similar test conditions."
  ],
  "relationships": [
    "#f8b7af",
    "Separate observation from interpretation",
    "“We spoke for five minutes” describes an event. “You were bored” guesses at a feeling. Start with what you observed.",
    "How could you ask about a quiet evening without assuming why it happened?",
    "Try “We were quieter than usual tonight. How did the evening feel to you?” Leave room for an unexpected answer."
  ]
}
function StudyGuide({topic}){
 const [color,title,idea,question,answer]=studyPrompts[topic]
 return <aside key={topic} className="study-guide-card" style={{'--ink':color}}>
 <strong>{title}</strong>
 <details><summary>Explain the idea</summary><p>{idea}</p></details>
 <details><summary>Test yourself</summary><p>{question}</p><details><summary>See one answer</summary><p>{answer}</p></details></details>
 </aside>
}
function LearningStyles(){
 return <style>{`
.study-room{min-width:0;overflow-wrap:anywhere;--ink:#accff0}
.study-room .study-guide-card{display:grid;grid-template-columns:minmax(0,1.4fr) repeat(2,minmax(0,1fr));gap:12px;align-items:start;padding:16px;margin:16px 0 22px;background:radial-gradient(ellipse at top left,color-mix(in srgb,var(--ink) 14%,transparent),transparent 75%),#191e29;color:#f3f5fc;border:1px solid color-mix(in srgb,var(--ink) 35%,transparent);border-radius:18px}
.study-room .study-guide-card>strong{font-size:1.14rem;line-height:1.35;padding:9px 4px;color:var(--ink)}
.study-room :is(.study-guide-card,.study-fold) p{line-height:1.65;max-width:68ch;margin:10px 4px}
.study-room .study-fold{margin:10px 0;min-width:0}
.study-room :is(.study-guide-card,.study-fold)>summary,.study-room .study-guide-card summary{padding:12px 14px;background:color-mix(in srgb,var(--ink) 10%,#171c26);color:var(--ink);border-radius:12px;font-weight:600;line-height:1.4}
.study-room summary{cursor:pointer;min-height:36px}
.study-room :is(summary,button,a,select):focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.study-room :is(summary,button:not(:disabled)):hover{box-shadow:0 0 14px color-mix(in srgb,var(--ink) 22%,transparent);filter:brightness(1.14)}
.study-room a:hover{text-decoration:underline;text-underline-offset:4px}
.study-room :is(.study-navigation,.learning-subnav){display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
.study-room :is(.study-navigation,.learning-subnav) button{flex:1 1 135px;min-height:46px;white-space:normal;justify-content:center}
.study-room :is(.study-navigation,.learning-subnav) [aria-pressed=true]{box-shadow:inset 0 0 0 1px currentColor}
.study-room .lab-block[hidden]{display:none!important}
.study-room .guided-lab .lab-study-grid:has([hidden]){grid-template-columns:minmax(0,1fr)}
.study-room :is(select,svg){max-width:100%}
.study-room .study-fold>summary+*{margin-top:12px}
.study-room .study-guide-card:has(details[open]){grid-template-columns:minmax(0,1fr)}
@media(max-width:760px){.study-room .study-guide-card,.study-room .lab-study-grid{grid-template-columns:minmax(0,1fr)}.study-room .study-guide-card{padding:12px;gap:8px}.study-room :is(.study-navigation,.learning-subnav) button{flex-basis:42%;font-size:.88rem}.study-room .lesson-controls{flex-wrap:wrap}}
`}</style>
}
function LearningSection({ papers,saved,onSave }) {
  const [track,setTrack]=useState('cyber');
  const dayIndex = Math.floor(
    Date.now() / 86400000
  ) % LESSONS.length;

  const [lessonIndex, setLessonIndex] =
    useState(dayIndex);

  const [answer, setAnswer] = useState(null);
  const [focus,setFocus]=useState('concept');
  const [revealed,setRevealed]=useState({});

  const [progress, setProgress] = useState(() =>
    loadLocal('ti-learning-progress', {})
  );

  const lesson = LESSONS[lessonIndex];

  const today = new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Denver'
  });

  const mastered = Object.values(progress)
    .filter(item => item.correct).length;

  function submitAnswer(index) {
    setAnswer(index);

    const previous = progress[lesson.id] || {
      attempts: 0,
      correct: false
    };

    const next = {
      ...progress,
      [lesson.id]: {
        attempts: previous.attempts + 1,
        correct: index === lesson.correct,
        lastReviewed: today
      }
    };

    setProgress(next);

    saveLocal(
      'ti-learning-progress',
      next
    );
  }

  function changeLesson(index) {
    setLessonIndex(
      (index + LESSONS.length) % LESSONS.length
    );

    setAnswer(null);setRevealed({});setFocus('concept');
  }

  function reviewMissed() {
    const missed = LESSONS.findIndex(item =>
      progress[item.id] &&
      !progress[item.id].correct
    );

    if (missed !== -1) {
      changeLesson(missed);
    } else {
      changeLesson(lessonIndex + 1);
    }
  }

  return (
    <>
      <SectionTitle
        icon={Brain}
        title="Daily learning"
        subtitle="Choose a subject and explore at your own pace."
      />

      <StudyNavigation items={LEARNING_TRACKS} value={track} onChange={setTrack} label="Learning subjects"/>
      <StudyGuide topic={track}/>
      {track==='network'&&<><ti-network/><details className="study-fold"><summary>Practice tracing a packet</summary><ti-practice scope="network"/></details></>}
      {track==='quantum'&&<><StudyCourse course="quantum"/><details className="study-fold"><summary>Extra quantum practice</summary><ti-practice scope="quantum"/></details></>}
      {track==='bank'&&<StudyCourse course="bank"/>}
      {track==='relationships'&&<><TogetherToday accent="#b8b5e7"/><TripDates/></>}
      {track==='cs'&&<ComputerScienceLab/>}
      {track==='research'&&<ResearchSection papers={papers} saved={saved} onSave={onSave}/>}
      {track==='cyber'&&<><details className="study-fold"><summary>Daily practice and CySA+ resources</summary><ti-practice scope="cyber"/></details>

      <SectionTitle
        icon={Shield}
        title="InfoSec lab"
        subtitle="Security+ review with practical engineering context."
      />

      <div className="panel learning-panel guided-lab">
        <div className="card-top">
          <Priority type="learning" />

          <span className="eyebrow">
            {lesson.minutes} MIN · {lesson.level}
          </span>
        </div>

        <div className="progress-track">
          <div
            style={{
              width: `${mastered / LESSONS.length * 100}%`
            }}
          />
        </div>

        <p className="muted">
          {mastered} of {LESSONS.length} topics answered correctly
        </p>

        <div className="eyebrow">
          {lesson.domain}
        </div>

        <h2>{displayTitle(lesson.title)}</h2><label className="lab-picker">Choose a topic <select value={lessonIndex} onChange={e=>changeLesson(Number(e.target.value))}>{LESSONS.map((l,i)=><option value={i} key={l.id}>{l.title}{progress[l.id]?.correct?' (reviewed)':''}</option>)}</select></label><nav className="lab-focus" aria-label="Lesson reading mode">{[['all','Full lesson'],['concept','Understand'],['takeaways','Recall'],['practice','Apply'],['quiz','Quiz']].map(([id,label])=><button type="button" key={id} aria-pressed={focus===id} onClick={()=>setFocus(id)}>{label}</button>)}</nav><div className="lab-study-grid"><section className="lab-block lab-concept" hidden={focus!=='all'&&focus!=='concept'}><h3>Concept summary</h3><p>{lesson.concept}</p><div className="lab-flow" aria-label="Study sequence"><span>Understand the concept</span><span>Apply it to a system</span><span>Test your recall</span></div><button className="small-button" onClick={()=>setFocus('takeaways')}>Practice recall</button></section><section className="lab-block lab-recall" hidden={focus!=='all'&&focus!=='takeaways'}><h3>TL;DR · Key takeaways</h3><p className="muted">Reveal each point, then try to explain it in your own words.</p>

        <div className="lab-recall-list">{lesson.bullets.map((bullet,i)=><button type="button" key={bullet} aria-expanded={revealed[i]??focus==='all'} onClick={()=>setRevealed(v=>({...v,[i]:!(v[i]??focus==='all')}))}><strong>{(revealed[i]??focus==='all')?'Takeaway '+(i+1):'Reveal takeaway '+(i+1)}</strong>{(revealed[i]??focus==='all')&&<span>{displayProse(bullet)}</span>}</button>)}</div><button className="small-button" onClick={()=>setRevealed(Object.fromEntries(lesson.bullets.map((_,i)=>[i,true])))}>Reveal all</button></section>

        <section className="technical-note lab-block lab-practice" hidden={focus!=='all'&&focus!=='practice'}>
          <Terminal size={17} />

          <div>
            <strong>Why it matters · Security+ and engineering</strong><p>{LESSON_WHY[lesson.id]}</p><strong>Practical application</strong>
            <p>{lesson.application}</p>
          <p><External href={lesson.techniqueUrl}>{lesson.technique}</External></p><button className="small-button" onClick={()=>setFocus('quiz')}>Try the knowledge check</button></div>
        </section>

        <div className="quiz lab-block lab-quiz" hidden={focus!=='all'&&focus!=='quiz'}>
          <div className="eyebrow">
            KNOWLEDGE CHECK
          </div>

          <h3>{lesson.question}</h3>

          {lesson.options.map((option, index) => (
            <button
              key={option}
              className={
                'quiz-option ' +
                (answer === index
                  ? index === lesson.correct
                    ? 'correct'
                    : 'incorrect'
                  : '')
              }
              onClick={() => submitAnswer(index)}
            >
              <span>
                {String.fromCharCode(65 + index)}.
              </span>

              {option}
            </button>
          ))}

          {answer !== null && (
            <div className="feedback" role="status">
              <strong>
                {answer === lesson.correct
                  ? 'Correct'
                  : 'Good practice. Let’s review why.'}
              </strong>

              <p>
                Answer: {lesson.options[lesson.correct]}
              </p>

              <p>{lesson.explanation}</p>
            </div>
          )}
        </div>

        </div>
        <div className="lesson-controls">
          <button
            onClick={() =>
              changeLesson(lessonIndex - 1)
            }
          >
            Previous
          </button>

          <button onClick={reviewMissed}>
            Review missed
          </button>

          <button
            onClick={() =>
              changeLesson(lessonIndex + 1)
            }
          >
            Next lesson
            <ChevronRight size={14} />
          </button>
        </div>

        <p className="muted">
          Independent practice material. Not official
          CompTIA or ISC2 exam questions.
        </p>
      </div>

      </>}
    </>
  );
}

// ============================================================
// PERSONAL DESK
// ============================================================

function MyDesk({ saved, onSave, onRename }) {
  const [topic,setTopic]=useState('');
  const [range,setRange]=useState('all');
  const [sort,setSort]=useState('newest');
  const topics=[...new Set(['Substack','Recipes',...saved.map(savedReadingTopic)])].sort((a,b)=>a.localeCompare(b));
  const substackCount=saved.filter(item=>savedReadingTopic(item)==='Substack').length;
  const recipeCount=saved.filter(item=>savedReadingTopic(item)==='Recipes').length;
  const selectedTopic=topics.includes(topic)?topic:'';
  const timestamp=item=>Date.parse(item.published||item.date||(item.recipe?item.savedAt:'')||'');
  const visible=saved.filter(item=>{
    if(selectedTopic&&savedReadingTopic(item)!==selectedTopic)return false;
    const time=timestamp(item);
    if(range==='unknown')return !Number.isFinite(time);
    if(range!=='all')return Number.isFinite(time)&&time>=Date.now()-Number(range)*86400000&&time<=Date.now();
    return true;
  }).sort((a,b)=>{
    const x=timestamp(a),y=timestamp(b);
    if(!Number.isFinite(x))return Number.isFinite(y)?1:0;
    if(!Number.isFinite(y))return -1;
    return sort==='newest'?y-x:x-y;
  });
  return <>
    <SectionTitle icon={Star} title="Saved reading" subtitle={visible.length+' of '+saved.length+' saved articles'}/>
    {saved.length>0&&<div aria-label="Saved reading collections" style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}>{[['','All reading',saved.length],['Substack','Substack',substackCount],['Recipes','Recipes',recipeCount]].map(([value,label,count])=><button key={label} aria-pressed={selectedTopic===value} onClick={()=>{setTopic(value);setRange('all')}} style={{borderColor:selectedTopic===value?'#e9a8b8':undefined,color:selectedTopic===value?'#e9a8b8':undefined,boxShadow:selectedTopic===value?'0 0 12px #e9a8b844':undefined}}>{label} · {count}</button>)}</div>}
    {saved.length>0&&<div className="panel" style={{display:'flex',flexWrap:'wrap',gap:12,alignItems:'end',padding:14,marginBottom:16}}>
      <label style={{display:'grid',gap:5,flex:'1 1 150px'}}>Topic<select value={selectedTopic} onChange={e=>setTopic(e.target.value)}><option value="">All topics</option>{topics.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
      <label style={{display:'grid',gap:5,flex:'1 1 150px'}}>Article / saved recipe date<select value={range} onChange={e=>setRange(e.target.value)}><option value="all">All dates</option><option value="7">Past 7 days</option><option value="30">Past 30 days</option><option value="90">Past 90 days</option><option value="365">Past year</option><option value="unknown">Date unavailable</option></select></label>
      <label style={{display:'grid',gap:5,flex:'1 1 150px'}}>Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
      <button onClick={()=>{setTopic('');setRange('all');setSort('newest')}}>Reset filters</button>
    </div>}
    {saved.length===0?<div className="empty-state">Star an article or paste its link above to keep it here for later. Saved articles remain available after feed updates.</div>:visible.length===0?<div className="empty-state">{selectedTopic==='Substack'&&substackCount===0?'Paste a Substack link or star a newsletter article to start this collection.':selectedTopic==='Recipes'&&recipeCount===0?'Star a dish from this week’s kitchen to start your recipe collection.':'No saved articles match these filters.'}</div>:<div className="news-grid">{visible.map(item=><NewsCard key={item.url} item={item} deskTopic={savedReadingTopic(item)} saved={true} onSave={onSave} onRename={onRename}/>)}</div>}
  </>;
}

// ============================================================
// MAIN APPLICATION
// ============================================================


const sectionGuides={
  "Feed": "Start with the daily briefing for a quick read across the paper. Open a headline for the source, or save a story to revisit in My Desk.",
  "Church": "Catch up on a Journey Church sermon or explore the history behind a tradition. Choose Church & sermons for messages or Christian History for lessons and practice.",
  "Current Events": "Current Events collects up to five key U.S. and international stories. Social Pulse follows reported cultural and online discussions, with dated search trends and original source links. Neither a trending search nor an online reaction establishes public consensus.",
  "Flight Tracker": "Check the next leg of a trip or compare travel plans. Select a trip to see flights and stays, check the status timestamp, or copy departure, return, or both. Search Travel information for a name or KTN after connecting your document.",
  "Weather": "Compare local conditions and time zones before a trip. Search by city, postal code, or airport code, then check the forecast and world clocks.",
  "Cyber & Tech": "See which incidents and software vulnerabilities deserve a closer look. Check the original advisory for affected versions and recommended fixes.",
  "AI & Emerging Technology": "Track model releases, research, and safety findings. Start with the snapshot, then check the linked sources for how a result was measured.",
  "DoD · Space & Cyber": "Follow public reporting on defense missions, space systems, and cybersecurity. Open the source to distinguish an official announcement from analysis.",
  "Space & Aviation": "Check FAA notices alongside aviation and spaceflight news. Use the official links for current operational information.",
  "Climbing": "Find upcoming competitions and follow outdoor climbing news. Use Colorado only for nearby events or Competition highlights for results and broadcasts.",
  "Learning": "Pick a subject, from networking to banking history, and work through a concept. Try the practice questions before revealing the answers.",
  "Daily Games": "Pick a puzzle for a short break. Sign in to track completed games, or open Whiteboard or Piano for something creative.",
  "Wellbeing": "Use Personal Journal for private reflection. Open Neurodiversity for resources on attention and everyday routines.",
  "Finance": "Connect financial news to everyday money decisions. Explore a financial literacy lesson or follow a bank transfer to see how payments are protected.",
  "Restaurants of the Week": "Plan a meal at home or choose a place to eat. Browse recipes, narrow restaurant picks by distance and opening hours, or check the omakase list for reservation details.",
  "Entertainment": "Follow films, games, trailers, and patch notes. Look up a title here for news, or open Streaming to find something to watch.",
  "Streaming": "Find a service, watch a Mickey short, or check climbing broadcasts and live TV. Choose Mark watched to load the next short and keep your place in Gallery too.",
  "Whiteboard": "Sketch an idea, write a note, or draw something to share. Open the whiteboard gallery to revisit drawings.",
  "Piano": "Practice a melody on the keyboard or choose a scale to see its chords. Use Play Progression to hear how those chords fit together.",
  "Art Gallery": "At midnight Mountain Time, Art gets a new featured work and six fresh exhibition picks. Save a favorite to My Desk or set it as wallpaper. In Funnies, tap a strip to enlarge it or watch Wallace & Gromit and Mickey Mouse.",
  "Career": "Compare job openings in technical writing, cybersecurity, and engineering. Save a role to track it in My Desk and check the employer’s posting before applying.",
  "Systems Engineering": "Compare graduate programs and prepare application materials. Try the daily exercise to practice reasoning about systems and design tradeoffs.",
  "My Desk": "Find saved articles, artwork, and job opportunities alongside your notes and plans. Connect Google Calendar or Tasks if you want to see those here too.",
  "Technical Overview": "I put this guide together for anyone curious about the engineering behind the newspaper. Start with a familiar action, then open Tech Stack to learn how the browser, database, and publishing tools work together.",
  "Toolbelt": "Find a tool for editing photos, preparing documents, or comparing text. Search by task or browse the tools by category.",
  "Pets": "Find emergency contacts, allergies, and medications at the top of Howie’s profile. Search the record or jump to a section. Check care reminders here and refresh from Google Sheets after edits.",
  "Audit log": "Review sign-ins and submitted reports in Admin/Dev. Choose a newspaper and date range, then search the audit log by user, IP address, or reason.",
  "Gifts": "Organize gift ideas by recipient and check what still needs to be bought.",
  "Address book": "Find contact details and past addresses for forms. Unlock the vault, then search by name, date, address, or employer."
};
function TabGuide({tab}) {
 const guide=sectionGuides[tab]
 if(!guide)return null
 return <details key={tab} className="panel section-guide" style={{margin:"8px 0",padding:"6px 12px",borderRadius:10}}>
  <summary style={{cursor:"pointer",fontWeight:500,fontSize:13}}>Why This Section Exists · How to Use It</summary>
  <p>{guide}</p>
  {tab==='Feed'&&<p className="muted">The news feed has morning and evening editions. <a href="https://github.com/track001/The-Ti-Times/actions" target="_blank" rel="noreferrer">View update history</a></p>}
 </details>
}

function DailyBriefing({feed,navigate,saved,onSave,savedJobs,toggleJob}){
 const [careers,setCareers]=useState(null);
 useEffect(()=>{let live=true;fetch(BASE+'data/careers.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Career feed unavailable');return r.json()}).then(d=>{if(live)setCareers(d)}).catch(()=>{if(live)setCareers({jobs:[]})});return()=>{live=false}},[]);
 const rank={critical:5,high:4,timeSensitive:3,medium:2,informational:1,learning:0};
 const newest=(a,b)=>(Date.parse(b.published)||0)-(Date.parse(a.published)||0);
 const official=a=>/spaceforce\.mil|spacecom\.mil|ssc\.spaceforce\.mil/i.test(a.url||'')||/space force|space command|space systems command|peterson|schriever|ussf|usspacecom/i.test((a.title||'')+' '+(a.source||''));
 const unique=arr=>arr.filter((a,i)=>arr.findIndex(b=>sameStory(a,b))===i);
 const defense=selectDefense(feed,Date.now(),4);
 const {limited}=useCompanyPreferences();
 const jobs=priorityJobs(limitCompanies(careers?.jobs||[],limited));
 const headlineAI=majorAIStories(feed);
 const isRecent=a=>Date.now()-(Date.parse(a.published)||0)<36*3600000;
 const highlights=['Entertainment','Cyber & Tech',...(!headlineAI.length?['AI & Emerging Technology']:[]),'Climbing','Space & Aviation'].map(category=>feed.filter(a=>a.category===category&&!defense.some(b=>sameStory(a,b))).sort((a,b)=>Number(isRecent(b))-Number(isRecent(a))||(isRecent(a)&&isRecent(b)?newest(a,b):0)||Number(b.culturalCommentary===true)-Number(a.culturalCommentary===true)||(rank[b.priority]||0)-(rank[a.priority]||0)||newest(a,b))[0]).filter(Boolean);
 const line=a=><FeedStory key={a.url} item={a} date={dateLabel(a.published)} saved={saved.some(b=>sameStory(a,b))} onSave={onSave}/>;
 return <section className="daily-brief"><style>{`.daily-brief{display:grid;gap:18px}.brief-panel{border:1px solid #ef646f35;border-radius:14px;padding:clamp(14px,2vw,24px);background:linear-gradient(135deg,#ef646f08,transparent)}.brief-panel h2{margin:0;font-size:clamp(19px,2vw,24px)}.brief-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px}.brief-line{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;padding:12px 0;border-bottom:1px solid #8883}.brief-line:last-child{border:0}.brief-headline{font-weight:600;font-size:15px;line-height:1.45;color:inherit;text-decoration:none}.brief-headline:hover{text-decoration:underline}.brief-summary{font-size:13px;opacity:.8;margin:5px 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.brief-jobs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px}.brief-job{padding:14px;border:1px solid #ef646f35;border-radius:10px;background:#ef646f06}.brief-job h3{font-size:15px;margin:8px 0}.brief-job p{font-size:12px;margin:6px 0}.brief-panel .eyebrow{margin-bottom:5px}.brief-more{font-size:12px;white-space:nowrap}`}</style>{headlineAI.length>0&&<section className="brief-panel" style={{borderColor:"#87adce88",background:"linear-gradient(135deg,#87adce0e,transparent)"}}><div className="brief-top"><h2>Major AI Developments</h2><button className="small-button brief-more" onClick={()=>navigate("AI & Emerging Technology")}>AI section <ChevronRight size={14}/></button></div>{headlineAI.slice(0,1).map(line)}{headlineAI.length>1&&<details className="feed-compact-more"><summary>{headlineAI.length-1} more AI developments</summary>{headlineAI.slice(1).map(line)}</details>}</section>}<section className="brief-panel"><div className="brief-top"><div><h2>Space Force & Defense</h2></div><button className="small-button brief-more" onClick={()=>navigate('DoD · Space & Cyber')}>Full briefing <ChevronRight size={14}/></button></div>{defense.length?<>{defense.slice(0,1).map(line)}{defense.length>1&&<details className="feed-compact-more"><summary>{defense.length-1} more defense stories</summary>{defense.slice(1).map(line)}</details>}</>:<p className="muted">No unread defense updates available.</p>}<p className="muted" style={{fontSize:11,marginBottom:0}}>Public-source awareness only.</p></section><section className="brief-panel"><div className="brief-top"><div><h2>Three roles to review</h2></div><button className="small-button brief-more" onClick={()=>navigate('Career')}>All opportunities <ChevronRight size={14}/></button><PreferencesShortcut navigate={()=>navigate('Career')}/></div><CompanyStatus/><CareerStyles/><div className="feed-compact-list">{jobs.slice(0,1).map(j=><a key={j.url} href={j.url} target="_blank" rel="noreferrer">{j.title}<NewJobBadge job={j}/><small>{j.company} · {j.location}</small></a>)}</div>{jobs.length>0&&<details className="feed-compact-more"><summary>Review {jobs.length} roles and requirements</summary><div className="brief-jobs">{jobs.map((j,i)=><JobCard key={j.url} rank={i+1} job={j} saved={savedJobs} toggle={toggleJob} compact/>)}</div></details>}{!jobs.length&&<p className="muted">{careers?'No matching roles in the current collection.':'Loading career priorities…'}</p>}<p className="muted" style={{fontSize:11,marginBottom:0}}>Colorado Springs first, with distinct employers where possible. Verify qualifications and posting status before applying.</p></section><section className="brief-panel"><div className="brief-top"><div><h2>Worth a look</h2></div></div>{highlights.length?<details className="feed-compact-more"><summary>{highlights.length} curated stories</summary>{highlights.map(a=><div key={a.url}><button className="small-button" style={{fontSize:11,padding:'3px 8px'}} onClick={()=>navigate(a.category)}>{a.category}</button>{line(a)}</div>)}</details>:<p className="muted">No new unread stories in this edition.</p>}</section></section>
}
function Academy(){const lessons=[["Systems thinking","Define boundaries, inputs, outputs, and feedback. A system is more than its components.","Map a fictional satellite ground station and its external dependencies.","What defines what is inside a system?","System boundary"],["Lifecycle","Compare concept, development, production, operation, and retirement.","Map a monitoring tool to lifecycle stages.","Which stage establishes stakeholder needs?","Concept"],["Stakeholders","Separate stakeholder needs from design choices.","Interview fictional operators and write three needs.","Is a specific database a need or a design choice?","Design choice"],["Requirements","Write measurable shall statements with conditions and thresholds.","Specify an alert latency of at most two seconds under defined load.","What makes a requirement testable?","Measurable acceptance criteria"],["Traceability","Link needs to requirements, design, and verification evidence.","Build a three-row traceability matrix.","What detects an untested requirement?","Traceability matrix"],["Architecture","Decompose functions and allocate them to components.","Draw ingestion, analysis, and display blocks.","What connects components?","Interfaces"],["Interfaces","Specify data formats, units, timing, and error handling.","Define an API contract for synthetic telemetry.","Why specify units?","Prevent integration errors"],["MBSE","Use models as consistent representations of structure and behavior.","Sketch a block definition and activity diagram.","What does an activity diagram describe?","Behavior"],["Trade studies","Compare alternatives using weighted criteria and sensitivity analysis.","Score three designs on cost, latency, and risk.","What tests whether weights change the winner?","Sensitivity analysis"],["Probability","Use conditional probability and independence assumptions.","Calculate the chance of two independent failures.","When can probabilities be multiplied directly?","Independent events"],["Reliability","Series reliability multiplies component reliabilities; ideal parallel redundancy improves availability.","Use the reliability simulator below.","What can defeat redundant components simultaneously?","Common-cause failure"],["FMEA","Identify failure modes, effects, detection, and mitigation.","Create a failure-mode table for a fictional sensor.","What does FMEA examine?","Failure modes and effects"],["Verification","Check whether specified requirements are satisfied.","Write a test with inputs, expected results, and evidence.","Did we build the system right?","Verification"],["Validation","Check whether the system meets intended stakeholder needs.","Design an operator acceptance scenario.","Did we build the right system?","Validation"],["Risk","Estimate likelihood and consequence, assign owners, and track mitigation.","Build a risk register with three entries.","What remains after mitigation?","Residual risk"],["Configuration management","Control baselines, changes, and versioned evidence.","Create a change request and impact assessment.","What identifies an approved configuration?","Baseline"],["Defense acquisition","Relate technical reviews to lifecycle decisions and evidence.","Outline fictional SRR, PDR, and CDR exit criteria.","Which review evaluates preliminary design?","PDR"],["Cyber resilience","Integrate protection, detection, recovery, and mission continuity.","Map threats to requirements for a public fictional system.","What supports recovery after disruption?","Resilience"],["Research methods","Form a research question, hypothesis, and reproducible evaluation.","Compare two synthetic monitoring architectures.","What makes an experiment reproducible?","Documented methods and data"],["Capstone","Combine requirements, architecture, trade studies, risk, and verification.","Build a public portfolio dossier for a fictional telemetry system.","What links test evidence to requirements?","Traceability"]];const [n,N]=useState(0),[show,S]=useState(false),[done,D]=useState(()=>{try{return JSON.parse(accountStorage.getItem('ti-systems-academy')||'[]')}catch{return []}});const [rate,R]=useState(1228),[benefit,B]=useState(5250),[years,Y]=useState(3),[fees,F]=useState(0);const l=lessons[n];return <section className="panel"><h2>Systems Engineering Academy</h2><p>Work through 20 sequential lessons at your own pace. Revisit any concept, reveal the knowledge-check answer, and mark lessons complete. Sign in to save lesson progress to your account.</p><p>{done.length} / {lessons.length} completed</p><progress value={done.length} max={lessons.length}/><p><select value={n} onChange={e=>{N(Number(e.target.value));S(false)}}>{lessons.map((x,i)=><option key={i} value={i}>{i+1}. {x[0]}{done.includes(i)?' (complete)':''}</option>)}</select></p><h3>{n+1}. {l[0]}</h3><p>{l[1]}</p><h4>Practical exercise</h4><p>{l[2]}</p><h4>Knowledge check</h4><p>{l[3]}</p><button onClick={()=>S(!show)}>{show?'Hide answer':'Reveal answer'}</button>{show&&<p>{l[4]}</p>}<p><button disabled={n===0} onClick={()=>{N(n-1);S(false)}}>Previous</button> <button onClick={()=>{if(!requireAccount())return;const v=[...new Set([...done,n])];D(v);accountStorage.setItem('ti-systems-academy',JSON.stringify(v))}}>Mark complete</button> <button disabled={n===lessons.length-1} onClick={()=>{N(n+1);S(false)}}>Next lesson</button></p><h3>Graduate tuition and reimbursement planner</h3><p>CSU online M.E./M.S.: 30 credits at published $1,228 per credit ($36,840 tuition before fees). <a href="https://online.colostate.edu/degrees/systems-engineering/">Official program</a>. UCCS and Johns Hopkins: confirm current tuition directly with admissions before comparing.</p><p>Illustrative 30-credit degree; change the inputs to model any program. Employer benefits are not guaranteed.</p>{[['Tuition per credit',rate,R],['Total fees',fees,F],['Annual employer reimbursement',benefit,B],['Years of reimbursement',years,Y]].map(([label,value,set])=><label key={label} style={{display:'block'}}>{label} <input type="number" min="0" value={value} onChange={e=>set(Math.max(0,Number(e.target.value)))}/></label>)}<p>Total: ${(30*rate+fees).toLocaleString()} · Estimated employer coverage: ${Math.min(30*rate+fees,benefit*years).toLocaleString()} · Estimated personal cost: ${Math.max(0,30*rate+fees-benefit*years).toLocaleString()}</p><p>Ask HR about annual caps, preapproval, grades, eligible fees, repayment obligations, and payment timing. The $5,250 default is illustrative, not a confirmed PTS benefit.</p><h3>Application pathway</h3><p>January–February: compare admissions and prerequisites. March–April: complete core lessons and choose M.E. or M.S. May–June: request transcripts and references, draft a statement, and ask HR about funding. July–August: submit applications for the intended entry term; fall 2027 deadlines may be earlier. After acceptance: obtain written reimbursement approval and plan course loads.</p></section>}
function SystemsLab(){
 const [a,A]=useState(99),[b,B]=useState(98),[parallel,P]=useState(false);
 const x=a/100,y=b/100, result=parallel?1-(1-x)*(1-y):x*y;
 const lessons=[['Requirements','Write a measurable requirement and acceptance criteria for a fictional monitoring system.'],['Traceability','Map stakeholder needs to requirements, design elements, and test cases.'],['MBSE','Sketch a SysML-style block diagram and interface definitions.'],['Trade studies','Compare three designs using weighted cost, risk, and performance criteria.'],['Reliability','Use the simulator to compare series and parallel architectures.'],['Verification and validation','Write a test plan and distinguish verification from validation.'],['Risk','Create a risk register with likelihood, consequence, mitigation, and owner.']];
 const day=Math.floor(Date.parse(new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date()))/86400000)%lessons.length;
 return <section className="panel"><h2>Systems engineering graduate preparation</h2><p>Target: prepare applications by August 2027. If you intend to start in Fall 2027, apply earlier; confirm each deadline. Your computer science degree and defense engineering background are relevant, but admission is not guaranteed.</p><h3>Programs to investigate</h3><p><a href="https://www.uccs.edu/academics/programs/systems-engineering-me-sye">UCCS · M.E. Systems Engineering</a> · Online, 30 credits. Strong starting point for an alumnus.</p><p><a href="https://online.colostate.edu/degrees/systems-engineering/">Colorado State · M.E. or M.S.</a> · Online, 30 credits; published fall deadline July 1, minimum GPA 3.0, statistics, and Calculus I. Confirm computer science eligibility and 2027 dates.</p><p><a href="https://ep.jhu.edu/programs/systems-engineering/">Johns Hopkins Engineering for Professionals</a> · Investigate online systems engineering options, prerequisites, tuition, and deadlines.</p><h3>Application roadmap</h3><p>January–March: compare programs and prerequisites. April–May: request transcripts, references, and employer tuition information. June–July: draft statements, complete applications for fall entry where applicable, and review funding. August: finalize remaining applications for later entry.</p><h3>Daily concept lab</h3><h4>{lessons[day][0]}</h4><p>{lessons[day][1]}</p><details><summary>All seven exercises</summary>{lessons.map(([n,d])=><p key={n}><strong>{n}:</strong> {d}</p>)}</details><h3>Reliability architecture simulator</h3><p>Compare two independent components in series versus redundant parallel operation.</p>{[['Component A reliability',a,A],['Component B reliability',b,B]].map(([n,v,s])=><label key={n} style={{display:'block',margin:'12px 0'}}>{n}: {v}%<input style={{width:'100%'}} type="range" min="50" max="100" step=".1" value={v} onChange={e=>s(Number(e.target.value))}/></label>)}<button onClick={()=>P(!parallel)}>{parallel?'Parallel redundancy':'Series architecture'} · switch</button><h3>System reliability: {(result*100).toFixed(3)}%</h3><p>{parallel?'R = 1 − (1 − A)(1 − B)':'R = A × B'}. Assumes independent failures and ideal redundancy; excludes common-cause failures.</p><h3>Resource bench</h3><p><a href="https://www.nasa.gov/reference/systems-engineering-handbook/">NASA Systems Engineering Handbook</a> · <a href="https://sebokwiki.org/">SEBoK</a> · <a href="https://www.incose.org/">INCOSE</a></p><p>Use fictional or public systems for portfolio exercises; never include restricted work artifacts.</p></section>
}

function TechnicalOverview(){const nodes=[["Admin/Dev","Progress Notes","The owner can review feedback and sign-ins, reserve households, manage pending pairs, and pause or resume access in the Audit Log."],["Climbing","One expandable competition calendar","The calendar combines organizer information and event dates. Household membership controls access to saved events, notes, and planning fields."],["Household","Shared bills","The piggy bank opens a private household panel for two approved accounts. Thursday trash reminders follow Denver time. Service tabs organize records and their last 30 edits, with CSU units and rates by service. Utility comparisons use a CSU sample bill adjusted to the same period."],["Current Events","Perspectives","I want you to be able to follow a story beyond its headline. Related reports are grouped by topic, with links that distinguish news, editorial questions, and online reactions."],["Weather","Reading a forecast","Daily weather terms rotate automatically. Next term cycles through eight short lessons."],["Picnic","Shared treats","Howie explores the bank and chases a loose berry during the COATI scene. The coffee walk lasts 21 seconds. Fish swim below the ducks, whose occasional curiosity is shown silently."],["Meadow","Weather companions","The two Maltese companions share the Weather meadow. Their activities change with the scene. The Atmosphere control toggles the meadow."],["Account sessions","Session limits","The newspaper checks a 12-hour session limit. Sign out when you leave a shared device and lock any open vaults separately."],["Private workspace","More · Toolbelt","Signed-in readers open grouped utilities directly. Image Studio previews local edits and removes sampled colors for transparent PNGs. Reorder music picks by dragging or tapping the three positions."],["Shared records","Access by feature","Each shared row carries a household ID. The database checks it against the signed-in member on reads and writes. A separate permission returns one travel document link without opening the household’s trip summary or private vaults."],["Feedback","Help and admin review","Google-authenticated feedback is stored privately with section and contact details. Administrators can search reports and dev notes in Audit log."],["Sources","Public RSS, APIs, and reviewed records","Collect publisher links, original publication dates, public job and competition records. Current Events reserves a US policy slot when available, plus distinct international regions. No speculative threat forecasts."],["Collector","Python news collector","Python puts stories from different sources into the same format, removes repeated links, and ranks relevant reporting from a range of sources. It saves the results as JSON. If a source is unavailable, the paper can retain the last dated report rather than invent a new one."],["Automation","GitHub Actions","Morning and evening collection runs at 01:00 and 13:00 UTC (06:00 and 18:00 MST, or 07:00 and 19:00 MDT). The workflows validate code, collect public data, and build or deploy. Runner queues and upstream availability can delay updates."],["Build","Vite and React","Vite packages the React components, JavaScript, styles, and images into files your browser can load. React handles things like expanding an article or switching tabs. The news itself arrives as JSON."],["Hosting","GitHub Pages","GitHub Pages serves the newspaper over HTTPS without a dedicated application server. Anyone can open those public files, which is why private account records and itineraries belong behind account permissions, not in the repository."],["Interface","Responsive navigation and cards","The navigation adapts to smaller screens. Expand a story when you want more context, or visit Learning to practice a subject. You can search and rearrange My Desk without losing the option to restore its original layout."],["Weather & world clocks","Open-Meteo and IANA time zones","Search for a place or airport to request a forecast from public services. It does not require access to your desk. The clocks use each location’s time zone, including daylight saving time."],["Account session","Supabase session and in-memory cache","Your sign-in token stays in the browser tab’s session storage rather than persistent localStorage. Supabase renews the JWT (the token that represents your session) before it expires. If renewal fails and the session is invalid, the app signs you out. Reading the public paper does not require an account."],["Identity","Google OAuth through Supabase Auth","Google confirms who you are through Supabase Auth. Calendar and Tasks are optional connections, and read-only Docs access is requested only when you connect the travel document. Declining one of those optional permissions is not meant to sign you out of the newspaper."],["Private desk","PostgreSQL and PostgREST","newspaper_desk stores account-owned data scoped by user, newspaper, and item key. Authenticated bearer requests use row-level ownership policies; saved links, activity progress, journals, and personal notes stay account-owned. Song picks are publicly readable but only their owner can modify them. Shared collections use explicit membership; surprise gifts retain separate recipient restrictions. The administrator audit log uses a verified account and live authentication-session check, with server-side permission enforcement and no browsing history."],["Toolbelt","Browser-side utilities and bounded public services","PDF and DOCX editing, conversion, image processing, OCR, QR creation (PNG/SVG), and text tools run locally. Explicit PDF sharing uses private storage and expiring links; recipe retrieval is authenticated and publisher-allowlisted. Job, word, article, and TV tools use public data sources. Opt-in Job Watch notifications run every 15 minutes through the shared server scheduler."],["Calendar","Google Calendar permissions","The connected calendar list and event display use read access. Meal links open a prefilled draft that you save in Google Calendar."],["Tasks","Google Tasks API v1","Optional access reads task lists and creates or updates tasks. A Google provider token authorizes the calls; expired permissions require reconnection."],["Learning","Subject tabs and interactive practice","Networking, cybersecurity, computer science, quantum computing, and banking history offer short exercises with feedback. Christian History is under Church. Some quizzes keep browser progress while account study cards use private desk storage."],["Travel","Flight tracker and authorized Edge Functions","Trip selection and flight routes render on a globe; account-owned entries and official airport alerts are separate from public editions. Flight positions and nearby passenger aircraft depend on source availability. Route estimates are not live tracking. The optional restricted Google Docs refresh reads the selected document directly from Google, bypasses the browser cache, and indexes it in memory. Saving an encrypted copy requires an explicit action; failures retain the existing vault."],["Whiteboard","Canvas and private gallery","Draw with adjustable tools, copy or download an image, and save dated snapshots to newspaper_whiteboard_gallery after signing in. Gallery access is owner-scoped; drawings do not enter public feed files."],["Career","Public ATS feeds and reviewed links","Rank technical documentation, cyber assurance, entry software and systems roles by geography or specialty, with up to ten per group, including remote. Manual URL saves retain source links."],["Personalization","Browser appearance preferences","Artist presets, saved artwork, stars, snowfall, the original articulated white and apricot puppies in a moonlit meadow, and the lamppost are presentation layers. The UI respects reduced-motion preferences; appearance selections remain on the device."],["Shared grocery list","Versioned shared shopping list","The button reads the latest list, groups repeated ingredients, and skips pantry checks, water, completed items, and matching entries. A conflicting save triggers a fresh read and comparison. Matching handles common units and preparation terms, but different names can still refer to the same food. My Desk refreshes on open, focus, and a timer. Google Keep updates require a manual paste."],["Reading & reflection","Private notes and saved material","Personal reading, sermon notes, and saved links stay in the account. Recipes Together is a separate shared collection. Journal entries use a separate passphrase."],["Privacy in everyday use","Where personal information belongs","Your calendar and task content is not published in the feed. Supabase Edge Functions and database policies check access to private records. Treat travel and health information as personal, and remember that public site files are visible to anyone."],["Password Bank","My Desk shortcut","My Desk opens Bitwarden in a separate tab. It does not send your newspaper token or read your passwords. Check which Bitwarden account is open before unlocking your vault."],["Bitwarden","External vault and permissions","Bitwarden manages its own sign-in and lock state. A shared newspaper list grants no vault access. Moving a login into a shared vault transfers ownership. Review the shared folder permissions before moving it."],["Recipes Together","Find a recipe and plan dinner","Look for a recipe by ingredient, date added, or cooking time. Open a card to see its servings, prep time, and steps when available. Opening another recipe closes the previous one. Pantry checks are temporary."],["Dining","Picks and meal planning","The monthly Michelin selection appears alongside weekly picks. Restaurant filters use local service hours, date and time, distance, and visit history. Saving a meal plan makes it visible to the pair. Opening a Google Calendar draft sends the details to Google for review."],["Encrypted records","Travel, journal, and address history","The browser encrypts vault contents before saving. The newspaper cannot recover the passphrase. The address book can hold residence, employment, and clearance history. Password manager reminder labels are ordinary account records. Keep actual secrets in your password manager."],["Network Studio","Local canvas and private study","Move and label devices, choose endpoints, and follow simulated packets through working links. Practice outages without sending network traffic. Topology labels persist in this browser profile after sign-out. Use fictional data. Signed-in study and recall records use the private desk."],["Private planning","Owner-only records","Gift planning and saved traffic routes have additional access checks. An address or routing provider may receive location queries when you request directions."],["Reader privacy choice","Public-only analytics gate","The browser checks Global Privacy Control, Do Not Track, the local opt-out, visibility and an allowlist of public top-level sections. A local timestamp estimates visits after 30 minutes and returns within 90 days; it is not transmitted."],["Anonymous counter","What the visit counter sends","The visit counter sends the newspaper, approved public topic, and visit or return flags without your account token. It does not send your identity, full URLs, searches, or private content."],["Daily totals","Daily counts, not personal histories","The database adds visits to a daily total by newspaper, metric, and public topic. It does not keep an individual reading history. These counts are estimates, not a count of unique people. Provider network logs are separate."],["Owner analytics","Who can see the totals","Only the project owner can read the totals after a server-side account check. Other accounts and guests cannot open the dashboard or its data endpoint."]],paths={"Partner sharing":["Interface","Identity","Shared records","Shared grocery list"],"Anonymous analytics":["Interface","Reader privacy choice","Anonymous counter","Daily totals","Owner analytics"],"Edition":["Sources","Collector","Automation","Build","Hosting","Interface"],"Google sign-in":["Interface","Identity","Account session","Private desk"],"Account save":["Interface","Account session","Private desk"],"Password Bank":["Interface","Password Bank","Bitwarden"],"Vaults":["Interface","Encrypted records","Private desk"],"Calendar & tasks":["Interface","Identity","Calendar","Tasks","Interface"],"Recipe shopping":["Interface","Recipes Together","Shared grocery list"],"Meal plan":["Dining","Shared records","Calendar"],"Competitions":["Interface","Climbing","Shared records"],"Flight tracker":["Interface","Account session","Travel","Interface"],"Whiteboard gallery":["Interface","Whiteboard","Account session","Private desk"],"Career":["Sources","Collector","Career","Interface","Private desk"],"Learning":["Interface","Learning","Network Studio","Private desk"],"Reading & reflection":["Interface","Reading & reflection","Private desk"]},index=new Map(nodes.map(([name],i)=>[name,i])),flows=Object.entries(paths).map(([label,names])=>[label,names.map(name=>index.get(name))]),accent='#e9a8b8';return <section className="panel" style={{padding:"clamp(10px,2vw,20px)",margin:"16px 0"}}><h2>Technical Overview</h2><p>I wanted this to be more than a place to read the news. If you’re curious about how it works, start with something you use every day, like saving an article, and follow it through the system. I’ve kept the technical details here so you can connect what you see on screen to what is happening underneath.</p><ArchitectureGuide nodes={nodes} flows={flows} accent={accent}/><h3>How the pieces work together</h3><EngineeringFlow accent={accent}/><SecurityOverview accent={accent} repository="track001/The-Ti-Times"/><details className="panel" style={{padding:14,margin:'12px 0'}}><summary>What stays private, and what happens when something fails</summary><p>You can read the public newspaper without signing in. When you open My Desk, Supabase verifies your session, and the database checks which records you can access. Signing in with Google does not automatically give the newspaper access to your Calendar, Tasks, or Docs. You choose whether to connect those services, and can reconnect them when their permissions expire.</p><p>GitHub Pages serves public files, so I keep private records in the database rather than in the files that make up the site. The database checks account approval and record ownership. Confidential work, credentials, and private itineraries do not belong in a public repository.</p><p>If a source stops responding, look for the last available date or an unavailable notice. The diagrams show how requests move through the newspaper. They are not a live status monitor.</p></details><details className="panel" style={{padding:14,margin:'12px 0'}}><summary>How I check an update before publishing</summary><p>GitHub Actions checks the news collector and interface before publishing. I also need to test real account access, Google permissions, session renewal, and live services separately. A test using a fictional account cannot tell me whether a real Google sign-in works. Public news and private account records are kept separate. Anonymous visit counts are stored separately from the sign-in audit log, and only the owner can read the totals. The privacy page explains those controls in more detail.</p></details><p><a href="https://github.com/track001/The-Ti-Times">Source repository</a> · <a href="https://github.com/track001/The-Ti-Times/actions">Build and deployment history</a> · <a href="https://developers.google.com/calendar/api/v3/reference">Calendar API</a> · <a href="https://developers.google.com/tasks/reference/rest">Tasks API</a> · <a href="https://supabase.com/docs">Supabase documentation</a></p></section>}

let lastTab=location.hash.startsWith('#piano=')?'Piano':new URLSearchParams(window.location.search).get('weather')==='1'?'Weather':new URLSearchParams(window.location.search).get('streaming')==='1'?'Streaming':new URLSearchParams(window.location.search).get('jobwatch')==='1'?'Toolbelt':returningFromWhiteboardOAuth?'Whiteboard':returningAccountTab==='Pets'?'Pets':returningAccountTab==='ADHD'?'Wellbeing':returningAccountTab&&TABS.some(t=>t.name===returningAccountTab)?returningAccountTab:'Feed';
function App() {
  const reading=useReadingProgress();
  const [activeAtmosphere,setActiveAtmosphere]=useState(initialTiEffects);
  const [config, setConfig] =
    useState(DEFAULT_CONFIG);

  const [tab, setTab] = useState(['Audit log','Gifts','Address book','MRT-C','Us & Home'].includes(lastTab)||lastTab==='Open Library'&&!readOpenLibrary()?'Feed':lastTab);const audit=useAuditLog();useVisitAnalytics(tab);useEffect(()=>{const openPiano=()=>{if(location.hash.startsWith('#piano='))setTab('Piano')};window.addEventListener('hashchange',openPiano);return()=>window.removeEventListener('hashchange',openPiano)},[]);useEffect(()=>{lastTab=tab;rememberAccountTab(['Audit log','Gifts','Address book','MRT-C','Us & Home'].includes(tab)?'Feed':tab)},[tab]);useEffect(()=>{if(['Audit log','Gifts','Address book','MRT-C','Us & Home'].includes(tab)&&!audit.allowed)setTab('Feed')},[tab,audit.allowed]);

  const [feed, setFeed] = useState([]);
  const [papers, setPapers] = useState([]);
  const [events, setEvents] = useState([]);

  const [updated, setUpdated] = useState('');

  const [feedStatus, setFeedStatus] =
    useState('loading');

  const [query, setQuery] = useState('');

  const [priorityFilter, setPriorityFilter] =
    useState('all');

  const [visibleCount, setVisibleCount] =
    useState(5);

  const [saved, setSaved] = useState(() => {
    const stored = loadLocal('ti-saved-articles', []);
    return Array.isArray(stored) ? stored : [];
  });

  const [savedRestaurants,setSavedRestaurants]=useState(()=>{const stored=loadLocal('ti-saved-restaurants',{});return stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{}});
  useEffect(()=>saveLocal('ti-saved-restaurants',savedRestaurants),[savedRestaurants]);
  function toggleRestaurant(id,record){if(!requireAccount())return;setSavedRestaurants(prev=>{const next={...prev};if(next[id])delete next[id];else next[id]=record;return next})}
  const diningWishlist=useSharedDining(['Restaurants of the Week','My Desk'].includes(tab),savedRestaurants,toggleRestaurant);
  const [curated,setCurated]=useState(()=>{const stored=loadLocal('ti-curated-art',[]);return Array.isArray(stored)?stored:[]});
  useEffect(()=>{saveLocal('ti-curated-art',curated)},[curated]);
  const wallpaper=useWallpaper(curated);
  function toggleArt(art){
    if(!requireAccount())return;
    const alreadySaved=curated.some(item=>item.id===art.id);
    setCurated(old=>alreadySaved?old.filter(item=>item.id!==art.id):[...old,art]);
    if(alreadySaved&&wallpaper.current.key===savedWallpaperValue(art.id))wallpaper.choose(DEFAULT_TI_BACKGROUND);
  }
  function chooseSavedArt(art){if(requireAccount()){if(!curated.some(item=>item.id===art.id))setCurated(old=>[...old,art]);wallpaper.choose(savedWallpaperValue(art.id))}}

  const [savedVerses,setSavedVerses]=useState(()=>{const stored=loadLocal('ti-saved-verses',[]);return Array.isArray(stored)?stored:[]});
  useEffect(()=>saveLocal('ti-saved-verses',savedVerses),[savedVerses]);
  function toggleVerse(verse){if(!requireAccount())return false;setSavedVerses(old=>old.some(x=>x.id===verse.id)?old.filter(x=>x.id!==verse.id):[{...verse,note:'',savedAt:new Date().toISOString()},...old]);return true;}
  function updateVerseNote(id,note){if(!requireAccount())return false;setSavedVerses(old=>old.map(v=>v.id===id?{...v,note}:v));return true;}

  // Keep saved reading independent of the generated feed.

  useEffect(() => {
    saveLocal('ti-saved-articles', saved);
  }, [saved]);

  // Load configuration and periodically refresh news data.

  useEffect(() => {
    let active = true;
    let refreshing = false;

    async function getJSON(path) {
      const response = await fetch(BASE + path, {
        cache: 'no-cache'
      });

      if (!response.ok) {
        throw new Error(path);
      }

      return response.json();
    }

    async function refreshData() {
      if (refreshing || !active) return;

      refreshing = true;

      try {
        await Promise.allSettled([
          getJSON('config.json')
            .then(data => {
              if (!active) return;

              setConfig({
                ...DEFAULT_CONFIG,
                ...data,
                links: {
                  ...DEFAULT_CONFIG.links,
                  ...data.links
                }
              });
            }),

          getJSON('data/feed.json')
            .then(data => {
              if (!active) return;

              setFeed(curateBriefing(Array.isArray(data.items) ? data.items : []));

              setUpdated(data.generatedAt || '');
              setFeedStatus('ready');
            })
            .catch(() => {
              if (!active) return;

              setFeedStatus(previous =>
                previous === 'ready'
                  ? 'ready'
                  : 'unavailable'
              );
            }),

          getJSON('data/research.json')
            .then(data => {
              if (!active) return;

              setPapers(
                Array.isArray(data.items)
                  ? data.items
                  : []
              );
            }),

          getJSON('data/competitions.json')
            .then(data => {
              if (!active) return;

              setEvents(
                Array.isArray(data.items)
                  ? data.items
                  : []
              );
            })
        ]);
      } finally {
        refreshing = false;
      }
    }

    refreshData();

    // Refresh every five minutes while the site is open.

    const timer = setInterval(
      refreshData,
      5 * 60 * 1000
    );

    // Refresh when returning to the browser tab.

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') {
        refreshData();
      }
    }

    document.addEventListener(
      'visibilitychange',
      onVisibilityChange
    );

    return () => {
      active = false;

      clearInterval(timer);

      document.removeEventListener(
        'visibilitychange',
        onVisibilityChange
      );
    };
  }, []);

  const [savedJobs,setSavedJobs]=useState(()=>{const items=loadLocal('ti-saved-jobs',[]);return Array.isArray(items)?items:[]});
  useEffect(()=>saveLocal('ti-saved-jobs',savedJobs),[savedJobs]);
  function toggleJob(job){if(!requireAccount())return;setSavedJobs(old=>old.some(x=>sameDeskURL(x.url,job.url,'job'))?old.filter(x=>!sameDeskURL(x.url,job.url,'job')):[...old,job])}
  async function updateSavedApplication(url,fields){
    if(!requireAccount())return {ok:false,message:'Sign in to edit this application.'};
    const owner=getAccountSnapshot().user?.id,key='ti-saved-jobs';
    const current=loadLocal(key,savedJobs);
    const job=Array.isArray(current)&&current.find(item=>sameDeskURL(item.url,url,'job'));
    if(!job)return {ok:false,message:'This job is no longer saved.'};
    let next;try{next=updateApplication(job,fields)}catch(error){return {ok:false,message:error.message}}
    const ok=await accountStorage.setItem(key,JSON.stringify(current.map(item=>item===job?next:item)));
    if(!ok||getAccountSnapshot().user?.id!==owner)return {ok:false,message:'Could not confirm account sync. Please try again.'};
    const patch=applicationDetails(next);
    setSavedJobs(old=>old.map(item=>sameDeskURL(item.url,url,'job')?{...item,...patch}:item));
    return {ok:true};
  }
  async function refreshDeskTitles(updates){
    if(!requireAccount())return {ok:false,message:'Sign in to refresh titles.'};
    const owner=getAccountSnapshot().user?.id,key='ti-saved-articles';
    const refresh=item=>{const match=updates.find(u=>sameDeskURL(u.url,item.url));return match?upgradeDeskTitle(item,match.title,match.source):item};
    let current;try{current=JSON.parse(accountStorage.getItem(key))||saved}catch{current=saved}
    const next=current.map(refresh),count=next.filter((item,i)=>item!==current[i]).length;
    if(!count)return {ok:true,count};
    const ok=await accountStorage.setItem(key,JSON.stringify(next));
    if(!ok||getAccountSnapshot().user?.id!==owner)return {ok:false,message:'Could not confirm account sync.'};
    setSaved(old=>old.map(refresh));return {ok:true,count};
  }
  async function renameDeskLink(url,title){
    if(!requireAccount())return {ok:false,message:'Sign in to edit this bookmark.'};
    const owner=getAccountSnapshot().user?.id,key='ti-saved-articles';
    const existing=findExistingLink(url,saved,'article');
    if(!existing)return {ok:false,message:'This bookmark is no longer saved.'};
    let updated;try{updated=renameDeskRecord(existing,title)}catch(e){return {ok:false,message:e.message}}
    const ok=await accountStorage.setItem(key,JSON.stringify(saved.map(item=>item===existing?updated:item)));
    if(!ok||getAccountSnapshot().user?.id!==owner)return {ok:false,message:'Could not save the title to your account. Please try again.'};
    setSaved(old=>old.map(item=>sameDeskURL(item.url,existing.url)&&canRenameDeskRecord(item)?renameDeskRecord(item,title):item));
    return {ok:true,message:'Bookmark title updated.'};
  }
  async function addDeskLink(record){
    if(!requireAccount())return {ok:false,message:'Sign in to save this link.'};
    const owner=getAccountSnapshot().user?.id, isJob=record.kind==='job', current=isJob?savedJobs:saved, set=isJob?setSavedJobs:setSaved;
    const key=isJob?'ti-saved-jobs':'ti-saved-articles';
    const existing=findExistingLink(record.url,current,record.kind);
    if(existing){if(!isJob&&record.deskTitleOverride&&canRenameDeskRecord(existing))return renameDeskLink(existing.url,record.title);if(!isJob&&['publisher','feed'].includes(record.titleSource)&&canRefreshDeskTitle(existing)){const result=await refreshDeskTitles([{url:existing.url,title:record.title,source:record.titleSource}]);return {...result,message:result.ok?'Bookmark title updated.':result.message}}const ok=await accountStorage.setItem(key,JSON.stringify(current));return {ok,message:ok?'Already saved in your '+(isJob?'career opportunities.':'reading list.'):'Could not confirm account sync. Please try again.'}}
    const other=findExistingLink(record.url,isJob?saved:savedJobs,isJob?'article':'job');
    if(other)return {ok:false,message:'This link is already in your '+(isJob?'saved reading.':'saved career opportunities.')+' Remove it there first if you want to change its type.'};
    const ok=await accountStorage.setItem(key,JSON.stringify([...current,record]));
    if(!ok||getAccountSnapshot().user?.id!==owner)return {ok:false,message:'Could not save to your account. Please try again.'};
    set(old=>findExistingLink(record.url,old,record.kind)?old:[...old,record]);return {ok:true};
  }
  function toggleSaved(item) { if(!requireAccount())return;
    setSaved(previous => {
      const exists = previous.some(
        savedItem => (sameStory(savedItem, item)||sameDeskURL(savedItem.url,item.url))
      );

      return exists
        ? previous.filter(
            savedItem => !(sameStory(savedItem, item)||sameDeskURL(savedItem.url,item.url))
          )
        : [...previous, item];
    });
  }

  function restoreSaved(items) {
    if (Array.isArray(items)) {
      setSaved(items);
    }
  }

  function navigate(name) {
    if(name==='Open Library'&&!readOpenLibrary())return;
    if(name==='Us & Home'&&!audit.allowed)return;
    if(name==='MRT-C'&&!audit.allowed)return;
    if(name!=='Piano'&&location.hash.startsWith('#piano='))history.replaceState(null,'',location.pathname+location.search);
    setTab(name);
    setQuery('');
    setPriorityFilter('all');
    setVisibleCount(10);
    requestAnimationFrame(()=>{if(['Feed','My Desk'].includes(name))window.scrollTo({top:0,left:0,behavior:'instant'});else document.getElementById('reading-start')?.scrollIntoView({block:'start',behavior:'instant'})});
  }

  const date = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/Denver'
  });

  const order = {
    critical: 0,
    timeSensitive: 1,
    developing: 2,
    informational: 3,
    learning: 4
  };

  const [climbTopic,setClimbTopic] = useState(combinedClimbs);
  const climbSections = climbingSections(tab==='Climbing' ? feed.filter(item=>item.category==='Climbing') : [],climbTopic,true);
  const filtered = (tab==='Climbing'?climbSections.articles:feed).filter(reading.visible)
    .filter(item =>
      tab === 'Feed' || item.category === tab
    )
    .filter(item => item.category !== 'Climbing' || !/\b(job board|job posting|job listing|now hiring|is hiring|we are hiring|apply now|help wanted)\b|\/jobs?\//i.test((item.title||'')+' '+(item.url||'')))

    .filter(item =>
      priorityFilter === 'all' ||
      item.priority === priorityFilter
    )
    .filter(item => {
      const related = (item.sources || [])
        .map(source =>
          `${source.title || ''} ${source.source || ''}`
        )
        .join(' ');

      const text = `
        ${item.title || ''}
        ${item.summary || ''}
        ${item.source || ''}
        ${related}
      `.toLowerCase();

      return text.includes(query.toLowerCase());
    })
    .sort((a, b) =>
      Number(majorAI(b))-Number(majorAI(a)) ||
      (order[a.priority] ?? 3) -
      (order[b.priority] ?? 3) ||
      (Date.parse(b.published) || 0) -
      (Date.parse(a.published) || 0)
    );

  const newsTabs = [
    'Cyber & Tech',
    'AI & Emerging Technology',
    'DoD · Space & Cyber',
    'Space & Aviation',
    'Climbing',
    'Finance'
  ];

  const visibleNews = filtered.slice(
    0,
    visibleCount
  );

  const dashboard = [
    { title: 'DoD · Space & Cyber', subtitle: 'Space Force, defense cyber, and mission assurance', icon: Shield, target: 'DoD · Space & Cyber' },
    {
      title: 'Cyber & technology',
      subtitle: 'Security incidents, research, and hardware',
      icon: Cpu,
      target: 'Cyber & Tech'
    },
    {
      title: 'Space & aviation',
      subtitle: 'Space systems and FAA updates',
      icon: Satellite,
      target: 'Space & Aviation'
    },
    {
      title: 'Competition climbing',
      subtitle: 'Competition calendar and climbing news',
      icon: Mountain,
      target: 'Climbing'
    },
    {
      title: 'Daily learning',
      subtitle: 'InfoSec lessons, quizzes, and research',
      icon: Brain,
      target: 'Learning'
    },
    {
      title: 'Financial literacy',
      subtitle: 'Money basics, banking, and quantum security',
      icon: TrendingUp,
      target: 'Finance'
    },
    {
      title: 'Entertainment',
      subtitle: 'Movies, franchises, and major game releases',
      icon: Gamepad2,
      target: 'Entertainment'
    }
  ];

  return (
    <main className="app" data-topic={tab} style={{'--section-accent':SECTION_COLORS[tab]||'#e9a8b8'}}><button type="button" className="release-mini" onClick={()=>document.querySelector('button.paper-help')?.click()}><strong>v1.1.1 · Feature freeze</strong> <span>Security updates and ongoing testing. The next note will list what changed.</span></button>

      {/* MASTHEAD */}
      {tab === 'Feed' && <DailyVerse saved={savedVerses} toggle={toggleVerse} onNote={updateVerseNote}/>}

      <div className="gift-masthead compact-masthead"><div className="masthead-left"><div className="ti-masthead-nav-row"><StorybookLamp/><nav className="masthead-primary-nav" aria-label="Main navigation"><button type="button" aria-pressed={tab!=='My Desk'} onClick={()=>navigate('Feed')}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h4m3 0h3M7 16h4m3 0h3"/></svg>Daily Briefing</button><button type="button" aria-pressed={tab==='My Desk'} onClick={()=>navigate('My Desk')} title="Calendar, tasks, and saved items"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M3 10l9-7 9 7v10H3zM9 20v-7h6v7"/></svg>My Desk</button></nav></div><MastheadAccount/></div><div className="masthead-right"><ListeningNow person="Ti" accent="#e9a8b8"/><ShootingStars active={activeAtmosphere} setActive={setActiveAtmosphere} wallpaper={wallpaper} savedArt={curated} mrtAllowed={audit.allowed}/></div></div>{!(tab==='My Desk')&&<><header className={"hero"+(tab==="Feed"?"":" hero-compact")}>
        <div className="hero-content">
          {tab==="Feed"&&<div className="eyebrow masthead-label">PERSONAL PROJECT / EST. 2026</div>}

          <h1>{displayTitle(config.title)}</h1>

          {tab==="Feed"&&<p className="intro">{displayProse(config.description)}</p>}

          <div className="social-links masthead-quicklinks" aria-label="Quick links">
            {Object.entries(config.links)
              .filter(([, url]) => url)
              .map(([name, url]) => (
                <External key={name} href={url} title={name==='Goodreads'?'My Goodreads profile':name==='Queue' ? 'My movie and TV show reviews, ratings, and watchlist.' : name}>
                  {name==="Goodreads"?<BookOpen size={14} aria-hidden="true"/>:<QuickLinkIcon name={name}/>}{name}
                </External>
              ))}
          </div>

          {tab==="Feed"&&<div className="author">by {config.author}</div>}
        </div>

      </header>
      <div className="paper-action-dock"><Help tab={tab}/><TravelLinkReminder/></div><CompactNavigation tabs={(getAccountSnapshot().state==='signed-in'&&!getAccountSnapshot().diningOnly)?[...TABS,...privateLibraryTabs(),...(audit.allowed?[{name:'MRT-C',icon:Shield}]:[]),...(accountStorage.getItem('ti-pet-howie')?[{name:'Pets',icon:BookOpen}]:[]),{name:'Toolbelt',icon:Music2}]:TABS} active={tab} navigate={navigate} privateActions={audit.allowed?<div className="private-nav-actions"><AuditTabButton audit={audit} active={tab==='Audit log'} onClick={()=>navigate('Audit log')}/></div>:null} privateMenu={audit.allowed?<><button type="button" aria-current={tab==='Us & Home'?'page':undefined} onClick={()=>navigate('Us & Home')}><BookOpen size={16}/> Us &amp; Home</button><button type="button" onClick={()=>navigate('Gifts')}><GiftNavIcon size={16}/> Gifts</button><button type="button" onClick={()=>navigate('Address book')}><AddressNavIcon size={16}/> Address book</button></>:null}/>

      {tab==="Feed"&&<details aria-label="Edition summary" className="edition-summary" style={{border:'1px solid #ef646f45',borderRadius:12,padding:'14px 16px',margin:'8px 0 14px',background:'#141018ce'}}><summary>Edition details · {date}</summary>
        <div className="edition-stat-grid" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,150px),1fr))',gap:'8px 12px'}}>
          <div style={{padding:'9px 12px',minWidth:0}}><small style={{display:'block',opacity:.8}}>Today's edition</small><strong style={{fontSize:15}}>{date}</strong></div>
          <div style={{padding:'9px 12px'}}><small style={{display:'block',opacity:.8}}>Collected stories</small><strong style={{fontSize:23,fontVariantNumeric:'tabular-nums'}}>{feed.length}</strong></div>
          <div style={{padding:'9px 12px'}}><small style={{display:'block',opacity:.8}}>Saved articles</small><strong style={{fontSize:23,fontVariantNumeric:'tabular-nums'}}>{getAccountSnapshot().user?saved.length:<span style={{fontSize:14}}>Sign in to save</span>}</strong></div>
        </div>
        <EditionRunStatus updated={updated}/>
        <details className="edition-source-details"><summary>Sources & edition freshness</summary><FeedFreshness updated={updated} feed={feed}/><div className="edition-category-counts" aria-label="Stories by topic">{['Cyber & Tech','Climbing','DoD · Space & Cyber','AI & Emerging Technology','Space & Aviation','Finance','Entertainment'].map(category=><div key={category}><span>{category}</span><strong>{feed.filter(a=>a.category===category).length}</strong></div>)}</div><small className="muted">Counts reflect distinct news stories, not the number of source articles or separate learning and research resources.</small></details>
      </details>}
      
      {tab === 'Feed' && <RenewalBanner />}

      {/* NAVIGATION */}

      <CompetitionReviewNotice open={()=>navigate('Climbing')}/>

      </>}{tab==='My Desk'&&<><CompetitionReviewNotice open={()=>navigate('Climbing')}/></>}{(tab==='My Desk')&&<div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,margin:'12px 0 4px',flexWrap:'wrap'}}><span style={{fontSize:13,opacity:.8}}>{new Intl.DateTimeFormat('en-US',{dateStyle:'full'}).format(new Date())}</span><button onClick={()=>navigate('Feed')} style={{fontSize:13,padding:'7px 12px',borderRadius:20}}>Back to briefing</button></div>}<div className="page-content" id="reading-start"><Recommendations onSave={addDeskLink}/><LearningHints tab={tab}/>
        {tab === 'Weather' && <SheepProcession effects={activeAtmosphere}/>}
        <TabGuide tab={tab}/>
        
        {tab === 'Open Library' && readOpenLibrary() && <OpenLibrary/>}
        {tab === 'MRT-C' && audit.allowed && <MrtBriefing/>}
        {tab === 'Audit log' && audit.allowed && <Inbox audit={<AuditLog audit={audit}/>}/>}
        {tab === 'Gifts' && audit.allowed && <GiftPlanner/>}
        {tab === 'Address book' && audit.allowed && <AddressHistory/>}
        {tab === 'Church' && <ChurchLearning/>}
        {tab === 'Current Events' && <CurrentEvents saved={saved} onSave={toggleSaved}/>}
        {tab === 'Restaurants of the Week' && <><button type="button" onClick={()=>navigate('Ti’s Café')}><CafeIcon size={17}/> Ti’s Café</button><DiningPicks wishlist={diningWishlist}/></>}
        {tab === 'Ti’s Café' && <TisCafe/>}
        {tab==='Pets'&&getAccountSnapshot().state==='signed-in'&&accountStorage.getItem('ti-pet-howie')&&<Pets key={getAccountSnapshot().user.id} owner={getAccountSnapshot().user.id}/>}
        {tab === 'Flight Tracker' && <React.Suspense fallback={<p role="status">Loading section…</p>}><FlightTracker storageKey="ti-flight-tracker" accent="#e9a8b8"/></React.Suspense>}
        {tab === 'Us & Home' && audit.allowed && <UsAndHome openDesk={()=>navigate('My Desk')}/>}
        {tab === 'Wellbeing' && <Wellbeing saved={saved} onSave={toggleSaved} openDesk={()=>navigate('My Desk')}/>}
        {tab==='Toolbelt'&&(getAccountSnapshot().state==='signed-in'&&!getAccountSnapshot().diningOnly)&&<React.Suspense fallback={<p role="status">Loading Toolbelt…</p>}><Toolbelt feed={feed} savedJobs={savedJobs} toggleJob={toggleJob} openStreaming={()=>navigate('Streaming')}/></React.Suspense>}{tab === 'Piano' && <React.Suspense fallback={<p role="status">Loading piano…</p>}><PianoStudio/></React.Suspense>}
        {tab === 'Whiteboard' && <React.Suspense fallback={<p role="status">Loading section…</p>}><Whiteboard storageKey={'ti-whiteboard:'+ (getAccountSnapshot().user?.id||'guest')} accent="#e9a8b8"/></React.Suspense>}
        {tab === 'Technical Overview' && <TechStack account={getAccountSnapshot()} tint="#ffbace"><TechnicalOverview/></TechStack>}
        {tab === 'Art Gallery' && <ArtGallery saved={curated} toggle={toggleArt} setWallpaper={chooseSavedArt} wallpaperKey={wallpaper.current.key} openDesk={()=>navigate('My Desk')}/>}
        
        {tab === 'Career' && <CareerBoard saved={savedJobs} toggle={toggleJob}/>}
        {tab === 'Systems Engineering' && <><Academy/><SystemsLab/></>}

        {/* MAIN FEED */}

        {tab === 'Feed' && <><ReadingFilter/><CurrentEventsBrief onOpen={()=>navigate('Current Events')}/><DailyBriefing feed={feed.filter(reading.visible)} navigate={navigate} saved={saved} onSave={toggleSaved} savedJobs={savedJobs} toggleJob={toggleJob}/><details className="feed-disclosure"><summary>Streaming & entertainment</summary><StreamingBrief open={()=>navigate('Streaming')}/></details></>}
        
        {/* CYBERSECURITY AND TECHNOLOGY */}

        {tab === 'AI & Emerging Technology' && <><SectionTitle icon={Brain} title="AI & emerging technology" subtitle="Significant developments, independent reporting, safety incidents, and research."/>{majorAIStories(feed.filter(reading.visible)).length>0&&<section className="panel" style={{border:'1px solid #87adce88',padding:16,margin:'12px 0'}}><h2 style={{marginTop:0}}>Major AI Developments</h2>{majorAIStories(feed.filter(reading.visible)).map(a=><article key={a.url} style={{margin:'12px 0'}}><a href={a.url} target="_blank" rel="noreferrer" style={{fontWeight:600}}>{displayTitle(a.title)}</a><div className="article-meta"><span>{a.source}</span><span>{dateLabel(a.published)}</span></div><ReadingActions item={a}/><ArticleInsight item={a} compact/></article>)}</section>}<AISnapshot articles={feed.filter(a=>a.category==='AI & Emerging Technology'&&reading.visible(a))}/></>}
        {tab === 'Cyber & Tech' && (
          <>
            <SectionTitle
              icon={Shield}
              title="Cybersecurity & technology"
              subtitle="Security advisories, incidents, computing, and engineering."
            />

            <article className="panel">
              <h3>Company & organization watch</h3>

              <SourceLinks sources={WATCHLIST} />
            </article>
          </>
        )}

        {tab === 'DoD · Space & Cyber' && (
          <>
            <SectionTitle icon={Shield} title="DoD · Space & Cyber" subtitle="Public defense news, space mission assurance, and defensive cybersecurity." />
            <details className="panel"><summary>Mission assurance reference library</summary><p>Recent reporting uses a 30-day window, prioritizing the latest two weeks. Standing strategic documents are separate, dated context, not current news.</p><h3>Standing situational awareness briefs</h3>{[{"title":"FY2027 USSPACECOM posture statement","date":"2026 · Congressional testimony","url":"https://www.spacecom.mil/Portals/57/2026%20CDRUSSPACECOM%20Posture%20Statement%20-%20Final.pdf","summary":"The command identifies cyber defense, resilient command and control, and allied integration among its priorities.","why":"Provides strategic context for translating cybersecurity findings into mission risk and commander-level recommendations."},{"title":"Space Force Objective Force 2040","date":"2026 · Strategic planning document","url":"https://www.spaceforce.mil/Portals/2/Documents/SAF_2026/OFD_2040_Baseline_Final_v2.3A.pdf#page=74","summary":"The service distinguishes network operations from defensive cyber operations and emphasizes resilience and zero trust throughout system development.","why":"Connects security engineering, sustainment, and defensive assessments to long-term mission assurance."},{"title":"SSC forms defensive cyber squadrons","date":"March 23, 2026 · SSC Public Affairs","url":"https://www.ssc.spaceforce.mil/Newsroom/Article-Display/Article/4440303/ussf-space-systems-command-announces-formation-of-defensive-cyber-squadrons","summary":"Space Systems Command announced two defensive cyber squadrons supporting launch operations.","why":"Illustrates how defensive cyber capabilities are integrated into space mission execution."}].map(b=><article className="panel" key={b.url}><div className="eyebrow">ENDURING CONTEXT · {b.date}</div><h3>{displayTitle(b.title)}</h3><p><strong>BLUF:</strong> {displayProse(b.summary)}</p><p><strong>Professional relevance:</strong> {displayProse(b.why)}</p><External href={b.url}>Original public source</External></article>)}
              <p>Peterson SFB, Space Force, and combatant command developments; defensive cyber, risk management, security engineering, and public acquisition announcements.</p>
              <SourceLinks sources={[
                {name:'Peterson & Schriever SFB',url:'https://www.petersonschriever.spaceforce.mil/',description:'Installation and Space Base Delta news.'},
                {name:'Combat Forces Command (CFC)',url:'https://www.ussf-cfc.spaceforce.mil/',description:'Official service command news and fact sheets.'},
                {name:'U.S. Space Command',url:'https://www.spacecom.mil/',description:'Public command announcements.'},
                {name:'U.S. Space Force',url:'https://www.spaceforce.mil/News/',description:'Service news and organizational developments.'},
                {name:'U.S. Cyber Command',url:'https://www.cybercom.mil/',description:'Public defensive cyber developments.'},
                {name:'DISA',url:'https://www.disa.mil/',description:'Defense IT and cybersecurity policy.'},
                {name:'DoD Cyber Exchange',url:'https://public.cyber.mil/',description:'Public STIGs, RMF, and security guidance.'},
                {name:'CISA KEV',url:'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',description:'Known exploited vulnerabilities for defensive prioritization.'},
                {name:'Defense contract announcements',url:'https://www.defense.gov/News/Contracts/',description:'Publicly announced awards and acquisitions.'},
                {name:'SAM.gov',url:'https://sam.gov/',description:'Public federal contracting opportunities.'}
              ]}/>
              <p className="muted">Public-source awareness only. Not an official operational briefing or contract status tracker. No internal mission, personnel, or contract information is collected.</p>
            </details>
          </>
        )}

        {/* SPACE AND AVIATION */}

        {tab === 'Space & Aviation' && (
          <>
            <SectionTitle
              icon={Satellite}
              title="Space & aviation"
              subtitle="Space systems, aerospace, and public aviation updates."
            />

            <article className="panel">
              <h3>FAA & aerospace resources</h3>

              <SourceLinks sources={AVIATION_SOURCES} />

              <p className="muted">
                This feed is not an official preflight
                briefing or operational aviation alert system.
              </p>
            </article>
          </>
        )}

        {/* CLIMBING */}

        {tab === 'Climbing' && (
          <>
            <CompetitionBoard additional={events.map((event,index)=>({id:event.registration||event.source||index,title:event.name,venue:event.venue,location:event.location,date:/^\d{4}-\d{2}-\d{2}$/.test(event.date||'')?event.date:'',dateHint:event.date,endDate:event.endDate,registration:event.registration,original:event}))} renderAdditional={event=><CompetitionCard event={event} embedded/>}/>

            <article className="panel">
              <h3>Competition discovery</h3>

              <p>
                Colorado Springs, Denver, Boulder, Golden,
                Castle Rock and Fort Collins.
              </p>

              <SourceLinks sources={CLIMBING_SOURCES} />

              <p className="muted">
                Registration dates, fees, and eligibility
                must be verified against event announcements.
              </p>
            </article>


            <SectionTitle
              icon={Mountain}
              title="Climbing news"
            />
            <ClimbingTopics sections={climbSections} choose={t=>{setClimbTopic(t);setVisibleCount(10);setQuery('');setPriorityFilter('all')}}/>
            <ClimbingReference topic={climbSections.active}/>{climbSections.active==="Routesetting"&&<section className="panel"><h3>Professional routesetting</h3><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,240px),1fr))',gap:12}}>{[['Clinics & certification','#e8bc69',[['USA Climbing clinic schedule','https://usaclimbing.org/community/routesetters/routesetting-clinics/'],['USAC development resources','https://usaclimbing.org/community/routesetters/routesetting-resources/'],['Commercial and paid clinics','https://www.google.com/search?q=commercial+routesetting+clinic+workshop+climbing+gym']]],['Movement & setting education','#83b58b',[['Bold Climbing','https://www.google.com/search?q=Bold+Climbing+routesetting'],['Impact Routesetting','https://www.google.com/search?q=Impact+Routesetting'],['Thread Climbing','https://www.google.com/search?q=Thread+Climbing+routesetting'],['World Cup setting','https://www.google.com/search?q=IFSC+World+Climbing+routesetting']]],['Hold identification & materials','#87adce',[['My Climbing Hold Atlas','https://track001.github.io/climbing-hold-atlas/'],['Hold brand catalogs','https://www.google.com/search?q=climbing+hold+brand+catalog+shapes'],['New hold lines and materials','https://www.google.com/search?q=climbing+holds+new+shapes+polyurethane+fiberglass+recycled']]]].map(([name,color,links])=><article key={name} style={{border:'1px solid '+color+'66',padding:14,borderRadius:10}}><h4 style={{color}}>{name}</h4>{links.map(([n,u])=><p key={n}><a href={u} target="_blank" rel="noreferrer">{n}</a></p>)}</article>)}</div><h4>Hold identification checklist</h4><p>Compare manufacturer logo, molded identifiers, profile, texture, attachment type, and catalog photos. Distinguish PU, polyester, fiberglass shells, and wooden volumes using manufacturer specifications rather than appearance alone.</p><p className="muted">Clinic discovery links are not confirmed registration listings. Check dates, fees, prerequisites, and availability with the organizer.</p></section>}
          </>
        )}

        {/* FINANCE */}

        {tab === 'Finance' && (
          <>
            <React.Suspense fallback={<p role="status">Loading section…</p>}><Finance config={config} /></React.Suspense>

            <SectionTitle
              icon={TrendingUp}
              title="Financial news"
              subtitle="Public sources on household finances, economic policy, and banking systems."
            />
          </>
        )}

        {tab === 'Weather' && <React.Suspense fallback={<p role="status">Loading weather…</p>}><Weather edition="ti"/></React.Suspense>}
        {tab === 'Streaming' && <React.Suspense fallback={<p role="status">Loading streaming…</p>}><Streaming/></React.Suspense>}

        {/* Dedicated gaming and film digests */}
        {tab === 'Entertainment' && <>
          <SectionTitle icon={Gamepad2} title="Entertainment" subtitle="Game releases, patch notes, franchise news, and films."/>
          <ReadingFilter/><EntertainmentDigest articles={feed.filter(a=>a.category==='Entertainment'&&reading.visible(a))} isSaved={item=>saved.some(a=>sameStory(a,item)||sameDeskURL(a.url,item.url))} onSave={toggleSaved}
            renderFilm={item=><NewsCard key={item.url} item={item} saved={saved.some(a=>sameStory(a,item)||sameDeskURL(a.url,item.url))} onSave={toggleSaved}/>}/>
        </>}

        {/* SHARED NEWS FILTERS */}

        {newsTabs.includes(tab) && (
          <><ReadingFilter/>
            <div className="feed-controls">
              <div className="search-field">
                <Search size={16} />

                <input
                  placeholder="Search articles..."
                  aria-label="Search articles"
                  value={query}
                  onChange={e => {
                    setQuery(e.target.value);
                    setVisibleCount(10);
                  }}
                />
              </div>

              <select
                value={priorityFilter}
                onChange={e => {
                  setPriorityFilter(e.target.value);
                  setVisibleCount(10);
                }}
                aria-label="Filter by priority"
              >
                <option value="all">
                  All priorities
                </option>

                {Object.entries(PRIORITIES)
                  .map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.label}
                    </option>
                  ))}
              </select>
            </div>

            <div className="priority-legend">
              {Object.keys(PRIORITIES).map(key => (
                <Priority key={key} type={key} />
              ))}
            </div>

            <p className="muted">
              Showing {visibleNews.length} of {filtered.length} stories
            </p>

            {visibleNews.length === 0 ? (
              <div className="empty-state">
                {feedStatus === 'loading'
                  ? 'Loading feed...'
                  : feedStatus === 'unavailable'
                    ? 'Feed data is currently unavailable. Check the collection workflow.'
                    : (reading.enabled&&!reading.showHandled?'No new unread stories match the current selection.':'No articles match the current selection.')}
              </div>
            ) : (
              <div className="news-grid">
                {visibleNews.map(item => (
                  <NewsCard
                    key={item.url}
                    item={item}
                    saved={saved.some(
                      savedItem => (sameStory(savedItem, item)||sameDeskURL(savedItem.url,item.url))
                    )}
                    onSave={toggleSaved}
                  />
                ))}
              </div>
            )}

            {visibleCount < filtered.length && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  margin: '24px 0'
                }}
              >
                <button
                  className="small-button"
                  onClick={() =>
                    setVisibleCount(count => count + 10)
                  }
                >
                  Load more stories
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </>
        )}

        {/* RESEARCH AND LEARNING */}

        

        {tab === 'Learning' && (
          <div className="study-room"><LearningStyles/><LearningSection papers={papers} saved={saved} onSave={toggleSaved}/></div>
        )}

        {tab === 'Daily Games' && <DailyGamesSection openWhiteboard={()=>navigate('Whiteboard')} openPiano={()=>navigate('Piano')}/>}

        {/* PERSONAL DESK */}

        {tab === 'My Desk' && (getAccountSnapshot().user ? <DeskOrganizer key={getAccountSnapshot().user.id} storageKey="ti-desk-layout-v1" sections={[{id:"career",title:"Saved jobs & applications",keywords:"career application",searchText:Object.values(savedJobs||{}).map(a=>a?.title||'').join(' '),content:<SavedJobs saved={savedJobs} toggle={toggleJob} onUpdate={updateSavedApplication} openCareer={()=>navigate('Career')} addLink={<ManualDeskLink onAdd={addDeskLink} onRefresh={refreshDeskTitles} savedBookmarks={saved} articles={feed} careerUrl={import.meta.env.BASE_URL+'data/careers.json'} topics={['Recipes',...TABS.map(t=>t.name).filter(t=>!['Feed','Career','My Desk','Technical Overview'].includes(t))]} accent="#e9a8b8"/>}/>},{id:"reading",title:"Saved reading & bookmarks",keywords:"articles links personal",searchText:Object.values(saved||{}).filter(a=>!readOpenLibrary()||a.category!=='Book & Textbook Resources').map(a=>a?.title||'').join(' '),content:<MyDesk
            saved={readOpenLibrary()?saved.filter(a=>a.category!=='Book & Textbook Resources'):saved}
            onSave={toggleSaved}
            onRename={renameDeskLink}
                      />},...(!getAccountSnapshot().diningOnly&&accountStorage.getItem(PAST_ACCOUNTS_KEY)?[{id:"past-accounts",title:"Past Accounts",keywords:"archive history reddit wiki posts comments blogs old accounts",content:<PastAccounts/>}]:[]),{id:"journal",title:"Journal",keywords:"diary wellbeing",content:<DiaryDesk openWellbeing={()=>navigate('Wellbeing')}/>},{id:"dining",title:"Shared restaurants",keywords:"restaurant dining wishlist",content:<SavedDining wishlist={diningWishlist} openDining={()=>navigate('Restaurants of the Week')}/>},{id:"verses",title:"Saved Bible verses",keywords:"scripture church",content:<SavedVerses saved={savedVerses} toggle={toggleVerse} onNote={updateVerseNote} openFeed={()=>navigate('Feed')}/>},{id:"art",title:"Curated art",keywords:"gallery wallpaper",content:<CuratedArt saved={curated} toggle={toggleArt} setWallpaper={chooseSavedArt} wallpaperKey={wallpaper.current.key} openGallery={()=>navigate('Art Gallery')}/>}]}><DeskSync/></DeskOrganizer>:<DeskSync/>)}

      </div>

      {/* FOOTER */}

      <footer>
        <div className="footer-title">

          {displayTitle(config.title)}
        </div>

        <p>
          {config.author} · Independent personal project
        </p>

        <div className="social-links">
          {Object.entries(config.links)
            .filter(([, url]) => url)
            .map(([name, url]) => (
              <External key={name} href={url} title={name==='Goodreads'?'My Goodreads profile':name==='Queue' ? 'My movie and TV show reviews, ratings, and watchlist.' : undefined}>
                {name==="Goodreads"?<BookOpen size={14} aria-hidden="true"/>:<QuickLinkIcon name={name}/>}{name}
              </External>
            ))}
        </div>

        <p className="muted">
          News and research belong to their original publishers.
          Priority labels are editorial indicators, not official
          threat or aviation severity assessments.
        </p>

        <p className="muted">
          Financial content is educational.
          External market data may be delayed.
        </p>

        <p className="muted">
          Originally inspired by{' '}
          <External href="https://newspaper.karenx.com/">
            The Morning Newspaper
          </External>
          {' '}by Karen X. Cheng.
        </p>
      <p className="muted"><a href={import.meta.env.BASE_URL+"privacy.html"}>Security &amp; Privacy</a></p><AnalyticsPrivacy/></footer>

    </main>
  );
}

const defaultTiEffects=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?[]:['Shooting stars'];
const tiEffectOptions=['Twinkling stars','Shooting stars','Snowfall'];
function initialTiEffects(){try{const v=localStorage.getItem('ti-visual-atmosphere');if(v!==null){const p=JSON.parse(v);if(Array.isArray(p))return p.includes('Snowfall')?['Snowfall']:p.filter(x=>tiEffectOptions.includes(x))}if(localStorage.getItem('ti-visual-meteors')==='off')return []}catch{}return defaultTiEffects()}
function ShootingStars({active,setActive,wallpaper,savedArt,mrtAllowed}){
 const options=tiEffectOptions;
 function toggleEffect(name,enabled){const next=enabled?(name==='Snowfall'?['Snowfall']:[...active.filter(x=>x!==name&&x!=='Snowfall'),name]):active.filter(x=>x!==name);change(next)}function change(next){setActive(next);try{localStorage.setItem('ti-visual-atmosphere',JSON.stringify(next))}catch{}}return <><div className="ti-masthead-options"><details className="ti-atmosphere" name="ti-header-options"><summary><AppearanceIcon size={15} aria-hidden="true"/>Appearance</summary><div className="ti-atmosphere-options">{options.map(name=><label key={name}><input type="checkbox" checked={active.includes(name)} onChange={e=>toggleEffect(name,e.target.checked)}/>{name}</label>)}<DesktopScale/><LearningSectionsPreference/><WallpaperChooser wallpaper={wallpaper} saved={savedArt}/><button onClick={()=>{wallpaper.restore();change(defaultTiEffects())}}>Restore defaults</button><button onClick={()=>{change([]);wallpaper.choose('Original')}}>Turn all off</button></div></details><details className="ti-nav-preference-menu" name="ti-header-options"><summary>Customize tabs</summary><div className="ti-atmosphere-options"><NavigationPreferences tabs={[...TABS,...privateLibraryTabs(),...(mrtAllowed?[{name:"MRT-C",icon:Shield}]:[]),...(accountStorage.getItem("ti-pet-howie")?[{name:"Pets",icon:BookOpen}]:[])]}/></div></details></div>{active.includes('Snowfall')&&<Snowfall/>}{active.includes('Twinkling stars')&&<div className="ti-starfield" aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{left:((i*37+13)%97)+'%',top:((i*23+7)%96)+'%','--size':(i%5===0?3:1.5)+'px','--period':(4+i%7*1.3)+'s','--delay':(-i*1.71)+'s'}}/>)}</div>}{active.includes('Shooting stars')&&<div className="meteor-field" style={{clipPath:"inset(0 0 79% 0)"}} aria-hidden="true">{[0,1,2,3,4,5].map(i=><span key={i} className="meteor" style={{'--x':[12,44,68,8,53,29][i]+'vw','--y':[12,36,62,54,8,78][i]+'vh','--period':'60s','--delay':(-58+i*10)+'s'}}/>)}</div>}<WallpaperLayer wallpaper={wallpaper}/><style>{`:is(.ti-atmosphere,.ti-nav-preference-menu){position:relative;margin:0;padding:0;border:0;background:transparent;font-size:12px}:is(.ti-atmosphere,.ti-nav-preference-menu) summary{display:flex;align-items:center;gap:6px;cursor:pointer;color:#e8bd85;list-style:none;padding:5px 8px;border:1px solid #d9899955;border-radius:14px}:is(.ti-atmosphere,.ti-nav-preference-menu) summary::-webkit-details-marker{display:none}:is(.ti-atmosphere,.ti-nav-preference-menu) summary:after{content:'⌄'}:is(.ti-atmosphere,.ti-nav-preference-menu) summary small{font-size:10px;opacity:.75}.ti-atmosphere-options{position:absolute;right:0;top:calc(100% + 5px);z-index:100;width:min(290px,calc(100vw - 30px));max-height:min(72vh,560px);overflow:auto;background:#19151e;border:1px solid #d9899955;border-radius:10px;padding:8px;box-shadow:0 8px 24px #0006}.ti-atmosphere-options label{display:flex;align-items:center;gap:8px;padding:6px 3px;white-space:normal;cursor:pointer}.ti-atmosphere-options input{accent-color:#d98999}.ti-atmosphere-options button{width:100%;font-size:11px;padding:4px 6px;background:transparent}.ti-starfield,.meteor-field{position:fixed;inset:0;pointer-events:none;overflow:hidden;contain:strict;z-index:5}.ti-starfield i{position:absolute;width:var(--size);height:var(--size);border-radius:50%;background:#f3c58e;box-shadow:0 0 5px #d9899977;animation:ti-twinkle var(--period) ease-in-out var(--delay) infinite}.ti-starfield i:nth-child(3n){background:#d98999}@keyframes ti-twinkle{0%,100%{opacity:.06}45%{opacity:.42}70%{opacity:.12}}.meteor{position:absolute;left:var(--x);top:var(--y);width:38px;height:1px;border-radius:100%;background:linear-gradient(90deg,transparent,#d48b5355,#ffe0a1);opacity:0;animation:ti-meteor var(--period) linear var(--delay) infinite}.meteor:after{content:'';position:absolute;right:0;top:-1px;width:3px;height:3px;border-radius:50%;background:#ffe4b0;box-shadow:0 0 6px #edac65}@keyframes ti-meteor{0%,94%{opacity:0;transform:translate3d(-80px,-40px,0) rotate(28deg)}95%{opacity:.65}97%{opacity:.85}99%,100%{opacity:0;transform:translate3d(240px,130px,0) rotate(28deg)}}@media(max-width:760px){.ti-starfield i:nth-child(n+12){display:none}.meteor:nth-child(n+4){display:none}}@media(prefers-reduced-motion:reduce){.ti-starfield,.meteor-field{display:none}}`}</style></>
}
function MastheadAccount(){const auth=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot);const email=auth.user?.email||'';return <div className="masthead-account" style={{flexWrap:'wrap',maxWidth:'100%'}}>{email?<><span className="masthead-email" style={{overflowWrap:'anywhere',minWidth:0}}><small>Signed in as</small>{email}</span><button type="button" onClick={()=>void signOut()}>Sign out</button></>:<><GoogleButton label="Sign in with Google" onClick={()=>signIn()}/>{auth.canSignOut&&<button type="button" onClick={()=>void signOut()}>Sign out</button>}</>}{email&&!auth.diningOnly&&<Devices key={auth.user.id}/>}{auth.message&&!auth.signInHref&&<small role="status" style={{flexBasis:'100%',overflowWrap:'anywhere',lineHeight:1.4}}>{auth.message}</small>}</div>}
function AccountPrompt(){
 const ref=React.useRef(null),previous=React.useRef(null);
 React.useEffect(()=>{const show=()=>{previous.current=document.activeElement;if(ref.current&&!ref.current.open)ref.current.showModal()};window.addEventListener('ti-account-request',show);return()=>window.removeEventListener('ti-account-request',show)},[]);
 const close=()=>ref.current?.close();
 return <dialog ref={ref} className="gift-signin-dialog" aria-labelledby="gift-signin-title" onClick={e=>{if(e.target===ref.current)close()}} onClose={()=>previous.current?.focus?.()}><div className="gift-signin-inner"><div className="gift-signin-heading"><h2 id="gift-signin-title">Save to My Desk</h2><button type="button" aria-label="Close sign-in window" onClick={close}>×</button></div><p>Sign in to keep your saved items private. You’ll return to this section to select the save button again.</p><GoogleButton onClick={()=>signIn(false,{returnToTab:true})}/><p className="desk-login-note">You can keep reading without signing in. Authentication security logs record sign-ins and available network metadata, not your reading or desk activity.</p><button type="button" className="gift-not-now" onClick={close}>Not now</button></div></dialog>;
}
class StartupBoundary extends React.Component{constructor(p){super(p);this.state={failed:false}}static getDerivedStateFromError(error){return {failed:true,releaseError:isReleaseAssetError(error)}}render(){if(this.state.releaseError)return <ReleaseRecovery/>;return this.state.failed?<main style={{padding:24}}><h2>Unable to display this page</h2><p>Your account data has not been deleted. Return to the briefing and try My Desk again.</p><p><button type="button" onClick={()=>{void signOut();location.replace(location.pathname)}}>Sign out and return to briefing</button></p><a href={location.pathname}>Return to briefing</a></main>:this.props.children}}
function AccountRoot(){const auth=React.useSyncExternalStore(subscribeAccount,getAccountSnapshot);React.useLayoutEffect(()=>{if(auth.user?.id)return settleAccountLanding()},[auth.user?.id]);return <StartupBoundary key={auth.user?.id||'guest'}><LearningSectionsProvider><ReadingProgressProvider><CompanyPreferencesProvider><App/></CompanyPreferencesProvider></ReadingProgressProvider></LearningSectionsProvider><AccountPrompt/></StartupBoundary>}
if(returningFromOAuth&&'scrollRestoration' in history)history.scrollRestoration='manual';
initializeDesktopScale();
installMilitaryClockHints();
const root=createRoot(document.getElementById('root'));root.render(<p role="status" style={{padding:24}}>Loading newspaper and account data…</p>);initializeAccount().finally(()=>root.render(<AccountRoot/>));
