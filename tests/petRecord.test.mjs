import test from 'node:test'
import assert from 'node:assert/strict'
import {sections,findRows,reminders} from '../src/petRecord.js'
test('pet reminders prefer latest vaccine and clamp month-end dates',()=>{
 const g=sections([['Grooming'],['Schedule','every 3-4 months'],[null,'2026-10-31 haircut'],['Vaccinations'],['Received','Vaccine','Due'],['2024-03-01','Rabies','2025-03-01'],['2025-03-01','Rabies 3-Year','2028-03-01'],['2026-12-01','Example','2026-12-10']])
 assert.equal(findRows(g,'rabies 2028')[0].rows.length,1)
 const {care,window}=reminders(g,'2026-12-23')
 assert.deepEqual(window,['2027-01-31','2027-02-28'])
 assert.equal(care.length,2)
 assert.ok(care[0].verify)
})
