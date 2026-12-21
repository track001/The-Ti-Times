// Definitions are editorial, not findings claimed by the article.
const definitions=[
 [/\b(?:EEG|electroencephalogra\w*)\b/i,'EEG','A recording of the tiny electrical signals produced by the brain.'],
 [/\b(?:DSP|digital signal processing)\b/i,'DSP','Using mathematical operations on digital measurements, such as sound or radio signals, to extract useful information.'],
 [/\b(?:wavelet|denois\w*)\b/i,'Denoising','Removing unwanted interference while keeping the important parts of a signal. Wavelets can separate patterns at different scales.'],
 [/\b(?:FFT|fourier transform)\b/i,'Fourier transform','A way to break a signal into the frequencies it contains, like identifying the notes in a chord.'],
 [/\b(?:demodulat\w*|frequency modulation|FM)\b/i,'Modulation and demodulation','A transmitter changes a signal to carry information; a receiver must recover that information.'],
 [/\b(?:ADC|DAC|quantiz\w*)\b/i,'Digital conversion','Turning a continuous measurement into a set of discrete numbers, or converting those numbers back to a signal.'],
 [/\b(?:FPGA|ASIC|RTL)\b/i,'Digital hardware','Programmable or specialized circuits that can process information using dedicated hardware rather than a general-purpose program.'],
 [/\b(?:latency|throughput)\b/i,'Latency and throughput','Latency is how long one task takes; throughput is how much work can be completed in a given time.'],
 [/\b(?:SIEM|telemetry)\b/i,'Telemetry and SIEM','Logs and measurements from systems can be gathered and analyzed for unusual activity. A SIEM helps security teams make sense of them.'],
 [/\b(?:CVE|zero.day|vulnerabilit\w*|exploit\w*)\b/i,'Vulnerability','A weakness that could be used to compromise a system. Whether it is reachable and actively exploited matters.'],
 [/\b(?:ransomware|malware|botnet)\b/i,'Malware','Software designed to cause harm, steal information, or gain unauthorized control.'],
 [/\b(?:authentication|authorization|OAuth|MFA)\b/i,'Identity and access','Authentication verifies who you are; authorization controls what you are allowed to do.'],
 [/\b(?:cryptograph\w*|encryption|PKI)\b/i,'Cryptography','Mathematical techniques to protect information, verify integrity, and establish trust.'],
 [/\b(?:benchmark|ablation|baseline)\b/i,'Benchmark and baseline','A standard test and a comparison point used to tell whether a new method genuinely improves on an existing one.'],
 [/\b(?:inference|LLM|transformer|neural network)\b/i,'AI models','A trained model uses learned patterns to produce an output. Inference is the process of using that model on new input.'],
 [/\b(?:preprint|peer.review|abstract)\b/i,'Preprint and abstract','An abstract summarizes a study. A preprint is shared before it has necessarily completed formal peer review.'],
 [/\b(?:backtest|slippage|microstructure|liquidity)\b/i,'Trading research','A backtest evaluates an idea against past market data. Liquidity and trading costs can change how it performs in practice.'],
 [/\b(?:volatility|drawdown|hedg\w*|derivatives)\b/i,'Financial risk','Volatility measures how much prices vary. Drawdown measures a decline from a previous high. Hedging seeks to reduce a particular risk.'],
 [/\b(?:inflation|monetary policy|interest rates?)\b/i,'Monetary policy','Central-bank decisions about borrowing costs and money conditions can influence prices, employment, and spending.'],
 [/\b(?:satellite|orbit|payload|spacecraft)\b/i,'Space systems','A payload performs the mission; the spacecraft, communications, and ground systems help it operate.'],
 [/\b(?:appropriations|tariff|sanctions?|ceasefire)\b/i,'Policy decisions','Government decisions can change funding, trade, diplomatic relations, or conditions on the ground. Announcement and implementation are different stages.'],
 [/\b(?:routesetting|bouldering|crag|first ascent)\b/i,'Climbing context','Routesetting designs movement challenges. An ascent is a climb; outdoor grades describe difficulty rather than a precise measurement.'],
 [/\b(?:ELO|WCA|PB|CFOP)\b/i,'Competition measures','Elo is a chess rating system; WCA is the World Cube Association. Personal bests and competition averages are different measures.']
];
export function plainTerms(value){const s=String(value||'');return definitions.filter(([rx])=>rx.test(s)).slice(0,3).map(([,term,meaning])=>({term,meaning}));}
export const defaultQuestion='What is the actual change being reported, who could be affected, and what evidence would help you understand it better?';
export function currentQuestion(kind){return ({policy:'What is actually changing, who is affected, and has it been enacted or only proposed?',diplomacy:'What has actually been agreed, and what evidence would show that it is being carried out?',humanitarian:'Which needs are documented, and what is still uncertain?',security:'What has been independently confirmed, and what remains an interpretation?',disaster:'Which community services or infrastructure are affected, and where is the official guidance?'})[kind]||defaultQuestion;}
