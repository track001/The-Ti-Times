import React from 'react';

const foundations=[
 ['Access control and identity','OWASP A01, A07','Google sign-in verifies identity. Supabase ownership policies and restricted database privileges help keep one account from reading another account’s private desk. Extra Calendar and Tasks access requires separate consent.'],
 ['Configuration and browser safety','OWASP A02, A05','A Content Security Policy (CSP) limits where the browser can load scripts and send requests. External content is treated as data, and public builds are checked for credentials and private exports.'],
 ['Software supply chain and integrity','OWASP A03, A08','Locked dependencies, pinned GitHub Actions, restricted workflow permissions, Dependabot, and npm audits make changes more reproducible and help identify risky updates before publication.'],
 ['Data protection','OWASP A04','HTTPS protects traffic in transit. Public edition files are separated from account-owned records. Authenticated requests avoid unnecessary cookies and referrer disclosure.'],
 ['Verification and resilience','OWASP A09, A10','CodeQL static analysis, automated tests, and pre-publication scans provide repeatable checks. Source failures retain prior dated data rather than inventing results. Findings still require review.'],
];

export default function SecurityOverview({accent,repository}){
 return <section aria-labelledby="cyber-posture-heading" style={{margin:'24px 0',border:'1px solid '+accent+'66',padding:16,borderRadius:12}}>
  <h3 id="cyber-posture-heading" style={{marginTop:0}}>Cybersecurity posture</h3>
  <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:'10px 20px',marginBottom:10}}>
   <div><small>Initial project review</small><div style={{fontSize:27,fontWeight:700,fontVariantNumeric:'tabular-nums'}}>68/100</div></div>
   <span aria-hidden="true" style={{color:accent,fontSize:24}}>→</span>
   <div><small>After security engineering</small><div style={{fontSize:32,fontWeight:700,color:accent,fontVariantNumeric:'tabular-nums'}}>~82/100</div></div>
  </div>
  <p style={{fontSize:13}}>These are qualitative project estimates from the December 2026 hardening review, not a formal audit, penetration test, or OWASP score. The improvement reflects additional preventive controls, automated verification, and reduced privileges. No measured percentage of risk reduction is implied.</p>
  <p><a href="https://top10.owasp.org/2025/" target="_blank" rel="noreferrer">OWASP Top 10 (2025)</a> describes important web application risks. These controls illustrate how the newspaper addresses several of them.</p>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,220px),1fr))',gap:8}}>
   {foundations.map(([title,risk,description])=><article key={title} style={{border:'1px solid '+accent+'35',borderRadius:8,padding:12,minWidth:0}}><strong>{title}</strong><div style={{fontSize:11,color:accent,marginTop:4}}>{risk}</div><p style={{fontSize:13,lineHeight:1.55,marginBottom:0}}>{description}</p></article>)}
  </div>
  <details style={{marginTop:12}}><summary>Why the score is not 100</summary><p>Static hosting limits some server-side security controls. Independent origins, stronger session and account authorization controls, and end-to-end tests using two authorized accounts remain priorities. A passing build or scan does not establish that all security findings are resolved.</p></details>
  <p style={{fontSize:12,marginBottom:0}}><a href={'https://github.com/'+repository+'/blob/main/SECURITY.md'} target="_blank" rel="noreferrer">Security documentation</a> · <a href={'https://github.com/'+repository+'/actions/workflows/security.yml'} target="_blank" rel="noreferrer">Security checks</a></p>
 </section>;
}
