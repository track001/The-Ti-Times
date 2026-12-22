import {accountStorage} from './accountStorage.js';

import React, { useState } from 'react';
import { TrendingUp, BookOpen, ExternalLink } from 'lucide-react';

const BASICS = [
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
      'Unexpected medical bills, repairs, and job loss can disrupt income.',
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

const BANK = [
  {
    title:'Follow a $45 transfer',
    concept:'Imagine sending $45 for dinner. What does each part of the bank need to know?',
    points:['Authentication checks who signed in. Authorization checks whether the account permits the transfer.',
      'A fraud model might flag an unfamiliar device. That score can trigger another check, even for a legitimate payment.',
      'A ledger records the movement of money. For a transfer between banks, settlement completes the obligation between them. Timing varies by payment system.'],
    question:'A new phone triggers a fraud alert. Which record tells you whether your account was debited?',
    options:['The device fingerprint','The account ledger','The fraud score'],correct:1,
    explanation:'The ledger records the debit. A risk score only helps decide how to handle a request.',
    source:['BIS · Payment and settlement terminology','https://www.bis.org/cpmi/publ/d00b.htm']
  },
  {
    title:'Why prime numbers show up in banking',
    concept:'Imagine a bank signing a payment instruction. A signature is like a tamper-evident seal that another bank can check.',
    points:['RSA is one public-key system. Its public key includes a number called the modulus, usually the product of two large primes.',
      'The sender uses a private key to sign. The recipient verifies the signature using a trusted public key.',
      'A valid signature helps verify the message and its origin. The bank still checks the amount, permissions, and fraud risk.'],
    question:'A payment message has a valid signature. What else should the receiving bank check?',
    options:['Whether the transfer is authorized','Whether all messages use the same signature','Nothing else'],correct:0,
    explanation:'An authentic instruction can still exceed a transfer limit. Cryptography and banking rules answer different questions.',
    source:['IETF · RSA key definitions, section 3','https://www.rfc-editor.org/rfc/rfc8017.html#section-3']
  },
  {
    title:'The quantum transition',
    concept:'A future sufficiently capable quantum computer could threaten widely used public-key systems, including RSA. Banks can start preparing well before that point.',
    points:['Imagine a financial record that needs ten years of confidentiality. Someone could save encrypted traffic today and try to read it later.',
      'Key establishment lets two systems set up a shared secret. NIST standardized ML-KEM for that job.',
      'Digital signatures protect authenticity and integrity. ML-DSA and SLH-DSA are NIST signature standards. Remember the difference as a locked envelope and a signed instruction.'],
    question:'Two banks need to verify who signed an instruction. Which standard covers that job?',
    options:['ML-KEM','A credit score','ML-DSA'],correct:2,
    explanation:'ML-DSA is a signature standard. ML-KEM establishes a shared secret. Confidentiality and authenticity are separate needs.',
    source:['NIST · Post-quantum standards','https://csrc.nist.gov/news/2024/postquantum-cryptography-fips-approved']
  },
  {
    title:'Map a bank’s dependencies',
    concept:'Your fictional bank updates its payment gateway. Its partner still runs an older verification service. Can the transfer settle?',
    points:['Trace the path from app to gateway to signing service to the receiving bank. Add the certificate provider, hardware, and vendors each step depends on.',
      'List the owner, supported algorithms, update path, and data lifetime for each dependency.',
      'Crypto agility means the bank can change cryptographic systems while keeping its services working. Test compatibility and recovery before a rollout.'],
    question:'The gateway passes a local test. What would give you stronger evidence?',
    options:['A new app icon','An end-to-end test including the receiving bank','A vendor announcement'],correct:1,
    explanation:'A local success can miss a partner that rejects the new message. That partner is part of the mission thread.',
    source:['NIST · Migration and cryptographic inventories','https://www.nccoe.nist.gov/applied-cryptography/migration-to-pqc']
  },
  {
    title:'Case study · Project Leap',
    concept:'The BIS and its partners tested post-quantum signatures in an operational payment system using liquidity transfers.',
    points:['The experiment changed the signature technology used in the transfer process.',
      'A bank also needs to know whether partners can process the message and how verification affects timing under load.',
      'For a fictional pilot, compare completion time, failed transfers, and duplicate ledger entries before and after the change.'],
    question:'The test signatures verify, but payments now miss a settlement cutoff. What did the pilot uncover?',
    options:['A performance risk to the payment service','A change in interest rates','A failed customer identity check'],correct:0,
    explanation:'You found a dependency between processing time and settlement. That is exactly what a mission analyst should surface.',
    source:['BIS · Project Leap phase 2','https://www.bis.org/publications/project-leap-phase-2-quantum-proofing-payment-systems']
  },
  {
    title:'Recognize a recruitment pitch',
    concept:'A friend offers you a “quantum investing” membership. You earn most of your payout by recruiting three more paying members.',
    points:['Trace the cash. Ask who pays for a real product outside the recruiting network.',
      'Watch for recurring purchases, pressure to join immediately, and promises of guaranteed income.',
      'A technical name says nothing about how money is earned. Pause before sharing payment or identity information.'],
    question:'Which detail is the clearest warning sign?',
    options:['The website uses charts','You know the person','Your payout depends on recruiting paying members'],correct:2,
    explanation:'Following the money reveals the recruitment incentive. A polished website or familiar face cannot validate an offer.',
    source:['FTC · Pyramid scheme warning signs','https://consumer.ftc.gov/articles/multi-level-marketing-businesses-and-pyramid-schemes']
  }
];
const LESSONS = [...BASICS,...BANK];
const RESOURCES = [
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
    BASICS.length
  );

  const [answer, setAnswer] = useState(null);
  const [progress, setProgress] = useState(readProgress);

  const lesson = LESSONS[index];
  const mastered = Object.values(progress)
    .filter(value => value === true).length;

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
          <p>Everyday money, banking infrastructure, and quantum security.</p>
        </div>
      </div>

      <div className="section-title">
        <BookOpen size={21} />
        <div>
          <h2>Financial literacy lab</h2>
          <p>Short lessons and knowledge checks.</p>
        </div>
      </div>

      <div className="panel learning-panel">
        <label>Choose a lesson
          <select style={{display:'block',width:'100%',maxWidth:'100%',margin:'8px 0 16px',font:'inherit',color:'inherit',background:'transparent',padding:8,borderRadius:10}} value={index} onChange={e=>{setIndex(Number(e.target.value));setAnswer(null)}}>
            {[[BANK,'Banking and quantum security',BASICS.length],[BASICS,'Money basics',0]].map(([list,label,start])=>
              <optgroup key={label} label={label}>{list.map((l,i)=><option style={{background:'#21212a',color:'#fff'}} key={l.title} value={start+i}>{l.title}</option>)}</optgroup>)}
          </select>
        </label>
        <div className="eyebrow">
          {index>=BASICS.length?'BANKING AND QUANTUM SECURITY':'MONEY BASICS'} · LESSON {index>=BASICS.length?index-BASICS.length+1:index+1} / {index>=BASICS.length?BANK.length:BASICS.length}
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

        {lesson.source&&<p><a href={lesson.source[1]} target="_blank" rel="noopener noreferrer">{lesson.source[0]} <ExternalLink size={13}/></a></p>}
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
      <details className="panel">
        <summary>Official data and company filings</summary>
        <div className="finance-grid">{RESOURCES.map(([label,url])=><a className="finance-tile" key={label} href={url} target="_blank" rel="noopener noreferrer">{label} <ExternalLink size={13}/></a>)}</div>
        <p>Practice reading company disclosures in SEC EDGAR.</p>
        <div className="ticker-grid">{(config?.financeWatchlist||['NVDA','AMD','MSFT','AAPL','GOOGL','TSM','ASML','INTC']).map(ticker=><a key={ticker} href={'https://www.sec.gov/edgar/browse/?CIK='+encodeURIComponent(ticker)} target="_blank" rel="noopener noreferrer">{ticker}</a>)}</div>
      </details>
    </section>
  );
}
