
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

// PUBLICATION SETTINGS

const publication = {
  name: 'The Ti Times',
  author: 'Tiana Schwarz',
  location: 'Colorado Springs, CO',
  established: 2026,
  subtitle: 'A personal collection of news, research, and interests.',
  timezone: 'America/Denver'
};

// PERSONAL LINKS
// Add your public profile URLs when available.

const socialLinks = [
  {
    name: 'Instagram',
    url: 'https://www.instagram.com/tischwarz/'
  },
  {
    name: 'Substack',
    url: ''
  },
  {
    name: 'VSCO',
    url: ''
  },
  {
    name: 'GitHub',
    url: 'https://github.com/track001'
  },
  {
    name: 'Portfolio',
    url: 'https://track001.github.io/tiana-schwarz-portfolio/'
  },
  {
    name: 'Linktree',
    url: ''
  }
];

// NEWSPAPER SECTIONS

const sections = [
  'Front Page',
  'Cybersecurity',
  'Space & Defense',
  'Technology',
  'Computer Science',
  'Climbing',
  'Following',
  'Study Desk',
  'My Desk'
];

// READING DIRECTORY
// These are topic descriptions, not live news articles.
// Automated news collection will replace this directory
// with dated articles and ongoing story updates.

const stories = [
  {
    category: 'Cybersecurity',
    title: 'Cyberattacks & Security Incidents',
    description:
      'Recent and ongoing breaches, ransomware campaigns, state-sponsored activity, incident investigations and their broader implications.',
    source: 'The Record',
    url: 'https://therecord.media/'
  },
  {
    category: 'Cybersecurity',
    title: 'Vulnerabilities & Active Exploitation',
    description:
      'Newly disclosed CVEs, actively exploited vulnerabilities, security advisories and available mitigations.',
    source: 'CISA',
    url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog'
  },
  {
    category: 'Cybersecurity',
    title: 'Threat Intelligence & Security Research',
    description:
      'Threat actor activity, malware analysis, attack techniques, reverse engineering and defensive security research.',
    source: 'MITRE ATT&CK',
    url: 'https://attack.mitre.org/'
  },
  {
    category: 'Space & Defense',
    title: 'Space Systems & Operations',
    description:
      'Satellite communications, orbital operations, space domain awareness and developments in commercial and military space systems.',
    source: 'SpaceNews',
    url: 'https://spacenews.com/'
  },
  {
    category: 'Space & Defense',
    title: 'Defense Technology',
    description:
      'Publicly reported developments in defense engineering, communications infrastructure, cybersecurity and emerging capabilities.',
    source: 'Defense News',
    url: 'https://www.defensenews.com/'
  },
  {
    category: 'Space & Defense',
    title: 'Space Exploration & Research',
    description:
      'Scientific missions, launch activity, aerospace engineering and research beyond Earth.',
    source: 'NASA',
    url: 'https://www.nasa.gov/news/'
  },
  {
    category: 'Technology',
    title: 'Semiconductors & Computing',
    description:
      'GPU architectures, semiconductor manufacturing, processor design, data centers and high-performance computing.',
    source: 'IEEE Spectrum',
    url: 'https://spectrum.ieee.org/'
  },
  {
    category: 'Technology',
    title: 'NVIDIA & AI Infrastructure',
    description:
      'GPU development, CUDA, accelerator architectures, enterprise computing and the infrastructure supporting artificial intelligence.',
    source: 'NVIDIA',
    url: 'https://blogs.nvidia.com/'
  },
  {
    category: 'Technology',
    title: 'Artificial Intelligence',
    description:
      'Model releases, technical research, practical applications, limitations and developments across the AI industry.',
    source: 'arXiv',
    url: 'https://arxiv.org/list/cs.AI/recent'
  },
  {
    category: 'Technology',
    title: 'Consumer & Enterprise Technology',
    description:
      'Hardware releases, operating systems, cloud computing, product development and major technology companies.',
    source: 'Ars Technica',
    url: 'https://arstechnica.com/'
  },
  {
    category: 'Computer Science',
    title: 'Software Engineering',
    description:
      'Programming languages, software architecture, development tools, automation and open-source projects.',
    source: 'Hacker News',
    url: 'https://news.ycombinator.com/'
  },
  {
    category: 'Computer Science',
    title: 'Computer Science Research',
    description:
      'Research in algorithms, distributed systems, networking, computer architecture and theoretical computer science.',
    source: 'arXiv',
    url: 'https://arxiv.org/list/cs/recent'
  },
  {
    category: 'Computer Science',
    title: 'Open Source',
    description:
      'Interesting repositories, developer tools, independent projects and emerging software.',
    source: 'GitHub Trending',
    url: 'https://github.com/trending'
  },
  {
    category: 'Climbing',
    title: 'Competition Climbing',
    description:
      'International competitions, athlete performances, competition formats and developments in competitive climbing.',
    source: 'IFSC',
    url: 'https://www.ifsc-climbing.org/'
  },
  {
    category: 'Climbing',
    title: 'USA Climbing',
    description:
      'Domestic competitions, youth climbing, collegiate climbing, national events and organizational updates.',
    source: 'USA Climbing',
    url: 'https://usaclimbing.org/'
  },
  {
    category: 'Climbing',
    title: 'Routesetting, Training & Climbing Research',
    description:
      'Movement, training methodology, injury prevention, routesetting practices and developments in climbing equipment and technology.',
    source: 'Climbing',
    url: 'https://www.climbing.com/'
  }
];

// ONGOING DEVELOPMENTS
// Official sources for companies and subjects to follow.

const following = [
  {
    name: 'NVIDIA',
    industry: 'Semiconductors',
    description: 'GPU architectures, CUDA and AI infrastructure.',
    url: 'https://blogs.nvidia.com/'
  },
  {
    name: 'AMD',
    industry: 'Semiconductors',
    description: 'CPU and GPU architectures, accelerators and enterprise computing.',
    url: 'https://www.amd.com/en/newsroom.html'
  },
  {
    name: 'Intel',
    industry: 'Semiconductors',
    description: 'Processor development, fabrication and semiconductor manufacturing.',
    url: 'https://newsroom.intel.com/'
  },
  {
    name: 'TSMC',
    industry: 'Semiconductor Manufacturing',
    description: 'Fabrication processes, advanced packaging and global chip production.',
    url: 'https://pr.tsmc.com/english'
  },
  {
    name: 'ASML',
    industry: 'Semiconductor Manufacturing',
    description: 'Lithography systems and semiconductor manufacturing technology.',
    url: 'https://www.asml.com/en/news'
  },
  {
    name: 'Microsoft',
    industry: 'Software & Cloud',
    description: 'Azure, Windows, enterprise security and software development.',
    url: 'https://blogs.microsoft.com/'
  },
  {
    name: 'Google',
    industry: 'Software & AI',
    description: 'Cloud infrastructure, research, AI and computing.',
    url: 'https://blog.google/'
  },
  {
    name: 'Apple',
    industry: 'Consumer Technology',
    description: 'Apple Silicon, hardware, operating systems and privacy.',
    url: 'https://www.apple.com/newsroom/'
  },
  {
    name: 'OpenAI',
    industry: 'Artificial Intelligence',
    description: 'Model development, AI research and applications.',
    url: 'https://openai.com/news/'
  },
  {
    name: 'Anthropic',
    industry: 'Artificial Intelligence',
    description: 'Language models, interpretability and AI safety research.',
    url: 'https://www.anthropic.com/news'
  },
  {
    name: 'SpaceX',
    industry: 'Aerospace',
    description: 'Launch systems, satellite communications and spacecraft development.',
    url: 'https://www.spacex.com/updates/'
  },
  {
    name: 'CISA',
    industry: 'Cybersecurity',
    description: 'Security advisories, exploited vulnerabilities and infrastructure security.',
    url: 'https://www.cisa.gov/news-events'
  },
  {
    name: 'MITRE',
    industry: 'Cybersecurity Research',
    description: 'Adversary techniques, threat modeling and defensive frameworks.',
    url: 'https://attack.mitre.org/'
  },
  {
    name: 'NASA',
    industry: 'Space Research',
    description: 'Scientific missions, aerospace research and space exploration.',
    url: 'https://www.nasa.gov/news/'
  }
];

// CERTIFICATION QUESTION BANK

const questions = [
  {
    certification: 'Security+',
    domain: 'Identity and Access Management',
    question:
      'Which principle ensures that a user receives only the permissions necessary to perform their assigned duties?',
    options: [
      'Defense in depth',
      'Least privilege',
      'Separation of duties',
      'Implicit trust'
    ],
    correct: 1,
    explanation:
      'Least privilege limits users, applications and processes to the minimum permissions required to perform authorized functions.'
  },
  {
    certification: 'Security+',
    domain: 'Cryptography and PKI',
    question:
      'Which mechanism allows a client to check the revocation status of a digital certificate without downloading an entire certificate revocation list?',
    options: [
      'OCSP',
      'AES',
      'LDAP',
      'Diffie-Hellman'
    ],
    correct: 0,
    explanation:
      'The Online Certificate Status Protocol allows clients to request the revocation status of individual certificates.'
  },
  {
    certification: 'CISSP',
    domain: 'Security and Risk Management',
    question:
      'An organization purchases cybersecurity insurance to reduce the financial impact of a potential breach. Which risk treatment is being applied?',
    options: [
      'Risk avoidance',
      'Risk acceptance',
      'Risk transfer',
      'Risk mitigation'
    ],
    correct: 2,
    explanation:
      'Risk transfer shifts some financial consequences of a risk to another party. Insurance does not eliminate the underlying security risk.'
  },
  {
    certification: 'Security+',
    domain: 'Security Operations',
    question:
      'Which technology aggregates security logs from multiple systems and correlates events to identify potential threats?',
    options: [
      'NAT',
      'SIEM',
      'DNSSEC',
      'RAID'
    ],
    correct: 1,
    explanation:
      'Security Information and Event Management platforms aggregate, normalize and correlate security events across multiple sources.'
  },
  {
    certification: 'CISSP',
    domain: 'Security Architecture and Engineering',
    question:
      'Which security model is primarily concerned with preserving confidentiality?',
    options: [
      'Biba',
      'Clark-Wilson',
      'Bell-LaPadula',
      'Brewer-Nash'
    ],
    correct: 2,
    explanation:
      'Bell-LaPadula protects confidentiality through information flow restrictions commonly summarized as no read up and no write down.'
  },
  {
    certification: 'Security+',
    domain: 'Threats and Vulnerabilities',
    question:
      'An attacker obtains valid credentials and uses them to access additional systems within a compromised network. What is this activity called?',
    options: [
      'Lateral movement',
      'Data masking',
      'Network segmentation',
      'Sandboxing'
    ],
    correct: 0,
    explanation:
      'Lateral movement describes techniques used to access and control additional systems within an environment after initial compromise.'
  }
];

// LOCAL STORAGE HELPERS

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
    // The application remains usable if storage is unavailable.
  }
}

// REUSABLE ARTICLE COMPONENT

function StoryCard({ story }) {
  return (
    <article>
      <small>{story.category}</small>
      <h2>{story.title}</h2>
      <p>{story.description}</p>

      <a
        href={story.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {story.source} ↗
      </a>
    </article>
  );
}

// MAIN APPLICATION

function App() {
  const [section, setSection] = useState('Front Page');

  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState(null);

  const [tasks, setTasks] = useState(() =>
    loadLocal('ti-tasks', [])
  );

  const [task, setTask] = useState('');

  const [notes, setNotes] = useState(() =>
    loadLocal('ti-notes', '')
  );

  const [savedSources, setSavedSources] = useState(() =>
    loadLocal('ti-saved-sources', [])
  );

  const date = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: publication.timezone
  });

  const question = questions[questionIndex];

  function saveTasks(next) {
    setTasks(next);
    saveLocal('ti-tasks', next);
  }

  function addTask(e) {
    e.preventDefault();

    if (!task.trim()) return;

    saveTasks([
      ...tasks,
      {
        id: Date.now(),
        text: task.trim(),
        done: false
      }
    ]);

    setTask('');
  }

  function toggleSource(name) {
    const next = savedSources.includes(name)
      ? savedSources.filter(item => item !== name)
      : [...savedSources, name];

    setSavedSources(next);
    saveLocal('ti-saved-sources', next);
  }

  function nextQuestion() {
    setQuestionIndex(
      (questionIndex + 1) % questions.length
    );

    setAnswer(null);
  }

  function previousQuestion() {
    setQuestionIndex(
      (questionIndex - 1 + questions.length)
      % questions.length
    );

    setAnswer(null);
  }

  const completedTasks = tasks.filter(t => t.done).length;

  const featuredStories = [
    stories[0],
    stories[1],
    stories[3],
    stories[6],
    stories[7],
    stories[10],
    stories[11],
    stories[13]
  ];

  const displayedStories =
    section === 'Front Page'
      ? featuredStories
      : stories.filter(story => story.category === section);

  const orderedSources = [...following].sort(
    (a, b) =>
      Number(savedSources.includes(b.name)) -
      Number(savedSources.includes(a.name))
  );

  return (
    <main className="newspaper">

      {/* MASTHEAD */}

      <div className="edition">
        <span>EST. {publication.established}</span>
        <span>{publication.location.toUpperCase()}</span>
        <span>VOL. 1 · 2026</span>
      </div>

      <header>
        <h1>{publication.name}</h1>

        {publication.subtitle && (
          <p className="motto">
            {publication.subtitle}
          </p>
        )}

        <p className="byline">
          By {publication.author}
        </p>

        <div
          className="social-links"
          style={{
            display: 'flex',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: '20px',
            margin: '15px 0'
          }}
        >
          {socialLinks
            .filter(link => link.url)
            .map(link => (
              <a
                key={link.name}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.name} ↗
              </a>
            ))}
        </div>

        <div className="date">
          {date}
        </div>
      </header>

      {/* NAVIGATION */}

      <nav aria-label="Newspaper sections">
        {sections.map(item => (
          <button
            key={item}
            className={section === item ? 'active' : ''}
            aria-pressed={section === item}
            onClick={() => setSection(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      <div className="section-heading">
        <h2>{section}</h2>
        <span>NEWS, RESEARCH & NOTES</span>
      </div>

      {/* FRONT PAGE */}

      {section === 'Front Page' && (
        <>
          <div className="lead">
            <small>ABOUT THIS PROJECT</small>

            <h2>Notes from Ti</h2>

            <p>
              I started this project to keep up with
              things I find interesting, both in and
              outside of work. I wanted somewhere to
              collect what I was reading, revisit topics
              I wanted to understand better, and keep
              track of developments over time.
            </p>

            <p>
              The focus is primarily cybersecurity,
              computer science, space, technology,
              and climbing. Not everything here will
              be recent news, and that is intentional.
            </p>

            <small>
              Currently in development. Live news
              collection is not yet enabled.
            </small>
          </div>

          <div className="section-heading">
            <h2>Developments & Reading</h2>
            <span>TOPICS AND SOURCES</span>
          </div>
        </>
      )}

      {/* ARTICLE DIRECTORY */}

      {displayedStories.length > 0 && (
        <div className="stories">
          {displayedStories.map(story => (
            <StoryCard
              key={story.title}
              story={story}
            />
          ))}
        </div>
      )}

      {/* FOLLOWING */}

      {section === 'Following' && (
        <>
          <div className="lead">
            <h2>Companies & Organizations</h2>

            <p>
              Companies, organizations and research
              groups I want to keep up with over time.
              Star a source to keep it at the top of
              this page.
            </p>

            <small>
              {savedSources.length} starred sources
              · Saved on this device
            </small>
          </div>

          <div className="stories">
            {orderedSources.map(source => (
              <article key={source.name}>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px'
                  }}
                >
                  <small>{source.industry}</small>

                  <button
                    onClick={() => toggleSource(source.name)}
                    aria-label={
                      savedSources.includes(source.name)
                        ? `Unstar ${source.name}`
                        : `Star ${source.name}`
                    }
                    aria-pressed={
                      savedSources.includes(source.name)
                    }
                    style={{
                      fontSize: '20px',
                      padding: '4px 10px',
                      border: 'none'
                    }}
                  >
                    {savedSources.includes(source.name)
                      ? '★'
                      : '☆'}
                  </button>
                </div>

                <h2>{source.name}</h2>

                <p>{source.description}</p>

                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Official updates ↗
                </a>
              </article>
            ))}
          </div>
        </>
      )}

      {/* STUDY DESK */}

      {section === 'Study Desk' && (
        <article className="desk">

          <small>
            {question.certification} · {question.domain}
          </small>

          <h2>Certification Practice</h2>

          <p>
            Question {questionIndex + 1} of {questions.length}
          </p>

          <h3 style={{ lineHeight: '1.8' }}>
            {question.question}
          </h3>

          {question.options.map((option, i) => (
            <button
              key={option}
              className={
                'option ' +
                (answer === i ? 'selected' : '')
              }
              onClick={() => setAnswer(i)}
            >
              {String.fromCharCode(65 + i)}. {option}
            </button>
          ))}

          {answer !== null && (
            <div
              className="feedback"
              role="status"
            >
              <h3>
                {answer === question.correct
                  ? 'Correct'
                  : 'Incorrect'}
              </h3>

              <p>
                <strong>Answer: </strong>
                {question.options[question.correct]}
              </p>

              <p>{question.explanation}</p>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '10px',
              marginTop: '25px'
            }}
          >
            <button onClick={previousQuestion}>
              ← Previous
            </button>

            <button onClick={nextQuestion}>
              Next →
            </button>
          </div>

          <p>
            <small>
              Independent practice questions.
              Not official CompTIA or ISC2 exam content.
            </small>
          </p>
        </article>
      )}

      {/* MY DESK */}

      {section === 'My Desk' && (
        <article className="desk">

          <small>PERSONAL ORGANIZATION</small>

          <h2>Tasks</h2>

          <p>
            {completedTasks} of {tasks.length} completed
          </p>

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

          {tasks.length === 0 && (
            <p>No tasks added.</p>
          )}

          {tasks.map(t => (
            <div className="task" key={t.id}>

              <label>
                <input
                  type="checkbox"
                  checked={t.done}
                  onChange={() =>
                    saveTasks(
                      tasks.map(x =>
                        x.id === t.id
                          ? { ...x, done: !x.done }
                          : x
                      )
                    )
                  }
                />

                <span
                  style={{
                    textDecoration: t.done
                      ? 'line-through'
                      : 'none',
                    opacity: t.done ? 0.6 : 1
                  }}
                >
                  {t.text}
                </span>
              </label>

              <button
                aria-label={`Delete ${t.text}`}
                onClick={() =>
                  saveTasks(
                    tasks.filter(x => x.id !== t.id)
                  )
                }
              >
                ×
              </button>
            </div>
          ))}

          <div style={{ marginTop: '40px' }}>

            <h2>Personal Notes</h2>

            <textarea
              value={notes}
              onChange={e => {
                setNotes(e.target.value);
                saveLocal('ti-notes', e.target.value);
              }}
              placeholder="Things to remember, look into, or come back to..."
              aria-label="Personal notes"
              style={{
                width: '100%',
                minHeight: '180px',
                padding: '15px',
                border: '1px solid #bdb7aa',
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                fontSize: '14px',
                lineHeight: '1.8',
                resize: 'vertical'
              }}
            />

            <small>
              Notes and tasks are saved locally
              in this browser.
            </small>
          </div>

          <div style={{ marginTop: '40px' }}>

            <h2>Calendar</h2>

            <p>
              Direct Google Calendar and Google Tasks
              integration is planned.
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '20px'
              }}
            >
              <a
                href="https://calendar.google.com/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google Calendar ↗
              </a>

              <a
                href="https://tasks.google.com/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google Tasks ↗
              </a>
            </div>
          </div>

        </article>
      )}

      {/* FOOTER */}

      <footer>

        <p style={{ fontSize: '11px' }}>
          THE TI TIMES · {publication.author.toUpperCase()}
          {' · '}{publication.established}
        </p>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: '20px'
          }}
        >
          {socialLinks
            .filter(link => link.url)
            .map(link => (
              <a
                key={link.name}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.name}
              </a>
            ))}
        </div>

        <p
          style={{
            fontSize: '10px',
            opacity: 0.7,
            marginTop: '20px'
          }}
        >
          An independent personal project.
          Inspired by{' '}
          <a
            href="https://newspaper.karenx.com/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontSize: '10px' }}
          >
            The Morning Newspaper
          </a>
          {' '}by Karen X. Cheng.
        </p>

      </footer>

    </main>
  );
}

createRoot(
  document.getElementById('root')
).render(<App />);
