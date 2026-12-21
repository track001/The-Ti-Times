import {test} from 'node:test';
import assert from 'node:assert/strict';
import {displayTitle} from '../src/editorialTypography.js';
import {sampleAnswer} from '../src/articleReflection.js';
test('cleans escaped RSS headlines without interpreting markup',()=>{assert.equal(displayTitle('&lt;strong&gt;DSP &amp;amp; EE&lt;/strong&gt;'),'DSP & EE');assert.equal(displayTitle('A &#8217; B'),'A ’ B')});
test('offers question-specific examples',()=>{assert.match(sampleAnswer('How would doubling the observation window change the frequency bins?',''),/halves/);assert.match(sampleAnswer('What should community awards celebrate besides speed?',''),/Teaching/)});
