import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replyDraft,draftEmail,unreadTotal,notificationLabel} from '../src/helpLogic.js'
const report={paper:'solafliy',category:'Bug',message:'Help was covered by the piggy bank.',contact:'reader@example.test'}
test('response includes issue, actual change, invitation and signature',()=>{
 const draft=replyDraft(report,'The buttons now have separate positions.',true)
 assert.match(draft,/Thank you for reporting this issue/)
 assert.match(draft,/Help was covered by the piggy bank/)
 assert.match(draft,/The buttons now have separate positions/)
 assert.match(draft,/please take a look at the updated feature/)
 assert.match(draft,/The-Solafliy-Times/)
 assert.ok(draft.endsWith('\nTi'))
 assert.ok(draft.length<=1800)
})
test('unresolved drafts avoid claiming fixes and require detail',()=>{
 assert.equal(replyDraft(report,' ',true),'')
 const draft=replyDraft(report,'Ti is investigating the problem.',false)
 assert.match(draft,/check Help for further development notes/)
 assert.doesNotMatch(draft,/updated feature/)
})
test('email drafts address submitter only and encode content',()=>{
 const url=draftEmail(report,'Thank you & please try it?\nTi')
 assert.ok(url.startsWith('mailto:reader@example.test?'))
 assert.match(decodeURIComponent(url),/Thank you & please try it\?/)
 assert.equal(draftEmail({...report,contact:'a@example.test?bcc=b@example.test'},'text'),null)
 assert.equal(draftEmail(report,' '),null)
})
test('unread combines replies and announcements',()=>{
 assert.equal(unreadTotal([{seen:false},{seen:true}],[{seen:false}]),2)
 assert.equal(notificationLabel(2),'Help and Updates, 2 unread messages')
 assert.equal(notificationLabel(0),'Help and Updates')
})

import {formatFeedbackContext,parseFeedbackContext} from '../src/feedbackContext.js'
test('report context preserves historical page and screen, captures new section',()=>{
 assert.deepEqual(parseFeedbackContext('DoD · Space & Aviation · mobile'),{page:'DoD · Space & Aviation',section:'',device:'mobile'})
 assert.deepEqual(parseFeedbackContext(formatFeedbackContext('Toolbelt','PDF editor','mobile')),{page:'Toolbelt',section:'PDF editor',device:'mobile'})
 assert.deepEqual(parseFeedbackContext('Piano'),{page:'Piano',section:'',device:''})
})
