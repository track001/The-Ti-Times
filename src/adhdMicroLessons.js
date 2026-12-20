// Public educational material only. No personal health records or diagnostic scores.
const pubmed = (id, title, authors, year, type, scope) => ({
  url: 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/', title, authors, year, type, scope
});
const consensus = pubmed('32787804', 'Females with ADHD: An Expert Consensus Statement', 'Young et al.', 2020, 'Expert consensus', 'Girls and women across the lifespan');
const dx = pubmed('36995125', 'Miss. Diagnosis: A Systematic Review of ADHD in Adult Women', 'Attoe & Climie', 2023, 'Systematic review', 'Adult women; eight included studies');
const emotional = pubmed('32164655', 'Emotion Dysregulation in Adults With ADHD', 'Beheshti et al.', 2020, 'Meta-analysis', 'Mixed adult samples; 13 studies, 2,535 participants');
const adultOverview = {
  url:'https://www.nimh.nih.gov/health/publications/adhd-what-you-need-to-know',
  title:'ADHD in Adults: 4 Things to Know', authors:'National Institute of Mental Health', year:null, type:'Clinical education', scope:'Adults; not an individual research study'
};
const reward = pubmed('29806533', 'ADHD and the Choice of Small Immediate Over Larger Delayed Rewards', 'Marx et al.', 2021, 'Meta-analysis', 'Mixed samples; 37 group comparisons, 3,763 participants');
const depression = {
  url:'https://www.nimh.nih.gov/health/publications/depression',
  title:'Depression', authors:'National Institute of Mental Health', year:null, type:'Clinical education', scope:'General population; not specific to ADHD'
};

export const ADHD_MICRO_LESSONS = [
  {
    id:'emotion-regulation', group:'Emotions', title:'Emotional Dysregulation',
    level:'Well-supported association',
    meaning:'Emotional regulation is the ability to manage the intensity, duration, and expression of feelings. With ADHD, some people react more strongly or take longer to settle after frustration, excitement, or hurt.',
    example:'A small misunderstanding at work might linger long after the conversation ends, even when you understand it logically.',
    research:'A 2020 meta-analysis found substantially greater emotion-regulation difficulties in adults with ADHD than comparison groups. A consensus on girls and women also describes emotional lability and internalized distress.',
    nuance:'This is associated with ADHD but is not required for diagnosis, and similar difficulties occur in other conditions. The meta-analysis was not women-only.',
    reflection:'What helps me feel settled enough to respond rather than react?',
    sources:[emotional,consensus]
  },
  {
    id:'rejection', group:'Emotions', title:'Rejection Sensitivity (RSD)',
    level:'Descriptive term; limited direct evidence',
    meaning:'Rejection sensitive dysphoria (RSD) describes intense distress following real or perceived criticism, rejection, or failure. Dysphoria means an unpleasant emotional state. RSD is not a standalone recognized diagnosis or an established ADHD criterion.',
    example:'A short message or changed tone may feel like evidence that someone is disappointed, even when its meaning is unclear.',
    research:'A review of adult women with ADHD described social exclusion, low self-worth, and relationship difficulties. It did not establish RSD as a distinct disorder; evidence for that specific label is limited.',
    nuance:'Rejection may be real, perceived, or both. ADHD does not explain every relationship difficulty, and the strength of distress does not establish someone’s intent.',
    reflection:'What was actually communicated, and what am I interpreting? I can leave uncertainty unresolved.',
    sources:[dx,{url:'https://my.clevelandclinic.org/health/diseases/24099-rejection-sensitive-dysphoria-rsd',title:'Rejection Sensitive Dysphoria (RSD)',authors:'Cleveland Clinic',year:null,type:'Clinical education',scope:'Descriptive clinical overview; not a validation study'}]
  },
  {
    id:'reward-anticipation', group:'Motivation', title:'When the Reward Feels Too Far Away',
    level:'Research-supported group differences',
    meaning:'Reward anticipation is the motivation that comes from expecting something worthwhile. ADHD research finds differences in how anticipated rewards influence behavior. This is not the same as having no dopamine or being unable to feel pleasure.',
    example:'A creative project feels compelling right away, while finishing laundry feels unrewarding even though a clean home matters.',
    research:'An fMRI meta-analysis found lower average activity in the ventral striatum during reward anticipation in ADHD groups. This brain region participates in learning, motivation, and reward prediction.',
    nuance:'The studies were limited and measured group averages, not an individual’s dopamine level. Women-specific findings remain sparse.',
    reflection:'Could the next little step have a clear, immediate payoff, such as seeing one finished part?',
    sources:[pubmed('23928090','Ventral-Striatal Responsiveness During Reward Anticipation in ADHD','Plichta & Scheres',2014,'fMRI meta-analysis','ADHD samples; not women-specific'),reward]
  },
  {
    id:'anhedonia', group:'Emotions', title:'Anhedonia: When Enjoyable Things Feel Flat',
    level:'Important distinction; not an ADHD diagnostic criterion',
    meaning:'Anhedonia means reduced interest or pleasure in things that ordinarily feel enjoyable. It differs from struggling to begin a boring task and from dysphoria, which describes unpleasant mood.',
    example:'It is one thing to put off folding clothes; it is different to find favorite hobbies, food, and time with friends consistently less enjoyable than before.',
    research:'Depression guidance identifies loss of interest or pleasure as an important symptom. Research on hedonic responsiveness also explores overlap between ADHD and depressive symptoms, but cannot establish what caused either condition.',
    nuance:'Persistent or new loss of pleasure deserves a conversation with a healthcare professional, rather than assuming it is ADHD. Medication, sleep, stress, and other conditions may matter.',
    reflection:'Is the difficulty mainly getting started, or does the activity still feel flat once I begin?',
    sources:[depression,{url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4196856/',title:'ADHD and Depressive Symptoms: The Role of Hedonic Responsivity',authors:'Meinzer et al.',year:2012,type:'Cross-sectional study',scope:'Nonclinical college student sample; self-reported symptoms'}]
  },
  {
    id:'masking', group:'ADHD in Women', title:'Masking and the Hidden Cost of Coping',
    level:'Women-focused research',
    meaning:'Masking can mean hiding difficulties or relying on compensatory strategies to meet expectations. A person may appear highly organized while spending considerable energy maintaining that appearance.',
    example:'A polished deliverable might require excessive reminders, late-night catchup, or much more effort than anyone realizes.',
    research:'A 2020 expert consensus emphasized compensatory behaviors as a reason ADHD can be missed in girls and women. Interviews with six apparently well-functioning women in 2026 described hidden struggles despite education and employment.',
    nuance:'The small interview study included only three women with formally diagnosed ADHD, so it offers insight into experiences rather than a population estimate.',
    reflection:'Which systems actually support me, and which mainly keep others from noticing I am struggling?',
    sources:[consensus,pubmed('43073822','ADHD Diagnosis Among Apparently Well-Functioning Women','Bjerrum-Søholm et al.',2026,'Qualitative interviews','Six women; three formally diagnosed')]
  },
  {
    id:'task-initiation', group:'Executive Function', title:'Task Initiation and ADHD Paralysis',
    level:'Established functional difficulty; informal label',
    meaning:'Task initiation is moving from intending to do something to actually starting it. “ADHD paralysis” is an informal description of feeling stuck, not a distinct medical condition.',
    example:'You know the report or laundry needs doing, yet choosing where to start becomes an unexpected obstacle.',
    research:'NIMH identifies organization, procrastination, and completing projects as common adult ADHD challenges. A randomized trial of ADHD-focused cognitive behavioral therapy found improvement in adults with persistent symptoms while receiving medication.',
    nuance:'Difficulty starting can also arise from fatigue, anxiety, low mood, or unclear instructions. There is no single mechanism that explains everyone.',
    reflection:'What is one concrete action I can take without planning the entire task?',
    sources:[adultOverview,pubmed('20736471','CBT vs. Relaxation With Educational Support for Medication-Treated Adults With ADHD','Safren et al.',2010,'Randomized controlled trial','Adults with persistent ADHD symptoms on medication')]
  },
  {
    id:'delay', group:'Motivation', title:'Delay Aversion and Immediate Rewards',
    level:'Research-supported group differences',
    meaning:'Delay discounting describes how a reward can lose subjective value when it is further away. Delay aversion describes discomfort with waiting. Both can shape choices without implying lack of ambition or care.',
    example:'Checking a notification gives an immediate payoff, while the benefit of finishing a long spreadsheet is distant.',
    research:'A 2021 meta-analysis found that participants with ADHD more often chose smaller, sooner rewards over larger, later ones across two kinds of choice tasks.',
    nuance:'Experimental tasks do not explain every real-world decision, and the studies did not establish a universal pattern for women.',
    reflection:'Could I divide a long project into shorter milestones with visible progress?',
    sources:[reward,adultOverview]
  },
  {
    id:'time', group:'Executive Function', title:'Time Perception and Time Blindness',
    level:'Research-supported association; informal label',
    meaning:'Time perception involves sensing how much time has passed and anticipating how long activities might take. “Time blindness” is a shorthand for everyday difficulty with timing, not a formal diagnostic term.',
    example:'A five-minute task becomes 30 minutes, or getting ready takes longer than it felt like it would.',
    research:'A 2024 meta-analysis across the lifespan found average differences in time perception in ADHD groups, with age and other factors influencing results.',
    nuance:'Laboratory timing and long-term scheduling are not identical, and individual accuracy varies.',
    reflection:'For one everyday task, compare a rough estimate with the actual time without judging the result.',
    sources:[pubmed('38145491','Time-Perception Deficits in ADHD','Metcalfe et al.',2024,'Systematic review and meta-analysis','Mixed ages, including adults'),adultOverview]
  },
  {
    id:'cycle', group:'ADHD in Women', title:'Hormones, Menstrual Cycles, and ADHD',
    level:'Emerging women-focused evidence',
    meaning:'Hormonal fluctuations may interact with attention, mood, and executive functioning. Some people report their ADHD symptoms becoming more noticeable around certain parts of the menstrual cycle.',
    example:'A familiar task may feel unusually demanding on some days despite the same routine and workload.',
    research:'A 2025 systematic review of 11 studies found suggestive links between sex hormones and ADHD symptoms, especially during puberty and menstrual cycles. A 2018 study tracked daily hormones and ADHD symptoms in 32 young women.',
    nuance:'Samples were small and methods varied. There is no single expected pattern, and these studies do not establish a schedule for changing medication.',
    reflection:'If useful, notice broad patterns over time and share them with a clinician rather than interpreting every difficult day as hormonal.',
    sources:[pubmed('40251875','ADHD and Sex Hormones in Females','Osianlis et al.',2025,'Systematic review','Women and people assigned female at birth; 11 studies'),pubmed('29197795','Reproductive Steroids and ADHD Symptoms Across the Menstrual Cycle','Roberts et al.',2018,'Daily observational study','32 regularly cycling young women')]
  },
  {
    id:'hyperfocus', group:'Attention', title:'Hyperfocus and Difficulty Switching Tasks',
    level:'Emerging research; informal label',
    meaning:'Hyperfocus describes periods of unusually absorbed attention, including difficulty disengaging. Having trouble regulating attention does not mean being unable to concentrate on anything.',
    example:'You become so absorbed in a coding problem or creative hobby that an intended break disappears.',
    research:'Two adult questionnaire samples in a 2019 study found that people reporting more ADHD symptoms also reported more episodes of intense focus across activities.',
    nuance:'Self-reported associations do not establish hyperfocus as a required or unique ADHD feature. Deep concentration is also common without ADHD.',
    reflection:'What external cue can help me notice when it is time to switch, without losing my place?',
    sources:[pubmed('30267329','Living “in the Zone”: Hyperfocus in Adult ADHD','Hupfeld et al.',2019,'Questionnaire study','Adult pilot and replication samples; mixed sex')]
  },
  {
    id:'working-memory', group:'Executive Function', title:'Working Memory and Losing Your Place',
    level:'Research-supported group differences',
    meaning:'Working memory temporarily holds and manipulates information while you use it. Differences in this ability can make multi-step tasks, interruptions, and mental organization more demanding.',
    example:'You leave your desk to get something, answer a question along the way, and suddenly cannot remember why you stood up.',
    research:'A review combining 38 studies found moderate average differences in both verbal and visual-spatial working memory in adults with ADHD.',
    nuance:'Not every person with ADHD has measurable working-memory difficulties. Forgetfulness can also be affected by sleep, stress, and other factors.',
    reflection:'What could I write down or leave visible so I do not have to hold it all in my head?',
    sources:[pubmed('23688211','ADHD and Working Memory in Adults','Alderson et al.',2013,'Meta-analysis','Mixed adult samples; 38 studies'),adultOverview]
  },
  {
    id:'sleep', group:'Everyday Function', title:'Sleep, Restlessness, and Attention',
    level:'Research-supported association',
    meaning:'Attention, energy, and emotion regulation can be affected by sleep. Some adults with ADHD report difficulty settling at night or maintaining a regular sleep schedule.',
    example:'You have time to sleep but feel pulled toward one more interesting activity, or you wake feeling less rested than expected.',
    research:'A 2018 meta-analysis of 13 studies found consistent differences in subjective sleep measures, some actigraphy differences, and no reliable polysomnography differences in the studies available.',
    nuance:'Sleep difficulties can also resemble or worsen ADHD symptoms. The study does not identify the cause of any individual’s sleep problem.',
    reflection:'What helps me transition away from stimulating activities at the end of the day?',
    sources:[pubmed('29477617','Sleep in Adults With ADHD','Díaz-Román et al.',2018,'Systematic review and meta-analysis','Adult samples; 13 studies'),adultOverview]
  },
  {
    id:'late-diagnosis', group:'ADHD in Women', title:'Why ADHD Can Be Missed in Women',
    level:'Women-focused research',
    meaning:'ADHD can include inattentive symptoms, internal restlessness, or compensatory habits rather than outward disruption alone. These experiences can be less obvious to teachers, families, or clinicians.',
    example:'A person may maintain good grades or perform well at work while struggling privately with planning, daily chores, or exhaustion.',
    research:'An eight-study systematic review examined the social and emotional effects of late identification in adult women. A 2025 mixed-methods investigation interviewed 14 women diagnosed as adults and described both validation and barriers to care.',
    nuance:'There is no single female presentation, and clinical diagnosis requires developmental history and impairment, not just recognition of a relatable trait.',
    reflection:'Are there experiences I previously attributed only to character or effort that are worth discussing in context?',
    sources:[dx,pubmed('39588653','Adult Diagnosis of ADHD in Women','Babinski & Libsack',2025,'Mixed-methods study','14 women diagnosed in adulthood'),consensus]
  },
  {
    id:'relationships', group:'ADHD in Women', title:'Self-Compassion, Shame, and Relationships',
    level:'Women-focused qualitative and review evidence',
    meaning:'Living with difficulty that others do not see can affect self-esteem, communication, and relationships. Understanding a pattern can support self-compassion without excusing harmful behavior.',
    example:'After forgetting a commitment or struggling with a conversation, it can be easy to turn a specific mistake into a judgment about your entire character.',
    research:'The 2023 review of adult women identified social-emotional wellbeing and self-acceptance after diagnosis as recurring themes. In 2025, women in focus groups described validation alongside practical barriers and stigma.',
    nuance:'These studies offer accounts of lived experience, not a guarantee of how anyone will feel after diagnosis. Relationships have many influences beyond ADHD.',
    reflection:'What would I say to a friend who was dealing with this same challenge?',
    sources:[dx,pubmed('39588653','Adult Diagnosis of ADHD in Women','Babinski & Libsack',2025,'Mixed-methods study','14 adult-diagnosed women')]
  },
  {
    id:'impulse', group:'Motivation', title:'Impulsivity, Novelty, and Buying',
    level:'Research-supported association',
    meaning:'Impulsivity can make it harder to pause between wanting something and acting on it. Novelty and immediate enjoyment may be compelling, particularly when a decision is easy to make quickly.',
    example:'Browsing a new item can feel exciting even when the item itself does not solve a real need.',
    research:'A 2020 community study linked elevated ADHD symptoms with more reported impulsive buying and spontaneous or avoidant financial decision styles.',
    nuance:'The research relies in part on self-report and cannot establish why any particular purchase happened. Shopping behavior is not an ADHD diagnosis.',
    reflection:'What need or feeling am I hoping this purchase will address? Would waiting give me more information?',
    sources:[pubmed('33044961','Financial Decision-Making in Adults With and Without Current ADHD Symptoms','Bangma et al.',2020,'Cross-sectional community study','Adults; not women-specific'),reward]
  },
  {
    id:'audhd',group:'Autism & AuDHD',title:'When ADHD and Autism Co-occur',level:'Expert consensus',
    meaning:'Autism and ADHD can co-occur. Some characteristics overlap, while the two conditions have distinct diagnostic criteria.',
    example:'A person may seek novelty while also relying on predictable plans. Those needs can coexist without indicating a diagnosis on their own.',
    research:'An expert consensus describes the need to consider both developmental histories, functional effects, and possible co-occurring conditions.',
    nuance:'AuDHD is informal shorthand; neither a list of relatable traits nor a combined questionnaire can diagnose it.',
    reflection:'Which experiences have been present since childhood, and how do they affect different areas of life?',
    sources:[pubmed('32448170','Guidance for Identification and Treatment of Individuals with ADHD and Autism Spectrum Disorder','Young et al.',2020,'Expert consensus','Children and adults with co-occurring ADHD and autism')]
  },
  {
    id:'autistic-masking',group:'Autism & AuDHD',title:'Camouflaging and Social Energy',level:'Validation study',
    meaning:'Camouflaging can include hiding, compensating for, or adjusting behaviors in social settings. People may do this consciously or automatically.',
    example:'Someone may prepare conversation scripts and feel tired afterward, even if the interaction appears effortless.',
    research:'The CAT-Q validation study developed a measure of self-reported social camouflaging in autistic and non-autistic adults.',
    nuance:'Camouflaging is not unique to autism, and the CAT-Q is not a diagnostic test.',
    reflection:'When does managing social expectations take effort, and what helps me recover?',
    sources:[{url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6394586/',title:'Development and Validation of the Camouflaging Autistic Traits Questionnaire',authors:'Hull et al.',year:2019,type:'Validation study',scope:'Autistic and non-autistic adults'}]
  },
  {
    id:'audhd-women',group:'Autism & AuDHD',title:'Late Recognition in Women',level:'Women-focused qualitative evidence',
    meaning:'Some people recognize autism and ADHD in adulthood after years of compensating or being understood through only one diagnosis.',
    example:'A person might find that a previous explanation describes attention difficulties but not all of their sensory or social experiences.',
    research:'A qualitative study explored the experiences of six women who received both diagnoses in adulthood.',
    nuance:'This small study provides individual perspectives, not population prevalence estimates or a template for every woman.',
    reflection:'What parts of my experience remain difficult to explain, and what examples would help a clinician understand them?',
    sources:[pubmed('39025117','Experiences of Women Diagnosed with Autism and ADHD in Adulthood','Qualitative research team',2024,'Qualitative study','Six late-diagnosed women')]
  }
];

export const ADHD_LESSON_EPOCH = '2026-12-20';
export function dailyADHDLesson(date) {
  const start = Date.parse(ADHD_LESSON_EPOCH+'T00:00:00Z');
  const value = typeof date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(date+'T00:00:00Z') : NaN;
  const offset = Number.isFinite(value)?Math.floor((value-start)/86400000):0;
  const index = ((offset%ADHD_MICRO_LESSONS.length)+ADHD_MICRO_LESSONS.length)%ADHD_MICRO_LESSONS.length;
  return ADHD_MICRO_LESSONS[index];
}

export function researchBookmark(source) {
  return { title:source.title,headline:source.title,url:source.url,source:source.authors+(source.year?' · '+source.year:''),category:'ADHD',priority:'learning',kind:'article',manual:true,summary:source.type+' · '+source.scope };
}
