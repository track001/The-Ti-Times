import DirectionIcon from './DirectionIcon.jsx';
import React from 'react';
import './securityOverview.css';
const foundations=[
 ['Identity and privacy','A01, A07','Google sign-in uses a short-lived authorization code and PKCE. The database independently checks record ownership; an additional server-side approved-account policy covers the desk, gallery, shared dining, shared grocery snapshots, and arcade score records. Public song picks are read-only to other accounts; shared records use explicit account membership. All four authenticated lookup services check approval and enforce database-backed request quotas. Optional Google services require separate consent and can be disconnected without losing the desk.'],
 ['Safe browser configuration','A02, A05','A Content Security Policy limits script, frame, and network destinations. Text is rendered as data, and outgoing links reject credential-bearing URLs where applicable.'],
 ['Software supply chain','A03, A08','Locked dependencies, pinned Actions, limited workflow permissions, Dependabot, and recurring audits make updates reproducible and detect vulnerable components.'],
 ['Encryption and data minimization','A04, A06','HTTPS protects requests in transit. The travel vault and private journal encrypt their contents in the browser using AES-GCM and separate passphrase-derived keys. Only ciphertext is saved for vault contents; locking clears readable contents from the interface. Explicit Google Docs refresh uses read-only consent and keeps cleartext in memory until the user locks or explicitly saves an encrypted copy.'],
 ['Monitoring and reliability','A09, A10','CodeQL, public-content scans, unit tests, dependency audits, local entry-point checks, and responsive browser tests catch common regressions and block Pages publication when they fail. Expired or unrequested sign-in callbacks are rejected, and retrieval failures preserve last known dated information.'],
];
export default function SecurityOverview({accent,repository}){
 return <section className="security-overview" aria-labelledby="cyber-posture-heading" style={{'--security-accent':accent}}>
  <header><h3 id="cyber-posture-heading">Cybersecurity posture</h3><small>Engineering review · December 2026</small></header>
  <div className="security-estimate"><div><small>Initial estimate</small><strong>68/100</strong></div><span aria-hidden="true"><DirectionIcon/></span><div><small>Prior hardening estimate</small><strong>~82/100</strong></div></div>
  <p>These are qualitative project estimates, not an OWASP rating or a penetration-test result. The December 19 review tested the approved-account gate against approved and simulated unauthorized identities, tested per-account request quotas, added privacy controls, and moved browser checks before release; the numerical estimate remains unchanged until independently measured. The December 21 review also inspected ownership policies and tested shared grocery access and stale-write protection using simulated database roles.</p>
  <details open><summary>How the controls work <small>OWASP Top 10 (2025)</small></summary><div className="security-controls">
   {foundations.map(([title,risk,description])=><article key={title}><div><strong>{title}</strong><small>OWASP {risk}</small></div><p>{description}</p></article>)}
  </div></details>
  <details><summary>Remaining risk and limitations</summary><p>Both GitHub Pages projects share a browser origin. Browser-accessible sessions and decrypted vault contents are vulnerable to compromised scripts or devices. Google consent-screen approval, independent origins, response-header controls, HTTP-only session architecture, verification of the optional Google Docs API configuration, and a real two-account sign-in test would further strengthen isolation. Automated checks do not prove that every vulnerability is absent.</p></details>
  <div className="security-links"><a href={import.meta.env.BASE_URL+"privacy.html"}>Privacy &amp; account access</a><a href="https://top10.owasp.org/2025/" target="_blank" rel="noopener noreferrer">OWASP guidance</a><a href={'https://github.com/'+repository+'/blob/main/SECURITY.md'} target="_blank" rel="noopener noreferrer">Security documentation</a><a href={'https://github.com/'+repository+'/actions/workflows/security.yml'} target="_blank" rel="noopener noreferrer">Security checks</a></div>
 </section>
}
