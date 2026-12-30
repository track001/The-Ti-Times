import React, {useEffect, useRef, useState} from 'react';
import './engineeringFlow.css';

const stages = [
  ['INPUT', 'Collect sources'],
  ['CONDITION', 'Use a common format'],
  ['PROCESS', 'Filter and rank stories'],
  ['OUTPUT', 'Publish edition'],
  ['VERIFY', 'Check the result'],
];
const lastPhase = stages.length * 2;

/**
 * A one-pass illustration, not a live job indicator.
 * Even phases highlight a stage; odd phases carry a packet to the next stage.
 */
export default function EngineeringFlow({accent}) {
  const root = useRef(null);
  const hasStarted = useRef(false);
  const [phase, setPhase] = useState(-1);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const start = () => {
      if (hasStarted.current || motion.matches) return;
      hasStarted.current = true;
      setPhase(0);
      setRunning(true);
    };
    const observer = typeof IntersectionObserver === 'undefined' ? null :
      new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) start();
      }, {threshold: 0.18});
    if (observer && root.current) observer.observe(root.current);
    else start();
    const onMotionChange = event => {
      if (event.matches) setRunning(false);
    };
    motion.addEventListener('change', onMotionChange);
    return () => {
      observer?.disconnect();
      motion.removeEventListener('change', onMotionChange);
    };
  }, []);

  useEffect(() => {
    if (!running || phase < 0) return;
    const timer = setTimeout(() => {
      if (phase >= lastPhase - 2) {
        setPhase(lastPhase);
        setRunning(false);
      } else setPhase(phase + 1);
    }, phase % 2 ? 440 : 690);
    return () => clearTimeout(timer);
  }, [phase, running]);

  const toggle = () => {
    hasStarted.current = true;
    if (running) { setRunning(false); return; }
    if (phase < 0 || phase >= lastPhase) setPhase(0);
    setRunning(true);
  };
  const stageState = index => phase === index * 2 ? 'active' :
    phase > index * 2 ? 'complete' : 'idle';
  const linkState = index => phase === index * 2 + 1 ? 'active' :
    phase > index * 2 + 1 ? 'complete' : 'idle';

  return (
    <div ref={root} className="engineering-flow" data-phase={phase}
      data-running={running} style={{'--engineering-accent':accent}}>
      <ol className="engineering-flow-stages" aria-label="Editorial processing flow">
        {stages.map(([label, detail], i) => (
          <li key={label} className="engineering-flow-stage">
            <div className="engineering-flow-box" data-state={stageState(i)}
              aria-current={stageState(i)==='active'?'step':undefined}>
              <strong>{label}</strong>
              <span>{detail}</span>
            </div>
            {i < stages.length - 1 && <span className="engineering-flow-link"
              data-state={linkState(i)} aria-hidden="true">
              <i className="engineering-flow-packet"/>
            </span>}
          </li>
        ))}
      </ol>
      <button className="engineering-flow-control" type="button" onClick={toggle}>
        {running?'Pause flow':phase>=lastPhase?'Replay flow':phase<0?'Run flow':'Resume flow'}
      </button>
    </div>
  );
}
