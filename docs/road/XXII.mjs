import {varyCue} from '../../vendor/playkit/web/runtime/effects.mjs'
// Finalvyns ljud konkurrerar med viktigare signaler i samma renderade bild.
import assert from 'node:assert/strict'
import {createMix} from '../../Game/wwwroot/feedback.mjs'
const protectedKeys='warn hurt fall checkpoint gear parry bossKill record'.split(' ')
const ordinary='jump land dash shot slash hit'.split(' ')
const base=protectedKeys.slice(0,5)
const mix=createMix(Object.fromEntries(['slash','land','dash','shot','hit','kill','block'].map(k=>[k,[]])),varyCue)
function count(rule,n){
 let collision=0, missing=0
 for(let x=0;x<n;x++)for(let y=0;y<n;y++)for(const key of [...ordinary,...protectedKeys]){
   const critical=protectedKeys.includes(key)
   const play=rule(key,x,y)
   if(critical&&play)collision++
   if(!critical&&!play)missing++
 }
 return [collision,missing]
}
const before=(k,x,y)=>x!==y||!base.includes(k)
assert.deepEqual(count(()=>false,3),[0,54])
assert.deepEqual(count(k=>!protectedKeys.includes(k),3),[0,0])
console.log('Bas',count(before,3))
const candidates=[
 (k,x,y)=>x!==y||!protectedKeys.includes(k),
 (k,x,y)=>x<y||!protectedKeys.includes(k),
 (k,x,y)=>x>y||!protectedKeys.includes(k),
 (k,x,y)=>Math.abs(x-y)>1||!protectedKeys.includes(k),
 k=>!base.includes(k),
 k=>![...base,'parry'].includes(k),
 k=>![...base,'bossKill','record'].includes(k),
 ()=>false,
 k=>!protectedKeys.includes(k)&&k!=='shot',
 k=>!protectedKeys.includes(k)]
candidates.forEach((f,i)=>console.log(i+1,count(f,3)))
for(let n=1;n<=6;n++)for(const k of [...protectedKeys,...ordinary]){
 const events=n%2?[k,'vista'+n]:['vista'+n,k]
 const keys=mix.select(events,200)
 assert.equal(keys.includes('vista'+n),ordinary.includes(k))
 assert.ok(keys.some(s=>s.startsWith(k)))
}
