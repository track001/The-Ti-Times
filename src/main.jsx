
import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Moon, Satellite, Orbit, Cpu, Shield,
  Mountain, Gamepad2, BookOpen, Newspaper,
  Star, CalendarDays, Radio, Search,
  ChevronRight, ExternalLink, Terminal,
  Brain, TrendingUp
} from 'lucide-react';

import './style.css';
import Finance from './Finance.jsx';

import {
  RenewalBanner,
  FeedFreshness,
  StorySources,
  ReadingBackup,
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
    Spotify: 'https://open.spotify.com/user/tianas.17'
  }
};

const TABS = [
  { name: 'Feed', icon: Newspaper },
  { name: 'Cyber & Tech', icon: Cpu },
  { name: 'DoD · Space & Cyber', icon: Shield },
  { name: 'Space & Aviation', icon: Satellite },
  { name: 'Climbing', icon: Mountain },
  { name: 'Learning', icon: BookOpen },
  { name: 'Finance', icon: TrendingUp },
  { name: 'Gaming', icon: Gamepad2 },
  { name: 'My Desk', icon: Terminal }
];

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
    description: 'Denver, Boulder and Front Range events.',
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

const GAMING_SOURCES = [
  {
    name: 'GTA VI',
    url: 'https://www.rockstargames.com/VI'
  },
  {
    name: 'Fortnite',
    url: 'https://www.fortnite.com/news'
  },
  {
    name: 'Roblox',
    url: 'https://corp.roblox.com/newsroom'
  },
  {
    name: 'Steam',
    url: 'https://store.steampowered.com/charts/'
  },
  {
    name: 'PlayStation',
    url: 'https://blog.playstation.com/'
  },
  {
    name: 'Xbox',
    url: 'https://news.xbox.com/'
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
    technique: 'Kerberoasting — T1558.003',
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
    technique: 'Subvert Trust Controls — T1553',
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
      'Encrypted traffic can still reveal timing, volume and destination metadata.',
      'A baseline helps distinguish normal behavior from anomalies.'
    ],
    application:
      'Correlate network observations with endpoint logs, DNS activity, authentication events and known business processes before drawing conclusions.',
    technique: 'Application Layer Protocol — T1071',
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
      'Prioritize remediation using exploitation evidence, affected assets, network exposure, compensating controls and business impact.',
    technique: 'Exploit Public-Facing Application — T1190',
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
    technique: 'Command and Scripting Interpreter — T1059',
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
      'When documenting a security finding, connect the technical weakness to affected assets, operational consequences and practical mitigation options.',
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
      'Zero trust removes implicit trust based solely on network location or asset ownership. Access decisions are evaluated using identity, device and contextual information.',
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
      'Zero trust requires explicit authorization based on relevant identity, device and contextual information rather than implicit network trust.'
  }
];

// ============================================================
// LOCAL STORAGE AND DATE UTILITIES
// ============================================================

function loadLocal(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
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
    timeZone: 'America/Denver'
  });
}

// ============================================================
// SHARED COMPONENTS
// ============================================================

function External({ href, children }) {
  if (!href) {
    return <span className="muted">{children}</span>;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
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

function OrbitalGraphic() {
  return (
    <svg
      className="orbital-graphic"
      viewBox="0 0 280 220"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="moonGradient">
          <stop offset="0%" stopColor="#d56b78" />
          <stop offset="65%" stopColor="#9d344a" />
          <stop offset="100%" stopColor="#421b29" />
        </radialGradient>

        <clipPath id="moonClip">
          <circle cx="140" cy="110" r="57" />
        </clipPath>
      </defs>

      <circle
        cx="140"
        cy="110"
        r="87"
        fill="none"
        stroke="#442530"
        strokeDasharray="2 7"
      />

      <circle
        cx="140"
        cy="110"
        r="57"
        fill="url(#moonGradient)"
      />

      <g clipPath="url(#moonClip)">
        <circle
          cx="117" cy="83" r="14"
          fill="#743044" opacity=".4"
        />

        <circle
          cx="155" cy="140" r="19"
          fill="#743044" opacity=".5"
        />

        <circle
          cx="168" cy="90" r="9"
          fill="#743044" opacity=".5"
        />

        <circle
          cx="176" cy="88" r="60"
          fill="#0c0b10" opacity=".93"
        />
      </g>

      <ellipse
        cx="140"
        cy="110"
        rx="118"
        ry="40"
        transform="rotate(-32 140 110)"
        fill="none"
        stroke="#a65365"
        strokeWidth=".8"
      />

      <g className="orbit-satellite">
        <rect
          x="219" y="49"
          width="12" height="8"
          rx="1" fill="#c4b7c3"
        />

        <rect
          x="202" y="47"
          width="15" height="12"
          fill="#773448"
        />

        <rect
          x="233" y="47"
          width="15" height="12"
          fill="#773448"
        />

        <path
          d="M217 53H233"
          stroke="#c4b7c3"
        />
      </g>

      <circle cx="34" cy="35" r="1.5" fill="#e4d8e3" />
      <circle cx="243" cy="172" r="1.3" fill="#e4d8e3" />
      <circle cx="60" cy="181" r="1" fill="#e4d8e3" />
      <circle cx="201" cy="17" r="1" fill="#e4d8e3" />
      <circle cx="255" cy="95" r="1" fill="#e4d8e3" />

      <path
        d="M30 100h10m-5-5v10"
        stroke="#a65365"
      />

      <text
        x="140"
        y="211"
        textAnchor="middle"
        fill="#896774"
        fontSize="8"
        letterSpacing="3"
      >
        PERSONAL NEWSFEED
      </text>
    </svg>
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
            <p>{source.description}</p>
          )}
        </div>
      ))}
    </div>
  );
}

// ============================================================
// NEWS CARDS AND GROUPED SOURCES
// ============================================================

function NewsCard({ item, saved, onSave }) {
  const color =
    PRIORITIES[item.priority]?.color ||
    PRIORITIES.informational.color;

  return (
    <article
      className="news-card"
      style={{ '--priority-color': color }}
    >
      <div className="card-top">
        <Priority type={item.priority} />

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

      <div className="eyebrow">
        {item.category}
      </div>

      <h3>{item.title}</h3>

      {item.summary && <p>{item.summary}</p>}

      <div className="article-meta">
        <span>{item.source}</span>
        <span>{dateLabel(item.published)}</span>
      </div>

      <External href={item.url}>
        Read original article
      </External>

      <StorySources item={item} />
    </article>
  );
}

// ============================================================
// CLIMBING COMPETITIONS
// ============================================================

function CompetitionCard({ event }) {
  return (
    <article className="panel competition-card">
      <div className="card-top">
        <Priority type="timeSensitive" />

        <span className="eyebrow">
          {event.status || 'Status unverified'}
        </span>
      </div>

      <h3>{event.name}</h3>

      <p>{event.venue || 'Venue unverified'}</p>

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
    </article>
  );
}

// ============================================================
// RESEARCH
// ============================================================

function ResearchSection({ papers }) {
  return (
    <section>
      <SectionTitle
        icon={Brain}
        title="Research selections"
        subtitle="Five relevant papers, selected by topic and recency."
      />

      {papers.length === 0 ? (
        <div className="empty-state">
          Research selections will appear after the first
          successful research collection.
        </div>
      ) : (
        <div className="research-list">
          {papers.slice(0, 5).map((paper, index) => (
            <article
              className="panel"
              key={paper.url}
            >
              <div className="card-top">
                <Priority type="learning" />

                <span className="eyebrow">
                  0{index + 1} / 05
                </span>
              </div>

              <h3>{paper.title}</h3>

              <div className="article-meta">
                <span>{paper.source || 'arXiv'}</span>
                <span>{dateLabel(paper.published)}</span>
              </div>

              <strong>TL;DR · Author abstract highlights</strong>
              {paper.summary && <p>{paper.summary}</p>}
              <ul className="research-bullets">
                {(paper.bullets || []).map((bullet, i) => (
                  <li key={i}>{bullet}</li>
                ))}
              </ul>

              <p className="muted">Why it matters: {paper.whyItMatters || 'Review the reported result above in the context of the stated problem; broader practical impact has not been independently assessed.'}</p>
              <External href={paper.url}>
                Read paper
              </External>
            </article>
          ))}
        </div>
      )}

      <p className="muted">
        Research notes are extracted from author abstracts.
        Preprints may not have completed peer review.
      </p>
    </section>
  );
}

// ============================================================
// LEARNING AND SECURITY+ REVIEW
// ============================================================

function LearningSection({ papers }) {
  const dayIndex = Math.floor(
    Date.now() / 86400000
  ) % LESSONS.length;

  const [lessonIndex, setLessonIndex] =
    useState(dayIndex);

  const [answer, setAnswer] = useState(null);

  const [progress, setProgress] = useState(() =>
    loadLocal('ti-learning-progress', {})
  );

  const [played, setPlayed] = useState(() =>
    loadLocal('ti-puzzle-progress', {})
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

    setAnswer(null);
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

  function togglePlayed(name) {
    const key = today + ':' + name;

    const next = {
      ...played,
      [key]: !played[key]
    };

    setPlayed(next);

    saveLocal(
      'ti-puzzle-progress',
      next
    );
  }

  return (
    <>
      <SectionTitle
        icon={Brain}
        title="Daily learning"
        subtitle="Puzzles, practical InfoSec and certification review."
      />

      <div className="puzzle-grid">
        {GAMES.map(game => (
          <article
            className="panel puzzle-card"
            style={{'--game-accent':({Queens:'#bba1dd',Wordle:'#6aaa64',Travle:'#63a98b',Krillion:'#e8bc69'})[game.name],borderColor:({Queens:'#bba1dd88',Wordle:'#6aaa6488',Travle:'#63a98b88',Krillion:'#e8bc6988'})[game.name],backgroundImage:'linear-gradient(135deg,color-mix(in srgb,var(--game-accent) 12%,transparent),transparent 75%)'}}
            key={game.name}
          >
            <div style={{display:'flex',alignItems:'center',gap:12}}>
              <div className="puzzle-symbol" style={{position:'relative',display:'grid',placeItems:'center',width:56,height:56,flexShrink:0,borderRadius:12,background:'color-mix(in srgb,var(--game-accent) 18%,transparent)',color:'var(--game-accent)'}}>
                <span aria-hidden="true">{game.symbol}</span>
                <img src={'https://www.google.com/s2/favicons?domain_url='+encodeURIComponent(game.url)+'&sz=128'} alt="" loading="lazy" onError={e=>{e.currentTarget.style.display='none'}} style={{position:'absolute',width:42,height:42,objectFit:'contain',borderRadius:8,background:'#fff'}}/>
              </div>
              <div><h3 style={{color:'var(--game-accent)',margin:'0 0 4px'}}>{game.name}</h3><small>{game.source}</small></div>
            </div>
            <p>{game.description}</p>

            <External href={game.url}>
              Play
            </External>

            <button
              className="small-button"
              onClick={() => togglePlayed(game.name)}
            >
              {played[today + ':' + game.name]
                ? '✓ Completed'
                : 'Mark complete'}
            </button>
          </article>
        ))}
      </div>

      <SectionTitle
        icon={Shield}
        title="InfoSec lab"
        subtitle="Security+ review with practical engineering context."
      />

      <div className="panel learning-panel">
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

        <h2>{lesson.title}</h2>
        <strong>Concept summary</strong><p>{lesson.concept}</p>
        <strong>TL;DR · Key takeaways</strong>

        <ul className="research-bullets">
          {lesson.bullets.map(bullet => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>

        <div className="technical-note">
          <Terminal size={17} />

          <div>
            <strong>Why it matters · Security+ and engineering</strong><p>{LESSON_WHY[lesson.id]}</p><strong>Practical application</strong>
            <p>{lesson.application}</p>
          </div>
        </div>

        <External href={lesson.techniqueUrl}>
          {lesson.technique}
        </External>

        <div className="quiz">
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
            <div className="feedback">
              <strong>
                {answer === lesson.correct
                  ? 'Correct'
                  : 'Review this concept'}
              </strong>

              <p>
                Answer: {lesson.options[lesson.correct]}
              </p>

              <p>{lesson.explanation}</p>
            </div>
          )}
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

      <ResearchSection papers={papers} />
    </>
  );
}

// ============================================================
// PERSONAL DESK
// ============================================================

function MyDesk({ saved, onSave, onRestore }) {
  const [tasks, setTasks] = useState(() =>
    loadLocal('ti-tasks', [])
  );

  const [notes, setNotes] = useState(() =>
    loadLocal('ti-notes', '')
  );

  const [task, setTask] = useState('');

  function updateTasks(next) {
    setTasks(next);
    saveLocal('ti-tasks', next);
  }

  function addTask(event) {
    event.preventDefault();

    if (!task.trim()) return;

    updateTasks([
      ...tasks,
      {
        id: Date.now(),
        text: task.trim(),
        done: false
      }
    ]);

    setTask('');
  }

  return (
    <>
      <SectionTitle
        icon={Terminal}
        title="My desk"
        subtitle="Tasks, notes and saved reading."
      />

      <div className="desk-grid">
        <article className="panel">
          <h3>Tasks</h3>

          <form onSubmit={addTask}>
            <input
              value={task}
              onChange={e => setTask(e.target.value)}
              placeholder="Add a task..."
              aria-label="New task"
            />

            <button type="submit">
              Add
            </button>
          </form>

          {tasks.map(item => (
            <div className="task" key={item.id}>
              <label>
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() =>
                    updateTasks(tasks.map(t =>
                      t.id === item.id
                        ? { ...t, done: !t.done }
                        : t
                    ))
                  }
                />

                <span className={item.done ? 'done' : ''}>
                  {item.text}
                </span>
              </label>

              <button
                aria-label={'Delete ' + item.text}
                onClick={() =>
                  updateTasks(tasks.filter(t =>
                    t.id !== item.id
                  ))
                }
              >
                ×
              </button>
            </div>
          ))}

          <div className="article-meta">
            {tasks.filter(t => t.done).length}
            {' / '}{tasks.length} completed
          </div>
        </article>

        <article className="panel">
          <h3>Notes</h3>

          <textarea
            value={notes}
            placeholder="Things to look into..."
            aria-label="Personal notes"
            onChange={e => {
              setNotes(e.target.value);
              saveLocal('ti-notes', e.target.value);
            }}
          />

          <p className="muted">
            Saved locally in this browser.
          </p>
        </article>
      </div>

      <article className="panel">
        <h3>Google workspace</h3>

        <SourceLinks sources={[
          {
            name: 'Google Calendar',
            url: 'https://calendar.google.com/'
          },
          {
            name: 'Google Tasks',
            url: 'https://tasks.google.com/'
          }
        ]} />

        <p className="muted">
          Direct account synchronization is not yet configured.
        </p>
      </article>

      <SectionTitle
        icon={Star}
        title="Saved reading"
        subtitle={`${saved.length} saved articles`}
      />

      <ReadingBackup
        saved={saved}
        onRestore={onRestore}
      />

      {saved.length === 0 ? (
        <div className="empty-state">
          Star an article to keep it here for later.
          Saved articles remain available after feed updates.
        </div>
      ) : (
        <div className="news-grid">
          {saved.map(item => (
            <NewsCard
              key={item.url}
              item={item}
              saved={true}
              onSave={onSave}
            />
          ))}
        </div>
      )}
    </>
  );
}

// ============================================================
// MAIN APPLICATION
// ============================================================

function App() {
  const [config, setConfig] =
    useState(DEFAULT_CONFIG);

  const [tab, setTab] = useState('Feed');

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
    useState(40);

  const [saved, setSaved] = useState(() => {
    const stored = loadLocal('ti-saved-articles', []);
    return Array.isArray(stored) ? stored : [];
  });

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

              setFeed(
                Array.isArray(data.items)
                  ? data.items
                  : []
              );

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

  function toggleSaved(item) {
    setSaved(previous => {
      const exists = previous.some(
        savedItem => sameStory(savedItem, item)
      );

      return exists
        ? previous.filter(
            savedItem => !sameStory(savedItem, item)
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
    setTab(name);
    setQuery('');
    setPriorityFilter('all');
    setVisibleCount(40);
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

  const filtered = feed
    .filter(item =>
      tab === 'Feed' || item.category === tab
    )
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
      (order[a.priority] ?? 3) -
      (order[b.priority] ?? 3) ||
      (Date.parse(b.published) || 0) -
      (Date.parse(a.published) || 0)
    );

  const newsTabs = [
    'Feed',
    'Cyber & Tech',
    'DoD · Space & Cyber',
    'Space & Aviation',
    'Climbing',
    'Gaming',
    'Finance'
  ];

  const visibleNews = filtered.slice(
    0,
    visibleCount
  );

  const dashboard = [
    { title: 'DoD · Space & Cyber', subtitle: 'Space Force, defense cyber and mission assurance', icon: Shield, target: 'DoD · Space & Cyber' },
    {
      title: 'Cyber & technology',
      subtitle: 'Security incidents, research and hardware',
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
      subtitle: 'Colorado Front Range events',
      icon: Mountain,
      target: 'Climbing'
    },
    {
      title: 'Daily learning',
      subtitle: 'InfoSec lessons, quizzes and puzzles',
      icon: Brain,
      target: 'Learning'
    },
    {
      title: 'Financial literacy',
      subtitle: 'Personal finance, markets and investing',
      icon: TrendingUp,
      target: 'Finance'
    },
    {
      title: 'Gaming',
      subtitle: 'Releases, updates and industry news',
      icon: Gamepad2,
      target: 'Gaming'
    }
  ];

  return (
    <main className="app">

      {/* MASTHEAD */}

      <header className="hero">
        <div className="hero-content">
          <div className="eyebrow masthead-label">
            <Moon size={14} />
            PERSONAL PROJECT / EST. 2026
          </div>

          <h1>{config.title}</h1>

          <p className="intro">
            {config.description}
          </p>

          <div className="social-links">
            {Object.entries(config.links)
              .filter(([, url]) => url)
              .map(([name, url]) => (
                <External key={name} href={url}>
                  {name}
                </External>
              ))}
          </div>

          <div className="author">
            by {config.author}
          </div>
        </div>

        <OrbitalGraphic />
      </header>

      {/* SECURITY+ RENEWAL */}

      <RenewalBanner config={config} />

      {/* STATUS AND COLLECTION TIMESTAMPS */}

      <div className="status-bar">
        <span>
          <CalendarDays size={14} />
          {date}
        </span>

        <span>
          <Radio size={14} />
          {feed.length} stories
        </span>

        <span>
          <Star size={14} />
          {saved.length} saved
        </span>
      </div>

      <FeedFreshness
        updated={updated}
        feed={feed}
      />

      {/* NAVIGATION */}

      <nav className="navigation">
        {TABS.map(({ name, icon: Icon }) => (
          <button
            key={name}
            className={tab === name ? 'active' : ''}
            aria-pressed={tab === name}
            onClick={() => navigate(name)}
          >
            <Icon size={16} />
            {name}
          </button>
        ))}
      </nav>

      <div className="page-content">

        {/* MAIN FEED */}

        {tab === 'Feed' && (
          <>
            <div className="dashboard-grid">
              {dashboard.map(item => (
                <button
                  className="dashboard-card"
                  key={item.title}
                  onClick={() => navigate(item.target)}
                >
                  <item.icon size={23} />

                  <strong>{item.title}</strong>
                  <span>{item.subtitle}</span>

                  <ChevronRight size={15} />
                </button>
              ))}
            </div>

            <SectionTitle
              icon={Radio}
              title="Latest & ongoing"
              subtitle={`Recent articles and developments from the past ${config.newsWindowDays || 30} days.`}
            />
          </>
        )}

        {/* CYBERSECURITY AND TECHNOLOGY */}

        {tab === 'Cyber & Tech' && (
          <>
            <SectionTitle
              icon={Shield}
              title="Cybersecurity & technology"
              subtitle="Security advisories, incidents, computing and engineering."
            />

            <article className="panel">
              <h3>Company & organization watch</h3>

              <SourceLinks sources={WATCHLIST} />
            </article>
          </>
        )}

        {tab === 'DoD · Space & Cyber' && (
          <>
            <SectionTitle icon={Shield} title="DoD · Space & Cyber" subtitle="Public defense news, space mission assurance and defensive cybersecurity." />
            <article className="panel">
              <div className="eyebrow">PUBLIC SOURCES / PROFESSIONAL READING</div>
              <h3>Mission assurance watch</h3><p>Rolling 365-day awareness window. Older strategic documents remain relevant; publication age alone does not establish urgency.</p><h3>Standing situational awareness briefs</h3>{[{"title":"FY2027 USSPACECOM posture statement","date":"2026 · Congressional testimony","url":"https://www.spacecom.mil/Portals/57/2026%20CDRUSSPACECOM%20Posture%20Statement%20-%20Final.pdf","summary":"The command identifies cyber defense, resilient command and control, and allied integration among its priorities.","why":"Provides strategic context for translating cybersecurity findings into mission risk and commander-level recommendations."},{"title":"Space Force Objective Force 2040","date":"2026 · Strategic planning document","url":"https://www.spaceforce.mil/Portals/2/Documents/SAF_2026/OFD_2040_Baseline_Final_v2.3A.pdf#page=74","summary":"The service distinguishes network operations from defensive cyber operations and emphasizes resilience and zero trust throughout system development.","why":"Connects security engineering, sustainment and defensive assessments to long-term mission assurance."},{"title":"SSC forms defensive cyber squadrons","date":"March 23, 2026 · SSC Public Affairs","url":"https://www.ssc.spaceforce.mil/Newsroom/Article-Display/Article/4440303/ussf-space-systems-command-announces-formation-of-defensive-cyber-squadrons","summary":"Space Systems Command announced two defensive cyber squadrons supporting launch operations.","why":"Illustrates how defensive cyber capabilities are integrated into space mission execution."}].map(b=><article className="panel" key={b.url}><div className="eyebrow">ENDURING CONTEXT · {b.date}</div><h3>{b.title}</h3><p><strong>BLUF:</strong> {b.summary}</p><p><strong>Professional relevance:</strong> {b.why}</p><External href={b.url}>Original public source</External></article>)}
              <p>Peterson SFB, Space Force and combatant command developments; defensive cyber, risk management, security engineering and public acquisition announcements.</p>
              <SourceLinks sources={[
                {name:'Peterson & Schriever SFB',url:'https://www.petersonschriever.spaceforce.mil/',description:'Installation and Space Base Delta news.'},
                {name:'Combat Forces Command (CFC)',url:'https://www.ussf-cfc.spaceforce.mil/',description:'Official service command news and fact sheets.'},
                {name:'U.S. Space Command',url:'https://www.spacecom.mil/',description:'Public command announcements.'},
                {name:'U.S. Space Force',url:'https://www.spaceforce.mil/News/',description:'Service news and organizational developments.'},
                {name:'U.S. Cyber Command',url:'https://www.cybercom.mil/',description:'Public defensive cyber developments.'},
                {name:'DISA',url:'https://www.disa.mil/',description:'Defense IT and cybersecurity policy.'},
                {name:'DoD Cyber Exchange',url:'https://public.cyber.mil/',description:'Public STIGs, RMF and security guidance.'},
                {name:'CISA KEV',url:'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',description:'Known exploited vulnerabilities for defensive prioritization.'},
                {name:'Defense contract announcements',url:'https://www.defense.gov/News/Contracts/',description:'Publicly announced awards and acquisitions.'},
                {name:'SAM.gov',url:'https://sam.gov/',description:'Public federal contracting opportunities.'}
              ]}/>
              <p className="muted">Public-source awareness only. Not an official operational briefing or contract status tracker. No internal mission, personnel or contract information is collected.</p>
            </article>
          </>
        )}

        {/* SPACE AND AVIATION */}

        {tab === 'Space & Aviation' && (
          <>
            <SectionTitle
              icon={Satellite}
              title="Space & aviation"
              subtitle="Space systems, aerospace and public aviation updates."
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
            <SectionTitle
              icon={Mountain}
              title="Front Range competitions"
              subtitle="Open and community climbing competitions in Colorado."
            />

            {events.length > 0 ? (
              <div className="news-grid">
                {events.map((event, index) => (
                  <CompetitionCard
                    key={event.registration || index}
                    event={event}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                No verified competition listings have been
                added yet. Check the discovery sources below
                for upcoming registration announcements.
              </div>
            )}

            <article className="panel">
              <h3>Competition discovery</h3>

              <p>
                Colorado Springs, Denver, Boulder, Golden,
                Castle Rock and Fort Collins.
              </p>

              <SourceLinks sources={CLIMBING_SOURCES} />

              <p className="muted">
                Registration dates, fees and eligibility
                must be verified against event announcements.
              </p>
            </article>

            <SectionTitle
              icon={Mountain}
              title="Climbing news"
            />
          </>
        )}

        {/* FINANCE */}

        {tab === 'Finance' && (
          <>
            <Finance config={config} />

            <SectionTitle
              icon={TrendingUp}
              title="Financial news"
              subtitle="Markets, earnings, economic policy and industry developments."
            />
          </>
        )}

        {/* GAMING */}

        {tab === 'Gaming' && (
          <>
            <SectionTitle
              icon={Gamepad2}
              title="Gaming updates"
              subtitle="Releases, major updates, events and industry news."
            />

            <article className="panel">
              <h3>Games & platforms to follow</h3>

              <SourceLinks sources={GAMING_SOURCES} />
            </article>
          </>
        )}

        {/* SHARED NEWS FILTERS */}

        {newsTabs.includes(tab) && (
          <>
            <div className="feed-controls">
              <div className="search-field">
                <Search size={16} />

                <input
                  placeholder="Search articles..."
                  aria-label="Search articles"
                  value={query}
                  onChange={e => {
                    setQuery(e.target.value);
                    setVisibleCount(40);
                  }}
                />
              </div>

              <select
                value={priorityFilter}
                onChange={e => {
                  setPriorityFilter(e.target.value);
                  setVisibleCount(40);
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
                    : 'No articles match the current selection.'}
              </div>
            ) : (
              <div className="news-grid">
                {visibleNews.map(item => (
                  <NewsCard
                    key={item.url}
                    item={item}
                    saved={saved.some(
                      savedItem => sameStory(savedItem, item)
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
                    setVisibleCount(count => count + 40)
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

        {tab === 'Feed' && (
          <ResearchSection papers={papers} />
        )}

        {tab === 'Learning' && (
          <LearningSection papers={papers} />
        )}

        {/* PERSONAL DESK */}

        {tab === 'My Desk' && (
          <MyDesk
            saved={saved}
            onSave={toggleSaved}
            onRestore={restoreSaved}
          />
        )}

      </div>

      {/* FOOTER */}

      <footer>
        <div
          className="moon-phases"
          aria-hidden="true"
        >
          {[
            '●', '◔', '◑', '◕',
            '○', '◕', '◑', '◔', '●'
          ].map((phase, index) => (
            <span key={index}>{phase}</span>
          ))}
        </div>

        <div className="footer-title">
          <Orbit size={17} />
          {config.title}
        </div>

        <p>
          {config.author} · Independent personal project
        </p>

        <div className="social-links">
          {Object.entries(config.links)
            .filter(([, url]) => url)
            .map(([name, url]) => (
              <External key={name} href={url}>
                {name}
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
      </footer>

    </main>
  );
}

createRoot(
  document.getElementById('root')
).render(<App />);
