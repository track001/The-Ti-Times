import {displayTitle,displayProse} from './editorialTypography.js';

import React, { useState, useEffect } from 'react';
import { getAccountSnapshot, subscribeAccount, pairRows } from './accountStorage.js';
import {
  Shield, Clock, Download, Upload, ExternalLink
} from 'lucide-react';

const TIMEZONE = 'America/Denver';

export function timestamp(value) {
  if (!value) return 'Unavailable';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Unavailable';
  }

  return new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short'
  }).format(date);
}

function localDay() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const get = type =>
    parts.find(part => part.type === type)?.value;

  return Date.UTC(
    Number(get('year')),
    Number(get('month')) - 1,
    Number(get('day'))
  );
}

export function RenewalBanner() {
  const account = React.useSyncExternalStore(subscribeAccount, getAccountSnapshot);
  const owner = account.state === 'signed-in' && !account.diningOnly ? account.user?.id : null;
  const [record, setRecord] = useState(null);
  const [today, setToday] = useState(localDay);
  useEffect(() => {
    let active = true;
    setRecord(null);
    if (owner) {
      pairRows('newspaper_certification_tracker', '?select=title,issued_on,expires_on,renewal_method&limit=1')
        .then(rows => { if (active && rows?.length === 1) setRecord({ owner, data: rows[0] }); })
        .catch(() => { if (active) setRecord(null); });
    }
    return () => { active = false; };
  }, [owner]);
  useEffect(() => {
    if (!owner) return;
    const timer = setInterval(() => setToday(localDay()), 60000);
    return () => clearInterval(timer);
  }, [owner]);
  if (!owner || record?.owner !== owner) return null;
  const { title, issued_on: issued, expires_on: expiry, renewal_method: method } = record.data;
  if (!title || !method || !/^\d{4}-\d{2}-\d{2}$/.test(issued) || !/^\d{4}-\d{2}-\d{2}$/.test(expiry) || expiry <= issued) return null;
  const due = new Intl.DateTimeFormat('en-US', {dateStyle:'long',timeZone:'UTC'}).format(new Date(expiry+'T00:00:00Z'));

  const end = Date.parse(expiry + 'T00:00:00Z');
  const start = Date.parse(issued + 'T00:00:00Z');

  const remaining = Math.ceil(
    (end - today) / 86400000
  );

  const elapsed = Math.min(
    100,
    Math.max(0, (today - start) / (end - start) * 100)
  );

  const urgency = remaining <= 30
    ? 'critical'
    : remaining <= 90
      ? 'warning'
      : 'normal';

  return (
    <div className={'renewal-banner ' + urgency}>
      <div className="renewal-icon">
        <Shield size={27} />
      </div>

      <div className="renewal-content">
        <div className="eyebrow">
          CERTIFICATION TRACKER
        </div>

        <strong>{title}</strong>

        <p>
          Due {due} · {method}
        </p>

        <div className="progress-track">
          <div style={{ width: `${elapsed}%` }} />
        </div>

        <a
          href="https://www.comptia.org/continuing-education"
          target="_blank"
          rel="noopener noreferrer"
        >
          Renewal resources <ExternalLink size={12} />
        </a>
      </div>

      <div className="renewal-days">
        <strong>{Math.abs(remaining)}</strong>
        <span>
          {remaining < 0
            ? 'days overdue'
            : remaining === 0
              ? 'due today'
              : 'days remaining'}
        </span>
      </div>
    </div>
  );
}

export function FeedFreshness({ updated, feed }) {
  const latest = (feed || []).reduce((max, item) => {
    const value = Date.parse(item.published);
    return Number.isFinite(value)
      ? Math.max(max, value)
      : max;
  }, 0);

  const collected = Date.parse(updated);
  const stale = Number.isFinite(collected) &&
    Date.now() - collected > 14 * 3600000;

  return (
    <div className="feed-freshness">
      <span>
        <Clock size={14} />
        Last collected: {timestamp(updated)}
      </span>

      <span>
        Latest article:
        {' '}{latest ? timestamp(latest) : 'Unavailable'}
      </span>

      {stale && (
        <span className="stale-warning">
          Collection overdue
        </span>
      )}

      <a
        href="https://github.com/track001/The-Ti-Times/actions/workflows/update.yml"
        target="_blank"
        rel="noopener noreferrer"
      >
        Workflow history
      </a>
    </div>
  );
}

export function storyURLs(item) {
  return [
    item.url,
    ...(item.sources || []).map(source => source.url)
  ].filter(Boolean);
}

export function sameStory(a, b) {
  const urls = new Set(storyURLs(a));

  return storyURLs(b).some(url => urls.has(url));
}

// Compare source identity without modifying the original destination URL.
function coverageURL(value) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) return '';
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_.*|fbclid|gclid|mc_cid|mc_eid)$/i.test(key)) url.searchParams.delete(key);
    }
    url.searchParams.sort();
    return url.href.replace(/\/$/, '');
  } catch { return ''; }
}
function coverageText(value) {
  return String(value || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
export function additionalStorySources(item) {
  const seenURLs = new Set();
  const seenHeadlines = new Set();
  const unique = [];
  const identity = source => {
    const url = coverageURL(source.url);
    const publisher = String(source.source || '').trim() || (url ? new URL(url).hostname.replace(/^www\./, '') : '');
    const headline = coverageText(source.title);
    return {url, publisher, key: headline && publisher ? coverageText(publisher) + '|' + headline : ''};
  };
  const primary = identity(item);
  if (primary.url) seenURLs.add(primary.url);
  if (primary.key) seenHeadlines.add(primary.key);
  for (const source of Array.isArray(item.sources) ? item.sources : []) {
    if (!source || !source.title) continue;
    const {url, publisher, key} = identity(source);
    if (!url || seenURLs.has(url) || (key && seenHeadlines.has(key))) continue;
    seenURLs.add(url);
    if (key) seenHeadlines.add(key);
    unique.push({...source, publisher});
  }
  return unique;
}

export function StorySources({ item, embedded = false }) {
  const sources = additionalStorySources(item);
  if (!sources.length) return null;
  const label = `${sources.length} additional ${sources.length === 1 ? 'article' : 'articles'}`;
  const list = <ul className="story-source-list">
    {sources.map(source => (
      <li key={source.url}>
        <a href={source.url} target="_blank" rel="noopener noreferrer">
          <strong className="story-source-publisher">{source.publisher}</strong>
          <span className="story-source-headline">{displayTitle(source.title)}</span>
        </a>
      </li>
    ))}
  </ul>;
  return (
    <div className={`story-sources${embedded ? ' story-sources-embedded' : ''}`}>
      {embedded ? <>{list}</> : <details><summary>{label}</summary>{list}</details>}
    </div>
  );
}

export function ReadingBackup({ saved, onRestore }) {
  const [message, setMessage] = useState('');

  function exportReading() {
    const blob = new Blob(
      [JSON.stringify(saved, null, 2)],
      { type: 'application/json' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'ti-times-saved-reading.json';
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importReading(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      const incoming = JSON.parse(await file.text());

      if (!Array.isArray(incoming)) {
        throw new Error('Invalid format');
      }

      const valid = incoming.filter(item =>
        item &&
        typeof item.title === 'string' &&
        typeof item.url === 'string' &&
        /^https?:\/\//i.test(item.url)
      ).map(item => ({
        title: item.title,
        url: item.url,
        source: String(item.source || 'Imported article'),
        summary: String(item.summary || ''),
        published: String(item.published || ''),
        category: String(item.category || ''),
        priority: String(item.priority || 'informational'),
        sources: Array.isArray(item.sources)
          ? item.sources.filter(source =>
              source &&
              typeof source.url === 'string' &&
              /^https?:\/\//i.test(source.url)
            ).map(source => ({
              url: source.url,
              title: String(source.title || ''),
              source: String(source.source || '')
            }))
          : []
      }));

      const merged = [...saved];

      for (const item of valid) {
        if (!merged.some(existing =>
          sameStory(existing, item)
        )) {
          merged.push(item);
        }
      }

      onRestore(merged);

      setMessage(
        `${merged.length - saved.length} articles imported.`
      );
    } catch {
      setMessage('Unable to import this backup file.');
    }

    event.target.value = '';
  }

  return (
    <div className="panel reading-backup">
      <h3>Reading list backup</h3>

      <p>
        Saved articles persist through feed updates.
        Export a copy to transfer them to another browser.
      </p>

      <div className="backup-controls">
        <button onClick={exportReading}>
          <Download size={15} /> Export saved articles
        </button>

        <label className="import-button">
          <Upload size={15} /> Import backup
          <input
            type="file"
            accept=".json,application/json"
            onChange={importReading}
          />
        </label>
      </div>

      {message && <p role="status">{message}</p>}
    </div>
  );
}
