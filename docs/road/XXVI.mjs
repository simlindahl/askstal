import {readProgress,finish} from '../../Game/wwwroot/records.mjs'
import assert from 'node:assert/strict'
globalThis.localStorage={getItem:()=>null,setItem(){}}
const cases=[]
for(const first of [[],[true],[false],[true,false],[false,true]])for(const assisted of [true,false]){
 const p=readProgress()
 for(const a of first)finish(p,1,210,0,[],{assisted:a})
 const facts=[!!p.best[0],!!p.training[0],p.unlocked>1,!!p.points[0],!!p.gears[0]]
 const result=finish(p,1,220,0,[],{assisted})
 cases.push({facts,prev:!!result.previous,expected:first.length>0,result})
}
cases.push({facts:[false,false,true,false,false],prev:false,expected:true}) // Äldre sparning utan jämförbar tid
cases.push({facts:[true,false,false,true,false],prev:false,expected:true},{facts:[false,true,false,false,false],prev:false,expected:true}) // 24, byte av kategori
const variants=['a','b','c','d','e','a||e','b||e','c||d','a||b||c','a||b']
const errors=fn=>cases.filter(x=>fn(x)!==x.expected).length
assert.equal(errors(()=>false),11)
console.log('bas',errors(x=>x.prev))
for(const v of variants)console.log(v,errors(x=>v.split('||').some(k=>x.facts['abcde'.indexOf(k)])))
for(const level of [2,12,24])for(const assisted of [true,false]){
 const p=readProgress();p.unlocked=level
 const win=a=>finish(p,level,212,7,[],{assisted:a})
 assert.equal(win(assisted).firstWin,true)
 assert.equal(win(!assisted).firstWin,false)
 assert.equal(win(assisted).firstWin,false)
}
