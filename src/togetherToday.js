// Curated, evergreen relationship education. Neither person is assigned a personality type.
// Cards are general, private reflection stays in the browser component, and nothing is inferred.
export const SOURCES={
 enneagram:{name:'The Enneagram Institute · type descriptions',url:'https://www.enneagraminstitute.com/type-descriptions/'},
 competency:{name:'Enneagram Blueprint · coping triad framework',url:'https://www.enneagramblueprint.com/blog/what-are-triads'},
 review:{name:'Journal of Clinical Psychology · Enneagram systematic review (2021)',url:'https://pubmed.ncbi.nlm.nih.gov/33332604/'},
 affection:{name:'Association for Psychological Science · Love languages review (2024)',url:'https://www.psychologicalscience.org/journals/current-directions/09637214231217663'},
 adhd:{name:'CHADD · Marriage and partnerships',url:'https://chadd.org/for-adults/marriage-and-partnerships/'},
 adhdFun:{name:'CHADD · Your keys to a happier ADHD relationship',url:'https://chadd.org/wp-content/uploads/2022/05/ATTN_06_2022_Your_Keys_to_a_Happier_ADHD_Relationship.pdf'},
 bids:{name:'The Gottman Institute · Small actions and connection',url:'https://www.gottman.com/blog/small-actions-make-big-impacts/'},
 start:{name:'The Gottman Institute · Softening the start of conflict',url:'https://www.gottman.com/blog/softening-startup/'},
 listening:{name:'The Gottman Institute · Communication and listening',url:'https://www.gottman.com/blog/effective-communication-in-a-relationship-5-ways-to-communicate-better/'},
 repair:{name:'The Gottman Institute · Repair after a disagreement',url:'https://www.gottman.com/blog/manage-conflict-the-aftermath-of-a-fight/'},
 conflict:{name:'The Gottman Institute · Conflict management',url:'https://www.gottman.com/blog/managing-vs-resolving-conflict-relationships/'},
 autonomy:{name:'Center for Self-Determination Theory · Relationships',url:'https://www.selfdeterminationtheory.org/topics/application-relationships'},
 support:{name:'Personality and Social Psychology Bulletin · Autonomy and social support',url:'https://pubmed.ncbi.nlm.nih.gov/28903719/'},
 novelty:{name:'Journal of Personality and Social Psychology · Shared novel activities',url:'https://pubmed.ncbi.nlm.nih.gov/10707334/'}
};
// The same daily readings appear in both editions.
export const TOGETHER_CARDS=[
 {
  "id": "listen-or-solve",
  "topic": "Personality",
  "title": "Three ways of responding to conflict",
  "insight": "The Enneagram proposes three coping groups based on how its nine types tend to respond when something goes wrong. Each group brings something useful to a relationship, but its first response may not be what the other person needs.",
  "tryIt": "Someone who starts looking for solutions may think they are helping, while someone who wants to be heard may experience that as dismissal. Understanding the concern first makes problem-solving more useful.",
  "question": "Which of these responses feels most familiar to you during a disagreement, and what would you want me to do first?",
  "sources": [
   "competency",
   "review",
   "enneagram"
  ],
  "kind": "Personality lens",
  "label": "Enneagram · Coping groups",
  "groups": [
   {
    "name": "Competency (1, 3, 5)",
    "detail": "Types 1, 3 and 5 tend to focus on what is right, what works or what makes sense. They may set feelings aside to resolve a problem."
   },
   {
    "name": "Positive outlook (2, 7, 9)",
    "detail": "Types 2, 7 and 9 tend to focus on care, possibilities or peace. They may try to restore the good feeling before a concern is fully addressed."
   },
   {
    "name": "Emotional realness (4, 6, 8)",
    "detail": "Types 4, 6 and 8 tend to want the concern, uncertainty or frustration acknowledged directly. They may find an immediate solution or reassurance premature."
   }
  ]
 },
 {
  "id": "small-bids",
  "topic": "Connection",
  "title": "The little invitations we miss",
  "insight": "A passing comment, showing a funny video or sharing a thought can be a small request for connection. These are often called bids. Ignoring one can feel like being ignored as a person, even when the other person is simply distracted.",
  "tryIt": "If you are in the middle of something, acknowledge the invitation and say when you can give it your attention. Coming back matters.",
  "question": "What is a small way you usually ask for my attention that I might not recognize?",
  "sources": [
   "bids"
  ],
  "kind": "Relationship skill"
 },
 {
  "id": "external-memory",
  "topic": "ADHD & relationships",
  "title": "A forgotten task is a solvable problem",
  "insight": "ADHD can affect working memory, task initiation and keeping track of time. A missed commitment may reflect difficulty carrying out the plan rather than indifference. The missed commitment still matters.",
  "tryIt": "Instead of making one person the household reminder system, agree who owns a task and what tool or cue will help that person complete it.",
  "question": "Which recurring task could we make easier with a clearer plan or reminder?",
  "sources": [
   "adhd"
  ],
  "kind": "Quick fact"
 },
 {
  "id": "own-interests",
  "topic": "Teamwork & space",
  "title": "A relationship is two lives, not one",
  "insight": "Autonomy is the ability to make your own choices while remaining connected to someone. It lets both people pursue their interests, friendships and goals without treating time apart as a rejection.",
  "tryIt": "A night spent on separate hobbies can coexist with a deliberate shared dinner or evening together. Discuss both instead of assuming either is understood.",
  "question": "Which part of your independent life would you like me to take more interest in or protect time for?",
  "sources": [
   "autonomy"
  ],
  "kind": "Quick fact"
 },
 {
  "id": "type-two",
  "topic": "Personality",
  "title": "Type 2: The Helper",
  "insight": "Type 2 belongs to the positive-outlook group. Helping and caring can be a way to build closeness and feel valued. A difficulty can arise when help is offered without checking what the other person wants, or when the helper neglects their own needs.",
  "tryIt": "Care works both ways. Accepting help, saying what you need and letting your partner decline a favor can make generosity feel less like an obligation.",
  "question": "Is it easier for you to offer help or ask for it, and what makes the other one difficult?",
  "sources": [
   "enneagram",
   "review"
  ],
  "kind": "Personality lens",
  "label": "Enneagram · Positive outlook"
 },
 {
  "id": "care-menu",
  "topic": "Love & affection",
  "title": "The five ways people talk about love",
  "insight": "Words of affirmation, quality time, gifts, acts of service and physical touch are the five commonly named love languages. They are useful ways to describe preferences, although research does not support treating people as having just one fixed language.",
  "tryIt": "Cooking dinner may be one person’s way of expressing love, while the other might be hoping for uninterrupted time together. Both actions can matter; the difference is worth talking about.",
  "question": "Which expressions of care mean the most to you during an ordinary week?",
  "sources": [
   "affection"
  ],
  "kind": "Quick fact"
 },
 {
  "id": "climb-no-beta",
  "topic": "Shared interests",
  "title": "Beta, encouragement or space?",
  "insight": "Climbing together involves two kinds of support: practical advice and the confidence to figure a problem out independently. An enthusiastic suggestion can be welcome to one climber and distracting to another.",
  "tryIt": "Agree on when you want beta and when you want to work the sequence out yourself. Safety communication and belay checks are always separate from that preference.",
  "question": "When we climb together, when would you like beta and when would you prefer encouragement or space?",
  "sources": [
   "autonomy"
  ],
  "kind": "Shared practice"
 },
 {
  "id": "type-one",
  "topic": "Personality",
  "title": "Type 1: The Reformer",
  "insight": "Type 1 is part of the competency group. The underlying drive is often to do what is right, act with integrity and improve what could be better. High standards can be reassuring, but can also make mistakes feel more serious than they need to be.",
  "tryIt": "A partner may hear criticism where the person offering a correction intends to improve the situation. Distinguish a shared expectation from a personal preference.",
  "question": "When something is not done the way you expected, what matters most to you: the result, the principle or the effort?",
  "sources": [
   "enneagram",
   "review"
  ],
  "kind": "Personality lens",
  "label": "Enneagram · Competency"
 },
 {
  "id": "soft-start",
  "topic": "Communication",
  "title": "Start with the actual problem",
  "insight": "It is easier to discuss a specific event than a judgment about someone’s personality. Saying you missed having dinner together describes a situation; saying someone never cares forces them to defend their character.",
  "tryIt": "Name what happened, how it affected you and one reasonable request. The other person can respond to something concrete.",
  "question": "What is one concern we could talk about more directly without making it personal?",
  "sources": [
   "start"
  ],
  "kind": "Relationship skill"
 },
 {
  "id": "type-four",
  "topic": "Personality",
  "title": "Type 4: The Individualist",
  "insight": "Type 4 belongs to the emotional-realness group. Personal meaning, authenticity and being understood can be particularly important in this pattern. A quick explanation may feel unsatisfying if the deeper experience has not been recognized.",
  "tryIt": "If a feeling seems disproportionate to the event, ask what the event meant to your partner before trying to explain it away.",
  "question": "What is something about your inner experience that you wish I understood better?",
  "sources": [
   "enneagram",
   "review"
  ],
  "kind": "Personality lens",
  "label": "Enneagram · Emotional realness"
 },
 {
  "id": "focus-transition",
  "topic": "ADHD & relationships",
  "title": "Coming out of deep focus",
  "insight": "Shifting from an absorbing problem or project to a conversation can take time. ADHD can make attention regulation and task switching difficult, but people without ADHD also differ in how easily they shift focus.",
  "tryIt": "Agree on a stopping point when one person is immersed in a task. A clear time to reconnect is more reassuring than an indefinite “later.”",
  "question": "How much warning helps you switch from focused work or a hobby into time together?",
  "sources": [
   "adhd"
  ],
  "kind": "Practice"
 },
 {
  "id": "in-reach",
  "topic": "Teamwork & space",
  "title": "Asking for help without giving up independence",
  "insight": "Support in a relationship can be emotional, practical or informational. Research on autonomy and support suggests that being able to ask directly, while still choosing for yourself, is valuable.",
  "tryIt": "Try saying exactly what you need and let your partner respond honestly. Asking for reassurance or help with a task does not make you less capable.",
  "question": "What is one kind of help you would find useful but rarely think to ask for?",
  "sources": [
   "support"
  ],
  "kind": "Quick fact"
 },
 {
  "id": "affirmation",
  "topic": "Love & affection",
  "title": "Notice more than the outcome",
  "insight": "Affirmation does not have to be praise for success. Acknowledging someone’s humor, thoughtfulness or persistence communicates that you value the person as well as what they achieve.",
  "tryIt": "Mention something you noticed that is not tied to grades, work results or sending a climb. Specific appreciation often feels more meaningful than a generic compliment.",
  "question": "What quality in yourself would you most like me to notice?",
  "sources": [
   "affection",
   "bids"
  ],
  "kind": "Practice"
 },
 {
  "id": "stem-curiosity",
  "topic": "Shared interests",
  "title": "Learning how each other thinks",
  "insight": "Two people who enjoy technical subjects may approach problems differently: one might start with theory, the other with an experiment. A shared interest can become a way to understand each other rather than a competition.",
  "tryIt": "Take turns explaining an idea you are excited about. Ask how the other person arrived at a conclusion instead of immediately correcting it.",
  "question": "What subject or problem could you happily teach me about for ten minutes?",
  "sources": [
   "novelty"
  ],
  "kind": "Shared practice"
 },
 {
  "id": "type-six",
  "topic": "Personality",
  "title": "Type 6: The Loyalist",
  "insight": "Type 6 belongs to the emotional-realness group. This pattern often values trust, reliability and understanding what could go wrong. Preparing for uncertainty can be a strength, but ambiguous plans may invite extra worry.",
  "tryIt": "Keeping a small promise or giving a heads-up about a changed plan can be more helpful than a vague reassurance that everything will be fine.",
  "question": "What helps you trust that we are on the same page when plans are uncertain?",
  "sources": [
   "enneagram",
   "review"
  ],
  "kind": "Personality lens",
  "label": "Enneagram · Emotional realness"
 },
 {
  "id": "type-three",
  "topic": "Personality",
  "title": "Type 3: The Achiever",
  "insight": "Type 3 belongs to the competency group. It often approaches pressure by setting goals, adapting and getting results. When identity becomes tied to achievement, rest or a disappointing outcome may feel like failure.",
  "tryIt": "Make room for days without measurable progress. Enjoying someone’s company is a reason to spend time together even when neither of you is accomplishing anything.",
  "question": "What helps you feel valued when you have had an unproductive or disappointing day?",
  "sources": [
   "enneagram",
   "review"
  ],
  "kind": "Personality lens",
  "label": "Enneagram · Competency"
 },
 {
  "id": "validate",
  "topic": "Communication",
  "title": "Understanding does not mean agreeing",
  "insight": "You can recognize why someone felt hurt without agreeing with every detail of their interpretation. Validation addresses their experience; agreement addresses your view of the facts.",
  "tryIt": "Before explaining your side, describe what you understand about theirs and let them correct you. Then switch roles so neither person’s perspective disappears.",
  "question": "When we disagree, what tells you that I have actually understood your point?",
  "sources": [
   "listening"
  ],
  "kind": "Relationship skill"
 },
 {
  "id": "assume-curiosity",
  "topic": "ADHD & relationships",
  "title": "Intent and impact are different",
  "insight": "An ADHD-related lapse can be unintentional and still affect the person waiting for a commitment to be kept. Treating every lapse as a sign of disinterest creates blame; treating ADHD as an excuse leaves the impact unaddressed.",
  "tryIt": "Talk about both the obstacle and its effect. Agree on what needs to change rather than arguing about whether the person cared.",
  "question": "When one of us misses a commitment, what response helps us address it without assuming the worst?",
  "sources": [
   "adhd"
  ],
  "kind": "Quick fact"
 },
 {
  "id": "shared-load",
  "topic": "Teamwork & space",
  "title": "Who owns the whole task?",
  "insight": "Household tasks include noticing what needs doing, planning it and following through. Splitting only the final action can leave one partner doing most of the invisible coordination.",
  "tryIt": "Choose responsibilities that fit your different schedules and capacities. Whoever owns a task also owns remembering it, using an agreed system if necessary.",
  "question": "Is there a responsibility we could divide differently so the workload feels fairer to both of us?",
  "sources": [
   "autonomy",
   "adhdFun"
  ],
  "kind": "Practice"
 },
 {
  "id": "type-seven",
  "topic": "Personality",
  "title": "Type 7: The Enthusiast",
  "insight": "Type 7 belongs to the positive-outlook group. New possibilities, freedom and enjoyable experiences can help this pattern recover from disappointment. Moving forward quickly can sometimes leave uncomfortable feelings unexplored.",
  "tryIt": "A change of scenery or a fun activity may help after talking about what happened. It should not replace acknowledging a concern that still matters.",
  "question": "When something is bothering you, what helps more: a distraction, a conversation or a little of both?",
  "sources": [
   "enneagram",
   "review"
  ],
  "kind": "Personality lens",
  "label": "Enneagram · Positive outlook"
 },
 {
  "id": "presence",
  "topic": "Love & affection",
  "title": "Time together is not the same as attention",
  "insight": "Being in the same room while both people are occupied may feel comforting, but it may not feel like quality time to someone who wants focused interaction. Both forms of closeness have value.",
  "tryIt": "Choose a small stretch of time when you are actually doing something together. It need not be a formal date or a deep conversation.",
  "question": "What makes ordinary time together feel like quality time to you?",
  "sources": [
   "affection",
   "bids"
  ],
  "kind": "Practice"
 },
 {
  "id": "climb-celebrate",
  "topic": "Shared interests",
  "title": "A climbing partner is more than a training partner",
  "insight": "Shared ambition can make climbing rewarding, but different energy levels, grades and goals are normal. A difficult session should not determine whether the experience was worthwhile.",
  "tryIt": "Celebrate a clever sequence, a committed attempt or simply having fun together, even when neither of you sends the project.",
  "question": "What would make a climbing session together enjoyable even on a day when you cannot perform your best?",
  "sources": [
   "autonomy"
  ],
  "kind": "Shared practice"
 },
 {
  "id": "type-five",
  "topic": "Personality",
  "title": "Type 5: The Investigator",
  "insight": "Type 5 belongs to the competency group. It often seeks understanding, capability and enough personal space to think things through. A delayed response may reflect the need to process, although extended silence can leave a partner uncertain.",
  "tryIt": "Thinking time can be helpful for both people if it comes with a clear plan to return to the conversation. Understanding the emotion is also part of understanding the problem.",
  "question": "When you need time to process a difficult conversation, what amount of space and what kind of check-in would work for you?",
  "sources": [
   "enneagram",
   "review"
  ],
  "kind": "Personality lens",
  "label": "Enneagram · Competency"
 },
 {
  "id": "repair",
  "topic": "Communication",
  "title": "What makes an apology count?",
  "insight": "A repair after an argument is not an attempt to erase the disagreement. It acknowledges what happened and tries to restore the connection so both people can address the issue.",
  "tryIt": "A specific apology sounds different from asking someone to forget about it. Name your part, acknowledge the effect and follow through on what will change.",
  "question": "What makes an apology feel meaningful to you rather than merely ending a conversation?",
  "sources": [
   "repair"
  ],
  "kind": "Relationship skill"
 },
 {
  "id": "type-eight",
  "topic": "Personality",
  "title": "Type 8: The Challenger",
  "insight": "Type 8 belongs to the emotional-realness group. Independence, directness and protecting personal agency can be central to this pattern. Being decisive can help, but strong delivery may obscure an underlying concern or make it harder for another person to speak.",
  "tryIt": "Be clear about what matters to you while leaving room for your partner to disagree. A softer tone need not mean abandoning a boundary.",
  "question": "When it is important for you to be direct, what helps you stay open to the other person’s view?",
  "sources": [
   "enneagram",
   "review"
  ],
  "kind": "Personality lens",
  "label": "Enneagram · Emotional realness"
 },
 {
  "id": "quiet-companions",
  "topic": "ADHD & relationships",
  "title": "Quiet company and time alone",
  "insight": "Attention, social energy and sensory preferences differ between people. Quietly reading or working next to someone can feel intimate to one person, while the other might need uninterrupted solitude or actual conversation.",
  "tryIt": "Ask which form of company sounds good today instead of deciding that silence means something is wrong.",
  "question": "When is sitting together doing separate things enough for you, and when would you prefer a different kind of connection?",
  "sources": [
   "adhd",
   "autonomy"
  ],
  "kind": "Practice"
 },
 {
  "id": "return-time",
  "topic": "Teamwork & space",
  "title": "Taking space without leaving things unresolved",
  "insight": "A pause during an argument can help when either person is too overwhelmed to listen. An open-ended withdrawal, however, may leave the other person unsure whether their concern will ever be addressed.",
  "tryIt": "Say you need a break, agree when you will pick the conversation back up and keep that agreement. Both people get time to think and a chance to be heard.",
  "question": "If we need to pause a difficult conversation, what would make the break feel reassuring to both of us?",
  "sources": [
   "conflict"
  ],
  "kind": "Relationship skill"
 },
 {
  "id": "touch-choice",
  "topic": "Love & affection",
  "title": "Different kinds of physical closeness",
  "insight": "Physical affection can include handholding, a hug, sitting close or another form of touch. Preferences can vary with mood, energy and context, including in a long-term relationship.",
  "tryIt": "Ask what feels welcome rather than assuming a particular kind of affection is always wanted. The answer can change without being a judgment of the relationship.",
  "question": "What kinds of physical affection feel most natural to you during a typical day?",
  "sources": [
   "affection",
   "autonomy"
  ],
  "kind": "Practice"
 },
 {
  "id": "new-route",
  "topic": "Shared interests",
  "title": "A change from the usual routine",
  "insight": "Couples research suggests that trying novel activities together can contribute to relationship quality. New experiences create opportunities to learn something about each other outside familiar routines.",
  "tryIt": "Pick something you both want to try, such as a different climbing style, making a new dish or solving an unfamiliar puzzle. The point is the experience, not the result.",
  "question": "What is something new you would like us to try together?",
  "sources": [
   "novelty"
  ],
  "kind": "Quick fact"
 },
 {
  "id": "type-nine",
  "topic": "Personality",
  "title": "Type 9: The Peacemaker",
  "insight": "Type 9 belongs to the positive-outlook group. Maintaining peace and avoiding unnecessary tension can be strengths. Sometimes preserving harmony can make it difficult to express a preference or disagree openly.",
  "tryIt": "Make small decisions together where both preferences are welcome even if they differ. Being honest does not automatically create a conflict.",
  "question": "Are there situations where you go along with my preference when you would actually like something different?",
  "sources": [
   "enneagram",
   "review"
  ],
  "kind": "Personality lens",
  "label": "Enneagram · Positive outlook"
 },
 {
  "id": "type-not-test",
  "topic": "Personality",
  "title": "Look for the motivation, not just the behavior",
  "insight": "Two people can both love puzzles, stay quiet under pressure or enjoy helping others for different reasons. The Enneagram is about proposed underlying motivations, not a way to identify someone by a favorite hobby or outward trait.",
  "tryIt": "Talk about what a response accomplishes for you: clarity, reassurance, independence, connection or something else. You may recognize parts of several descriptions.",
  "question": "What do you usually need to feel more settled when something has gone wrong?",
  "sources": [
   "review",
   "competency"
  ],
  "kind": "Personality lens",
  "label": "Enneagram · Motivations"
 },
 {
  "id": "emotion-as-data",
  "topic": "Communication",
  "title": "Feelings and facts belong in the same conversation",
  "insight": "Feeling hurt gives information about someone’s experience; it does not automatically establish the other person’s intent. Reasoning can help clarify what happened, while emotions can explain why the situation mattered.",
  "tryIt": "Treat both as information. Hear what the feeling is telling you, clarify the facts together and then decide what action would help.",
  "question": "When you have a strong reaction to something, what helps you understand what is underneath it?",
  "sources": [
   "listening",
   "start"
  ],
  "kind": "Relationship skill"
 },
 {
  "id": "repair-system",
  "topic": "ADHD & relationships",
  "title": "A better system after a missed commitment",
  "insight": "If a plan repeatedly breaks down, repeating the same request may not help. ADHD can affect planning and follow-through, and responsibilities still need to be handled in a way that works for everyone.",
  "tryIt": "Identify the actual point of failure. Was the task too unclear, was its reminder easy to miss or was the agreement unrealistic? Choose a change you can both test.",
  "question": "What is one recurring frustration we could troubleshoot as a practical problem instead of having the same argument?",
  "sources": [
   "adhd"
  ],
  "kind": "Practice"
 },
 {
  "id": "team-check",
  "topic": "Teamwork & space",
  "title": "Being on the same side",
  "insight": "A partnership can support both individual goals and shared responsibilities. Being a team is not always doing the same things together; it is making sure the arrangement works for both people.",
  "tryIt": "Tell each other one thing that worked this week and one thing that would make the next week easier. Let the reply shape the plan.",
  "question": "What would make the coming week feel more like we are working together?",
  "sources": [
   "autonomy",
   "support"
  ],
  "kind": "Shared practice"
 },
 {
  "id": "co-projects",
  "topic": "Shared interests",
  "title": "Build something for the fun of it",
  "insight": "A shared project can reveal how each person likes to learn, experiment and communicate. The best project for connection is one both people actually want to do, not another task to optimize.",
  "tryIt": "Try a small technical project, puzzle or climbing challenge with room to take turns, make mistakes and stop before it becomes work.",
  "question": "What would you enjoy building, learning or figuring out together just because it is interesting?",
  "sources": [
   "novelty",
   "autonomy"
  ],
  "kind": "Shared practice"
 }
];

const baseDay=Date.UTC(2026,11,17)/86400000;
export function localDay(date=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const value=Object.fromEntries(parts.map(p=>[p.type,p.value]));
 return Date.UTC(Number(value.year),Number(value.month)-1,Number(value.day))/86400000;
}
export function cardIndex(day,offset=0){
 const n=TOGETHER_CARDS.length;
 return ((day-baseDay+offset)%n+n)%n;
}
export function shareText(card,response=''){
 return [card.title,card.insight,...(card.groups||[]).map(group=>group.name+': '+group.detail),'In practice: '+card.tryIt,'Question: '+card.question,...(response.trim()?['My reflection: '+response.trim()]:[]),'Read more: '+SOURCES[card.sources[0]].url].join('\n\n');
}

