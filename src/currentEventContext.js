// Dated editorial context. These are implications and questions, not predictions.
export function currentEventContext(item) {
  if (!item?.region || !item.kind) return null;
  const title=String(item.title||'');
  const cuba=/\bcuba\b/i.test(title)&&/\b(?:strikes?|military action|military targets)\b/i.test(title)&&/\b(?:trump|u\.?s\.?)\b/i.test(title)&&String(item.published||'').startsWith('2026-12-28');
  if(cuba) return {
    why:'The announcement marks a shift from longstanding economic and diplomatic pressure on Cuba to direct military confrontation. Reuters reports that lawmakers are questioning the justification and congressional authorization. AP reports that ordinary Cubans were already facing severe economic hardship. The stakes include civilian welfare, regional diplomacy and U.S. oversight of military action.',
    question:'How should the U.S. distinguish a stated security objective from the evidence that the action was necessary, lawful and effective?',
    answer:'Separate the administration’s stated rationale from independent evidence of the threat and the outcome. Look for the publicly stated legal basis, congressional scrutiny, Cuba’s account and independently reported effects on civilians. Neither the announcement nor a political reaction alone establishes that the objective was achieved.',
    sources:[{source:'Associated Press via ABC News',title:'Reporting on the escalation and conditions in Cuba',url:'https://abcnews.com/International/wireStory/trump-us-launched-strikes-cubas-drone-missile-program-139204917'}]
  };
  const contexts={
    security:['A security development can affect diplomatic relations, civilian safety and government decisions in the region. The significance depends on whether the event changes existing policy or represents a continuation of it.','What evidence would distinguish a limited development from a broader change in regional security?','Compare the stated objectives, independent reporting, diplomatic responses and civilian impact. A declaration by one party does not establish the wider outcome.'],
    diplomacy:['Diplomatic announcements may change expectations before any agreement is implemented. The important distinction is between a public commitment and a verifiable change on the ground.','What would demonstrate that this diplomatic development is more than a statement of intent?','Look for written commitments, agreement by the affected parties, implementation milestones and independent reporting on whether the commitments are being followed.'],
    humanitarian:['The practical stakes are access to essential services and relief for the people affected. The scale of need and the ability of organizations to deliver assistance are separate questions.','What would show whether a humanitarian response is meeting actual needs?','Compare needs assessments with verified delivery and access data. Announced funding or supplies alone do not establish that assistance reached the people who need it.'],
    disaster:['The significance of an emergency depends on the disruption to communities and essential services, along with the quality of available recovery information.','Which information would help evaluate the recovery rather than just the initial event?','Look for updated assessments of affected services, official guidance, restoration progress and independent reporting. Separate measured conditions from forecasts.'],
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
