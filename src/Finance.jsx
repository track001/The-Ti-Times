import {accountStorage,requireAccount,initializeAccount} from './accountStorage.js';

import React, { useState } from 'react';
import { TrendingUp, BookOpen, ExternalLink } from 'lucide-react';

const LESSONS = [
  {
    title: 'Income, expenses, and cash flow',
    concept: 'Cash flow is the difference between money coming in and money going out.',
    points: [
      'Income includes wages, interest, and other earnings.',
      'Fixed expenses recur at relatively predictable amounts.',
      'Positive cash flow creates room for saving and investing.'
    ],
    question: 'You earn $4,000 and spend $3,200 in one month. What is your net cash flow?',
    options: ['$800', '$3,200', '$7,200'],
    correct: 0,
    explanation: 'Income minus expenses equals $800.'
  },
  {
    title: 'Emergency funds',
    concept: 'An emergency fund is accessible savings reserved for unexpected expenses.',
    points: [
      'Liquidity matters more than investment returns for emergency savings.',
      'Unexpected medical bills, repairs and job loss can disrupt income.',
      'Emergency savings reduce reliance on high-interest debt.'
    ],
    question: 'What is the primary purpose of an emergency fund?',
    options: ['Maximize stock returns', 'Cover unexpected expenses', 'Increase credit utilization'],
    correct: 1,
    explanation: 'Emergency savings provide accessible financial protection.'
  },
  {
    title: 'Simple and compound interest',
    concept: 'Compound interest accumulates on both the original principal and previously earned interest.',
    points: [
      'Principal is the original amount.',
      'Interest rates describe the cost or return on money.',
      'Compounding can accelerate savings growth or debt accumulation.'
    ],
    question: '$1,000 grows by 10% annually. What is its value after two years?',
    options: ['$1,100', '$1,200', '$1,210'],
    correct: 2,
    explanation: '$1,000 × 1.10 × 1.10 = $1,210.'
  },
  {
    title: 'Understanding stocks',
    concept: 'A stock represents partial ownership in a publicly traded company.',
    points: [
      'Stock prices reflect supply, demand, and expectations.',
      'Shareholders may receive dividends.',
      'Stocks can lose value, including the entire investment.'
    ],
    question: 'What does owning a share of NVIDIA represent?',
    options: ['Partial ownership', 'A guaranteed loan repayment', 'A savings deposit'],
    correct: 0,
    explanation: 'A share represents an ownership interest in the company.'
  },
  {
    title: 'ETFs and diversification',
    concept: 'An exchange-traded fund is a fund that trades on an exchange and may hold multiple investments.',
    points: [
      'Broad-market ETFs can provide exposure to many companies.',
      'Some ETFs concentrate on one industry or asset.',
      'Expense ratios represent annual fund operating costs.'
    ],
    question: 'Which generally offers greater diversification?',
    options: ['One technology stock', 'A broad-market index ETF', 'Ten shares of one company'],
    correct: 1,
    explanation: 'Broad-market funds distribute exposure across many companies.'
  },
  {
    title: 'Bonds',
    concept: 'A bond represents money lent to a government, company or other issuer.',
    points: [
      'The issuer promises payments according to the bond terms.',
      'Existing fixed-rate bond prices generally fall when market rates rise.',
      'Credit risk and interest-rate risk affect bond values.'
    ],
    question: 'What are you generally doing when purchasing a bond?',
    options: ['Buying company ownership', 'Opening a checking account', 'Lending money to an issuer'],
    correct: 2,
    explanation: 'Bonds are debt instruments rather than ownership shares.'
  },
  {
    title: 'Market indices',
    concept: 'An index measures the performance of a defined collection of securities.',
    points: [
      'The S&P 500 tracks large US companies.',
      'The Nasdaq Composite includes many technology companies.',
      'The Dow Jones Industrial Average tracks 30 selected companies.'
    ],
    question: 'What does the S&P 500 primarily measure?',
    options: ['Large US company stock performance', 'Savings account interest', 'Federal government debt'],
    correct: 0,
    explanation: 'The index measures a collection of large US companies.'
  },
  {
    title: 'Market capitalization',
    concept: 'Market capitalization is the market value of a company’s outstanding shares.',
    points: [
      'Market cap equals share price multiplied by outstanding shares.',
      'A higher share price alone does not mean a larger company.',
      'Market cap changes as share prices change.'
    ],
    question: 'A company has 1 million shares priced at $50. What is its market cap?',
    options: ['$1 million', '$50 million', '$500 million'],
    correct: 1,
    explanation: '1,000,000 × $50 = $50 million.'
  },
  {
    title: 'Revenue, profit, and earnings',
    concept: 'Revenue measures business income before expenses. Profit measures what remains after applicable expenses.',
    points: [
      'Revenue growth does not guarantee profitability.',
      'Earnings reports describe financial performance.',
      'Guidance communicates management expectations.'
    ],
    question: 'A company earns $100 million in revenue and has $80 million in expenses. What remains?',
    options: ['$180 million', '$80 million', '$20 million'],
    correct: 2,
    explanation: 'Revenue minus expenses equals $20 million.'
  },
  {
    title: 'Price-to-earnings ratios',
    concept: 'The P/E ratio compares a company’s share price with earnings per share.',
    points: [
      'P/E can reflect expectations for future growth.',
      'Companies in different industries may have different typical ratios.',
      'P/E is not meaningful in the usual way when earnings are negative.'
    ],
    question: 'A stock costs $100 and earns $5 per share. What is its P/E ratio?',
    options: ['20', '5', '500'],
    correct: 0,
    explanation: '$100 divided by $5 equals 20.'
  },
  {
    title: 'Inflation',
    concept: 'Inflation describes a broad increase in prices over time.',
    points: [
      'Inflation reduces purchasing power.',
      'The Consumer Price Index tracks changes in consumer prices.',
      'Nominal investment returns differ from inflation-adjusted returns.'
    ],
    question: 'If prices rise while your income remains unchanged, what generally happens?',
    options: ['Purchasing power increases', 'Purchasing power decreases', 'Purchasing power doubles'],
    correct: 1,
    explanation: 'The same amount of money purchases fewer goods and services.'
  },
  {
    title: 'The Federal Reserve',
    concept: 'The Federal Reserve is the central bank of the United States.',
    points: [
      'Monetary policy influences borrowing conditions.',
      'Higher policy rates can increase borrowing costs.',
      'Markets respond to both decisions and expectations.'
    ],
    question: 'Which institution sets the target range for the federal funds rate?',
    options: ['SEC', 'NASDAQ', 'Federal Reserve'],
    correct: 2,
    explanation: 'The Federal Open Market Committee determines the target range.'
  },
  {
    title: 'Brokerage and retirement accounts',
    concept: 'An account determines how investments are held and taxed. It is not itself an investment.',
    points: [
      'Taxable brokerage accounts offer flexible investment access.',
      'Traditional and Roth IRAs have different tax treatment.',
      'Employer-sponsored 401(k) plans may include matching contributions.'
    ],
    question: 'Is a Roth IRA itself a stock?',
    options: ['No, it is an account', 'Yes', 'Only when the market rises'],
    correct: 0,
    explanation: 'A Roth IRA is a tax-advantaged account that can hold investments.'
  },
  {
    title: 'Volatility and risk',
    concept: 'Volatility measures how substantially investment prices fluctuate.',
    points: [
      'Volatility is not identical to permanent loss.',
      'Investment time horizons influence risk tolerance.',
      'Diversification can reduce company-specific risk.'
    ],
    question: 'What does increased volatility generally indicate?',
    options: ['Guaranteed profit', 'Larger price fluctuations', 'Guaranteed bankruptcy'],
    correct: 1,
    explanation: 'Volatility describes the magnitude of price movements.'
  },
  {
    title: 'Reading market news',
    concept: 'Market movements reflect changing expectations, not simply whether a headline sounds positive or negative.',
    points: [
      'Compare reported earnings with prior expectations.',
      'Distinguish company announcements from speculation.',
      'Review primary filings before relying on commentary.'
    ],
    question: 'Where can you find official public company filings?',
    options: ['Anonymous social posts', 'Gaming forums', 'SEC EDGAR'],
    correct: 2,
    explanation: 'EDGAR provides public filings submitted to the SEC.'
  }
];

const RESOURCES = [
  ['S&P 500', 'https://finance.yahoo.com/quote/%5EGSPC/'],
  ['Nasdaq Composite', 'https://finance.yahoo.com/quote/%5EIXIC/'],
  ['Dow Jones', 'https://finance.yahoo.com/quote/%5EDJI/'],
  ['VIX volatility index', 'https://finance.yahoo.com/quote/%5EVIX/'],
  ['Federal Reserve', 'https://www.federalreserve.gov/'],
  ['FRED economic data', 'https://fred.stlouisfed.org/'],
  ['SEC EDGAR', 'https://www.sec.gov/edgar/search/'],
  ['Investor.gov', 'https://www.investor.gov/'],
  ['Inflation and employment', 'https://www.bls.gov/']
];

function readProgress() {
  try {
    return JSON.parse(
      accountStorage.getItem('ti-finance-progress')
    ) || {};
  } catch {
    return {};
  }
}

export default function Finance({ config }) {
  const [index, setIndex] = useState(() =>
    Math.floor(Date.now() / 86400000) % LESSONS.length
  );

  const [answer, setAnswer] = useState(null);
  const [progress, setProgress] = useState(readProgress);

  const lesson = LESSONS[index];
  const mastered = Object.values(progress)
    .filter(value => value === true).length;

  const watchlist = config?.financeWatchlist || [
    'NVDA', 'AMD', 'MSFT', 'AAPL',
    'GOOGL', 'TSM', 'ASML', 'INTC'
  ];

  function selectAnswer(value) {
    setAnswer(value);

    const next = {
      ...progress,
      [index]: value === lesson.correct
    };

    setProgress(next);

    try {
      accountStorage.setItem(
        'ti-finance-progress',
        JSON.stringify(next)
      );
    } catch {}
  }

  function move(amount) {
    setIndex(
      (index + amount + LESSONS.length) % LESSONS.length
    );
    setAnswer(null);
  }

  function reviewMissed() {
    const missed = LESSONS.findIndex(
      (_, i) => progress[i] === false
    );

    if (missed >= 0) {
      setIndex(missed);
      setAnswer(null);
    } else {
      move(1);
    }
  }

  return (
    <section className="finance-section">
      <div className="section-title">
        <TrendingUp size={23} />
        <div>
          <h2>The financial desk</h2>
          <p>Personal finance, investing, and market literacy.</p>
        </div>
      </div>

      <div className="panel">
        <h3>Market overview</h3>
        <p>
          Follow broad market performance, economic releases
          and volatility. Open each source for current data.
        </p>

        <div className="finance-grid">
          {RESOURCES.map(([name, url]) => (
            <a
              className="finance-tile"
              key={name}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {name}
              <ExternalLink size={13} />
            </a>
          ))}
        </div>

        <p className="muted">
          External market quotes may be delayed.
        </p>
      </div>

      <div className="panel">
        <h3>Company watchlist</h3>
        <p>
          Follow earnings, financial statements and major
          developments in technology and semiconductors.
        </p>

        <div className="ticker-grid">
          {watchlist.map(ticker => (
            <a
              key={ticker}
              href={
                'https://finance.yahoo.com/quote/' +
                encodeURIComponent(ticker) + '/'
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              {ticker}
              <ExternalLink size={12} />
            </a>
          ))}
        </div>

        <p className="muted">
          Educational watchlist, not investment recommendations.
        </p>
      </div>

      <div className="section-title">
        <BookOpen size={21} />
        <div>
          <h2>Financial literacy lab</h2>
          <p>Short lessons and knowledge checks.</p>
        </div>
      </div>

      <div className="panel learning-panel">
        <div className="eyebrow">
          LESSON {index + 1} / {LESSONS.length}
        </div>

        <div className="progress-track">
          <div style={{
            width: `${mastered / LESSONS.length * 100}%`
          }} />
        </div>

        <p className="muted">
          {mastered} of {LESSONS.length} topics answered correctly
        </p>

        <h2>{lesson.title}</h2>
        <p>{lesson.concept}</p>

        <ul className="research-bullets">
          {lesson.points.map(point => (
            <li key={point}>{point}</li>
          ))}
        </ul>

        <div className="quiz">
          <div className="eyebrow">KNOWLEDGE CHECK</div>
          <h3>{lesson.question}</h3>

          {lesson.options.map((option, i) => (
            <button
              key={option}
              className={
                'quiz-option ' +
                (answer === i
                  ? i === lesson.correct
                    ? 'correct'
                    : 'incorrect'
                  : '')
              }
              onClick={() => selectAnswer(i)}
            >
              {String.fromCharCode(65 + i)}. {option}
            </button>
          ))}

          {answer !== null && (
            <div className="feedback">
              <strong>
                {answer === lesson.correct
                  ? 'Correct'
                  : 'Review this concept'}
              </strong>
              <p>{lesson.explanation}</p>
            </div>
          )}
        </div>

        <div className="lesson-controls">
          <button onClick={() => move(-1)}>Previous</button>
          <button onClick={reviewMissed}>Review missed</button>
          <button onClick={() => move(1)}>Next lesson</button>
        </div>
      </div>
    </section>
  );
}
