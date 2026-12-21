import {test} from 'node:test';
import assert from 'node:assert/strict';
import {autofill,emptyEvent,duplicate,toRow,fromRow,cleanUrl,localToday} from '../src/sharedCompetitions.js';
test('known Gritstone link fills official date and registration',()=>{const e=autofill('https://climbingcollective.co/greeley-events',emptyEvent());assert.equal(e.date,'2027-01-17');assert.match(e.registration,/3827/);assert.equal(fromRow(toRow(e)).title,e.title)});
test('url hygiene and duplicate matching',()=>{assert.equal(cleanUrl('https://example.com/event?utm_source=x&id=4'),'https://example.com/event?id=4');assert.equal(cleanUrl('javascript:alert(1)'),'');const e={...emptyEvent(),title:'Gritstone',date:'2027-01-17'};assert.ok(duplicate(e,[{...e,venue:'Greeley',id:'x'}]));assert.match(localToday(),/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/)});
