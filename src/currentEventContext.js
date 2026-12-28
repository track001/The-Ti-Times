// Dated editorial context. These are implications and questions, not predictions.
export function currentEventContext(item) {
  if (!item?.region || !item.kind) return null;
  const editorial = item.editorial;
  // Analysis of the public diplomatic issue, not a claim about weapons capability.
  if (/\biran(?:ian)?\b/i.test(String(item.title||'')) && /\b(?:nuclear|iaea)\b/i.test(String(item.title||''))) {
    const original = editorial && Array.isArray(editorial.sources) ? editorial.sources.filter(s=>typeof s.source==='string'&&typeof s.title==='string'&&typeof s.url==='string'&&s.url.startsWith('https://')) : [];
    return {
      why: typeof editorial?.why==='string'&&original.length ? editorial.why : 'The dispute is about independent verification as well as diplomatic intent. A decision to continue a nuclear program does not, by itself, establish whether international nonproliferation obligations have been met.',
      question:'Why could nuclear negotiations remain stalled even if Iran says its nuclear program is peaceful?',
      answer:'A promise about intent and a safeguards conclusion answer different questions. Peaceful nuclear research is not itself evidence of a weapons program. The IAEA independently evaluates whether a country is meeting its safeguards commitments; if it cannot verify declarations adequately, governments have less confidence in any new agreement. For negotiations, that creates a practical dilemma: easing pressure before verification may undermine trust, but refusing all dialogue may make restoring verification harder. A meaningful next development would be a publicly confirmed agreement on cooperation and an IAEA assessment of its implementation, rather than another statement of intent.',
      sources:[...original,{source:'IAEA · background',title:'How safeguards support nuclear nonproliferation',url:'https://www.iaea.org/sites/default/files/18/09/sg-serving-nuclear-non-proliferation.pdf'}],
    };
  }
  if (editorial && [editorial.why, editorial.question, editorial.answer].every(v=>typeof v==='string' && v.trim()) && Array.isArray(editorial.sources) && editorial.sources.length && editorial.sources.every(s=>typeof s.source==='string' && typeof s.title==='string' && typeof s.url==='string' && s.url.startsWith('https://'))) return editorial;
  const title=String(item.title||'');
  const cuba=/\bcuba\b/i.test(title)&&/\b(?:strikes?|military action|military targets)\b/i.test(title)&&/\b(?:trump|u\.?s\.?)\b/i.test(title)&&String(item.published||'').startsWith('2026-12-28');
  if(cuba) return {
    why:'The announcement marks a shift from longstanding economic and diplomatic pressure on Cuba to direct military confrontation. Reuters reports that lawmakers are questioning the justification and congressional authorization. AP reports that ordinary Cubans were already facing severe economic hardship. The stakes include civilian welfare, regional diplomacy and U.S. oversight of military action.',
    question:'How should the U.S. distinguish a stated security objective from the evidence that the action was necessary, lawful and effective?',
    answer:'Separate the administration’s stated rationale from independent evidence of the threat and the outcome. Look for the publicly stated legal basis, congressional scrutiny, Cuba’s account and independently reported effects on civilians. Neither the announcement nor a political reaction alone establishes that the objective was achieved.',
    sources:[{source:'Associated Press via ABC News',title:'Reporting on the escalation and conditions in Cuba',url:'https://abcnews.com/International/wireStory/trump-us-launched-strikes-cubas-drone-missile-program-139204917'}]
  };
  const topicContexts=[
    [/\b(taiwan|one china)\b/i,'Statements concerning Taiwan carry diplomatic and supply-chain implications. The U.S. one-China policy is distinct from adopting Beijing’s sovereignty claim. A statement is not automatically a formal change in policy.','What would distinguish a political remark from a formal policy change?','Look for official statements, enacted measures and responses from Taipei and Beijing.'],
    [/\b(chip exports?|ai chips?|export controls?|semiconductors?|megaspeed|nvidia)\b/i,'Restrictions on advanced chips can reduce diversion to restricted users while increasing compliance costs and creating trade friction. The effect depends on the exact measure, companies covered, and enforcement.','Who is affected, and what stage of the decision has been reached?','Check the bill or rule, effective date, covered exporters and end users. Separate allegations from findings and examine both security benefits and economic risks.'],
    [/\b(nuclear|uranium|iaea)\b/i,'Nuclear developments can affect nonproliferation, inspection access, regional diplomacy and security guarantees. A government claim is not the same as independently verified capability.','What has been independently verified, and what remains uncertain?','Compare official statements with IAEA inspection reports, the terms of any agreement and independent reporting. Do not equate nuclear activity with possession of a weapon.'],
    [/\b(diplomatic ties|diplomatic relations|diplomats|embassy)\b/i,'Restrictions on diplomatic relations may complicate consular assistance and crisis communication. Third-party channels and international institutions can still support dialogue.','What practical changes follow from this diplomatic action?','Check who announced the measure, its implementation, which diplomatic or consular services are affected, and available channels for dialogue.']
  ];
  const specific=topicContexts.find(([pattern])=>pattern.test(title));
  if(specific) return {why:specific[1],question:specific[2],answer:specific[3],sources:[]};
  const contexts={
    security:['A security development can affect diplomatic relations, civilian safety and government decisions in the region. The significance depends on whether the event changes existing policy or represents a continuation of it.','What evidence would distinguish a limited development from a broader change in regional security?','Compare the stated objectives, independent reporting, diplomatic responses and civilian impact. A declaration by one party does not establish the wider outcome.'],
    diplomacy:['Diplomatic announcements may change expectations before any agreement is implemented. The important distinction is between a public commitment and a verifiable change on the ground.','What would demonstrate that this diplomatic development is more than a statement of intent?','Look for written commitments, agreement by the affected parties, implementation milestones and independent reporting on whether the commitments are being followed.'],
    humanitarian:['The practical stakes are access to essential services and relief for the people affected. The scale of need and the ability of organizations to deliver assistance are separate questions.','What would show whether a humanitarian response is meeting actual needs?','Compare needs assessments with verified delivery and access data. Announced funding or supplies alone do not establish that assistance reached the people who need it.'],
    disaster:['The significance of an emergency depends on the disruption to communities and essential services, along with the quality of available recovery information.','Which information would help evaluate the recovery rather than just the initial event?','Look for updated assessments of affected services, official guidance, restoration progress and independent reporting. Separate measured conditions from forecasts.'],
    cyber:['A confirmed breach can affect customer privacy and the resilience of essential services. Access to some data is not the same as a service outage or proof of state involvement.','What evidence would clarify the scope and responsibility for the incident?','Check the company disclosure, affected services and data categories, regulator updates and independent attribution. Avoid blaming a country before credible evidence is available.'],
    policy:['A policy development can change public obligations or government priorities, but proposals and announcements do not necessarily take effect immediately.','What would need to happen before people or institutions must act on this policy?','Identify the decision-maker, legal status, effective date and affected groups. Check the official text rather than assuming the headline describes a final rule.']
  };
  const entry=contexts[item.kind];return entry?{why:entry[0],question:entry[1],answer:entry[2],sources:[]}:null;
}
// Do not mistake the final period in U.S., U.K., e.g., titles or initials for a sentence boundary.
export function completeExcerpt(value) {
  const text=String(value||'').trim();
  const shielded=text.replace(/\b(?:[A-Za-z]\.){2,}|\b(?:Mr|Mrs|Ms|Dr|Prof|Sen|Rep|St|vs|etc)\./g,m=>m.replace(/\./g,'\uE000'));
  const end=shielded.match(/^.{15,235}?[.!?](?=\s|$)/u)?.[0];
  if(end) return text.slice(0,end.length).trim();
  return text.length>235?text.slice(0,235).replace(/\s+\S*$/,'')+'…':text;
}
