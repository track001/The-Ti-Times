import React from 'react';

// Theme-colored, font-independent direction indicators. A control supplies its own accessible name.
const paths={
 right:'M4 12h15m-6-6 6 6-6 6',
 left:'M20 12H5m6-6-6 6 6 6',
 up:'M12 20V5m-6 6 6-6 6 6',
 down:'M12 4v15m-6-6 6 6 6-6',
 clockwise:'M20 7v5h-5M20 12a8 8 0 1 1-2.3-5.7',
 counterclockwise:'M4 7v5h5M4 12a8 8 0 1 0 2.3-5.7',
};
export default function DirectionIcon({direction='right',size='1em'}){
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={{display:'inline-block',verticalAlign:'middle',flexShrink:0}}><path d={paths[direction]||paths.right}/></svg>;
}
