const papers={ti:{name:'The Ti Times',url:'https://track001.github.io/The-Ti-Times/'},solafliy:{name:'The Solafliy Times',url:'https://track001.github.io/The-Solafliy-Times/'}}
export function replyDraft(report,change,ready){
 const text=String(change||'').trim()
 if(!text)return ''
 const paper=papers[report?.paper]||papers.ti
 const original=String(report?.message||'').trim()
 const issue=original.length>500?original.slice(0,497)+'...':original
 const subject=report.category==='Bug'?'reporting this issue':report.category==='Idea'?'sharing your suggestion':'sending your question'
 return ['Hi,','Thank you for '+subject+' in '+paper.name+'. I appreciate you taking the time to let me know.', 'You mentioned:\n'+issue,text, ready?'When you have a chance, please take a look at the updated feature in '+paper.name+' ('+paper.url+'). If anything still feels off, please let me know through Help.':'You are welcome to revisit '+paper.name+' ('+paper.url+') and check Help for further development notes as they become available. Please let me know if you have any additional details.','Thank you again for helping improve the newspaper.','Ti'].join('\n\n')
}
export function draftEmail(report,message){
 const address=String(report?.contact||'').trim()
 if(!/^[a-z0-9.!_+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(address)||!message?.trim())return null
 const subject=(papers[report.paper]?.name||'Newspaper')+' | Re: '+report.category+' feedback'
 return 'mailto:'+address+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message.trim())
}
export function unreadTotal(...lists){return lists.reduce((sum,rows)=>sum+rows.filter(row=>!row.seen).length,0)}
export function notificationLabel(n){return n?'Help and Updates, '+n+' unread '+(n===1?'message':'messages'):'Help and Updates'}
