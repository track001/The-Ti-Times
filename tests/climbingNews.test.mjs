import test from 'node:test'
import assert from 'node:assert/strict'
import {climbingTopics,climbingSections,combined,highlights,inColorado} from '../src/climbingNews.js'

test('Local and world competition coverage appears in both views',()=>{
 const cup={title:'Longmont hosts the USA Ice Climbing Cup Series',lane:'Culture & industry'}
 const outside={title:'Climber sends a new V15 near Boulder'}
 const news=[cup,outside,{title:'Denver jobs',url:'https://example.com/jobs/1'}]
 assert.deepEqual(climbingSections(news,combined).articles,[cup,outside])
 assert.deepEqual(climbingSections(news,highlights).articles,[cup])
 assert.ok(climbingTopics({title:'Boulder World Cup finals in Seoul'}).includes(highlights))
 assert.ok(climbingTopics({title:'Regional comp in Colorado Springs'}).includes(highlights))
 assert.ok(climbingTopics({title:'Boulder gym hosts winter series',summary:'A climbing competition for local athletes.'}).includes(highlights))
 assert.ok(!climbingTopics({title:'Bouldering gym opens in Denver'}).includes(highlights))
 assert.equal(climbingSections([outside],highlights).active,combined)
 assert.ok(climbingTopics({title:'Routesetting at the World Cup'}).includes('Routesetting'))
})
test('Colorado filter reads locations, including merged organizer details',()=>{
 for(const location of ['Greeley, CO','Fort Collins','Boulder','Denver, Colorado','Longmont CO 80501','Golden, CO, USA'])
   assert.ok(inColorado({location}),location)
 assert.ok(inColorado({reviewed:{original:{event:{address:'1516 8th Ave, Greeley, CO 80631'}}}}))
 assert.ok(inColorado({venue:'Springs Climbing Center'}))
 for(const location of ['Portland, OR','Boulder, MT','Colorado City, AZ','Paris, France',''])
   assert.equal(inColorado({title:'Boulder finals',location,notes:'Denver'}),false)
})
