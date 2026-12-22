export function sampleAnswer(question,context,title=''){
 const q=String(question||''),t=String(title||''), c=String(context||'');
 const rules=[
 [/proposed.*reform|cmmc|assessment.*requirement/i,'Check the official rule and the applicable contract clause. Separate binding requirements from proposals; map the confirmed controls to evidence and keep unresolved changes on a watch list.'],
 [/telemetry.*alert|alert.*escalation/i,'Identify the affected mission asset, then correlate endpoint, identity, and network logs around the alert. Escalate when corroborated evidence shows a meaningful impact, rather than simply because the alert arrived quickly.'],
 [/public readiness indicator|mission dependency/i,'Identify the specific capability named in the headline, map what it needs to operate, and look for an official commissioning, acceptance, or operational test milestone. An announcement alone does not prove readiness.'],
 [/false alarms|lead time/i,'Evaluate the method against unseen labeled recordings. Count missed events and false alarms per hour, and measure how much warning time each successful detection provides.'],
 [/filter preserves|reconstruction|useful features/i,'Compare the original and filtered signals on known examples. Measure the noise removed and check that important peaks, timing, and amplitudes remain intact.'],
 [/discriminator|phase-based/i,'Test both on the same noisy FM signal and compare recovered waveform error, delay, and computational cost.'],
 [/frequency bins|observation window/i,'At a fixed sample rate, doubling the number of samples halves the spacing between FFT bins. Window choice still affects leakage.'],
 [/sharper transition|more delay/i,'A sharper filter often needs a higher order, which may increase delay or compute. For real-time control, a slightly wider transition can be the better compromise.'],
 [/anti-alias/i,'Reject input frequency content above half the sampling rate before conversion so it cannot fold into the useful frequency band.'],
 [/after synthesis|clock crossings/i,'Check timing closure, clock-domain crossings, resource usage, and reset behavior against the hardware constraints.'],
 [/partially filled|slippage|market impact/i,'Model the filled fraction separately from the requested order and include spread, fees, execution delay, and the price movement caused by trading.'],
 [/untouched|backtest|time-ordered/i,'Reserve a later period that was never used to tune parameters. Test once with realistic costs and compare with a simple baseline.'],
 [/community awards|award recognize/i,'Teaching, creative coverage, accessible competition reporting, and sportsmanship are plausible criteria alongside speed; the organizers determine the actual criteria.'],
 [/recognition|part of the solve|time separately/i,'Separate recognition time from execution time using repeated trials of the same algorithm. A slower but consistent sequence can reveal where practice helps most.'],
 [/evidence.*scope|log source|network indicator/i,'Compare endpoint process events, authentication logs, and network connections against the same timeframe. Corroboration across sources helps distinguish a real incident from noise.'],
 [/regression test|adopting this change/i,'Reproduce a known working use case before and after the change, then test a failure case and compatibility with dependent systems.'],
 [/independent evaluation|generaliz|baseline|ablation/i,'Use a representative holdout, compare against a simple established method, and report errors and uncertainty as well as average performance.'],
 [/official notice|airspace|airport/i,'Find the issuing authority’s notice, check its effective dates, geographic scope, and applicability to the specific flight or aircraft.'],
 [/what official|acquisition|period of performance/i,'Start with the official award or solicitation and separate obligated funding, deliverables, test/acceptance criteria, and the period of performance.'],
 [/mission.*milestone|interface|readiness/i,'Map the mission function to its dependencies and identify a public verification milestone, such as completed commissioning, an operational test, or accepted interface evidence.'],
 [/which event|format|scoring|standings/i,'Check the official event rules and results. Compare like-for-like formats and separate a single standout performance from consistency over the full competition.'],
 [/alternate move|alternative move/i,'List a forcing move, a defensive move, and a positional move; calculate the opponent’s best response before comparing the resulting positions.'],
 [/source.*confirm|what has been corroborated|what is known/i,'Separate what the original source explicitly reports from what you infer. Look for a second independent source or official record before treating the inference as a conclusion.'],
 ];
 return rules.find(([r])=>r.test(q))?.[1]|| (c?c+' A practical way to apply this is to identify one concrete claim in '+(t?'“'+t+'”':'the article')+', then check what evidence or example supports it.':'Start with one claim in the source, identify an example or measurable result, and distinguish that evidence from an interpretation.');
}
