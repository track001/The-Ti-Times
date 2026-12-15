
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const sections = [
  'Front Page',
  'Cyber & Intelligence',
  'Space & Defense',
  'Technology',
  'Climbing',
  'Study Desk',
  'My Desk'
];

const stories = [
  {
    category: 'Cyber & Intelligence',
    title: 'The Cyber Brief',
    description: 'Vulnerabilities, threat intelligence, security advisories and developments across the cyber domain.',
    source: 'CISA',
    url: 'https://www.cisa.gov/news-events/cybersecurity-advisories'
  },
  {
    category: 'Space & Defense',
    title: 'Beyond the Atmosphere',
    description: 'Space operations, satellite systems, national security and aerospace developments.',
    source: 'SpaceNews',
    url: 'https://spacenews.com/'
  },
  {
    category: 'Technology',
    title: 'The Engineering Desk',
    description: 'Software engineering, artificial intelligence and emerging technologies.',
    source: 'Hacker News',
    url: 'https://news.ycombinator.com/'
  },
  {
    category: 'Climbing',
    title: 'Above the Ground',
    description: 'Competition climbing, routesetting, training and developments within the climbing community.',
    source: 'IFSC',
    url: 'https://www.ifsc-climbing.org/'
  }
];

function App() {
  const [section, setSection] = useState('Front Page');
  const [answer, setAnswer] = useState(null);
  const [tasks, setTasks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ti-tasks') || '[]');
    } catch {
      return [];
    }
  });
  const [task, setTask] = useState('');

  function saveTasks(next) {
    setTasks(next);
    localStorage.setItem('ti-tasks', JSON.stringify(next));
  }

  function addTask(e) {
    e.preventDefault();
    if (!task.trim()) return;
    saveTasks([...tasks, {
      id: Date.now(),
      text: task.trim(),
      done: false
    }]);
    setTask('');
  }

  const date = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/Denver'
  });

  return (
    <main className="newspaper">
      <div className="edition">
        <span>EST. 2026</span>
        <span>COLORADO SPRINGS, CO</span>
        <span>DEVELOPMENT EDITION</span>
      </div>

      <header>
        <h1>The Ti Times</h1>
        <p className="motto">
          Your world, before the world gets loud.
        </p>
        <div className="date">{date}</div>
      </header>

      <nav>
        {sections.map(item => (
          <button
            key={item}
            className={section === item ? 'active' : ''}
            onClick={() => setSection(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      <div className="section-heading">
        <h2>{section}</h2>
        <span>PERSONAL MORNING NEWSPAPER</span>
      </div>

      {section === 'Front Page' && (
        <div className="lead">
          <small>FROM THE EDITOR</small>
          <h2>A quieter way to begin the day.</h2>
          <p>
            A curated space for curiosity, professional
            growth and the things worth paying attention to.
          </p>
          <small>
            Preview edition. Live news feeds are not yet connected.
          </small>
        </div>
      )}

      <div className="stories">
        {stories
          .filter(s =>
            section === 'Front Page' || s.category === section
          )
          .map(story => (
            <article key={story.title}>
              <small>{story.category}</small>
              <h2>{story.title}</h2>
              <p>{story.description}</p>
              <a href={story.url}
                 target="_blank"
                 rel="noreferrer">
                Explore {story.source} ↗
              </a>
            </article>
          ))}
      </div>

      {section === 'Study Desk' && (
        <article className="desk">
          <small>SECURITY+ / CISSP PRACTICE</small>
          <h2>Question of the Day</h2>
          <p>
            Which security principle ensures that a user
            receives only the permissions necessary to
            perform their assigned duties?
          </p>
          {[
            'Defense in depth',
            'Least privilege',
            'Separation of duties',
            'Implicit trust'
          ].map((option, i) => (
            <button
              className={'option ' +
                (answer === i ? 'selected' : '')}
              key={option}
              onClick={() => setAnswer(i)}
            >
              {option}
            </button>
          ))}
          {answer !== null && (
            <p className="feedback">
              {answer === 1
                ? 'Correct. Least privilege limits access to the minimum necessary permissions.'
                : 'Incorrect. Review the principle of least privilege and try again.'}
            </p>
          )}
        </article>
      )}

      {section === 'My Desk' && (
        <article className="desk">
          <small>PERSONAL ORGANIZATION</small>
          <h2>Today's Tasks</h2>
          <form onSubmit={addTask}>
            <input
              value={task}
              onChange={e => setTask(e.target.value)}
              placeholder="Add a task..."
            />
            <button type="submit">Add</button>
          </form>

          {tasks.map(t => (
            <div className="task" key={t.id}>
              <label>
                <input
                  type="checkbox"
                  checked={t.done}
                  onChange={() => saveTasks(tasks.map(x =>
                    x.id === t.id
                      ? {...x, done: !x.done}
                      : x
                  ))}
                />
                <span style={{
                  textDecoration: t.done
                    ? 'line-through' : 'none'
                }}>
                  {t.text}
                </span>
              </label>
              <button onClick={() =>
                saveTasks(tasks.filter(x => x.id !== t.id))
              }>×</button>
            </div>
          ))}
          <small>
            Tasks are saved locally in your browser.
            Google Calendar integration is pending.
          </small>
        </article>
      )}

      <footer>
        THE TI TIMES · INDEPENDENTLY DEVELOPED · 2026
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
