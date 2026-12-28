import {varyCue} from '../../vendor/playkit/web/runtime/effects.mjs'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {createMix} from '../../Game/wwwroot/feedback.mjs'
const src=readFileSync(new URL('../../Game/wwwroot/game.mjs',import.meta.url),'utf8')
const cues=vm.runInNewContext('('+src.split('const cues=')[1].split(';')[0]+')')
const groups=[['slash','hit','bossKill'],['hit','kill','record'],['dash','checkpoint'],['hit','win'],['slash','block','checkpoint'],['shot','record']]
const strength=keys=>Math.sqrt(keys.flatMap(k=>cues[k]).reduce((a,v)=>a+v[4]**2,0))
assert.equal(strength(['dash']),.5)
const loss=(db,g)=>1-strength(g.slice(0,-1))*10**(-db/20)/strength(g.slice(0,-1))
for(let db=0;db<=10;db++)console.log(db,Math.round(100*Math.min(...groups.map(g=>loss(db,g)))))
for(let db=0;db<=10;db++){const p=groups.map(g=>Math.hypot(strength(g.slice(0,-1))*10**(-db/20),strength(g.slice(-1)))/strength(g));console.log(db,Math.round(100*(1-Math.max(...p))),Math.round(100*(1-Math.min(...p))))}
const mix=createMix(cues,varyCue)
for(const group of [...groups,['dash','hit','bossKill'],['shot','block','win'],['kill','record','checkpoint']]){
 const out=mix.select(group,0)
 assert.equal(out.at(-1),group.at(-1))
 assert.ok(out[0].endsWith('Quiet'))
 for(const name of out)assert.ok(mix.bank[name])
}
assert.deepEqual(mix.select(['dash','hit'],0),['dash','hit'])
