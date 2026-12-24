// Event-first commentary: only announce feats that the scoring engine actually awarded.
export const COACH_TIPS=[
 'Tap to rotate, drag sideways to move.',
 'Long press to hold a piece for later.',
 'The faint outline shows your landing spot.',
 'Leave a clear lane for four rows at once.',
 'Use Drop when your piece is lined up.',
 'Keep the surface low and even.'
];
export function coachEvent(event){
 const l=event?.label||'';
 if(/Perfect clear/i.test(l))return 'Perfect clear! The whole garden is empty!';
 if(/T-spin/i.test(l))return /Mini/i.test(l)?'Mini T-spin! A clever little twist.':'T-spin! You tucked that piece right in!';
 if(/Tetris|four-line/i.test(l))return /Back-to-back/i.test(l)?'Back-to-back Tetris! Four more rows!':'You just got a Tetris! Four rows at once!';
 if(/combo/i.test(l))return 'Nice combo! Keep those clears coming!';
 if(/Triple/i.test(l))return 'Three rows! That was a big clear!';
 if(/Double/i.test(l))return 'Two rows! Nicely placed.';
 if(/Single/i.test(l))return 'One row down. You’ve got this!';
 return '';
}
export const beatRecord=(score,old)=>Number.isFinite(old)&&old>0&&score>old;
