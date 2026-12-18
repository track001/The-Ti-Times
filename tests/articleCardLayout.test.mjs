import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('reading and research cards share row height, with consistent bottom controls and mobile stacking',()=>{
 const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
 assert.match(css,/\.news-grid\.ti-research-grid,\.news-grid:has\(\.ti-reading-card\)\{align-items:stretch/);
 assert.match(css,/\.news-grid>\.ti-reading-card>\.ti-insight-details\{margin-top:auto!important/);
 assert.match(css,/@media\(max-width:700px\)\{\.news-grid\.ti-research-grid,\.news-grid:has\(\.ti-reading-card\)\{grid-template-columns:1fr/);
});
